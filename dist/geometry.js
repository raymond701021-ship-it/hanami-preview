"use strict";
// World units are metres, north is -Z. Packed, non-indexed triangles for static cells.
const pi=Math.PI, tau=pi*2, sin=Math.sin,cos=Math.cos,abs=Math.abs,hyp=Math.hypot,clamp=(a,l=0,h=1)=>Math.max(l,Math.min(a,h)),mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
function rng(s){return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>mul(a,1/(Math.sqrt(dot(a,a))||1)),up=[0,1,0];
const solids=[],floors=[],doors=[],actions=[],updates=[],lights=[],models=[],cells=new Map;
let building=null, live=null, wet=null, renderMode=0;
function block(x,z,w,d,y=-2,top=6){let b={x,z,w:w/2,d:d/2,y,top,on:true};solids.push(b);return b}
function floor(x,z,w,d,y){floors.push({x,z,w:w/2,d:d/2,y})}
function glow(x,y,z,size,c){lights.push({x,y,z,size,c})}
function act(x,y,z,label,fn){let a={x,y,z,label,fn};actions.push(a);return a}
function dynamic(fn){updates.push(fn)}
function door(x,y,z,w,h,a=0){
 const turn=Math.abs(sin(a))>.5,b=block(x,z,turn?.13:w,turn?w:.13,y,y+h),p={x,y,z,w,h,a,b,k:0,open:false};
 p.act=act(x,y+1,z,'推開紙門',()=>{p.open=!p.open;p.act.label=p.open?'闔上紙門':'推開紙門';if(typeof chime==='function')chime(325)});doors.push(p)
}
function advanceDoor(p,dt){
 const {x,y,z,w,h,a,b}=p;
 const inDoor=Math.abs(player.x-x)<b.w+.34&&Math.abs(player.z-z)<b.d+.34;
 if(!p.open&&inDoor&&p.k>.65)p.act.fn();
 p.k=clamp(p.k+(p.open?1:-1)*dt*1.75);b.on=p.k<.65;
}
function slide(p,dt=0){
 if(dt>0)advanceDoor(p,dt);
 const {x,y,z,w,h,a}=p;
 let t=p.k*p.k*(3-2*p.k);
 for(let s of [-1,1]){
 let u=w*(.25+.49*t)*s, X=x+u*cos(a),Z=z-u*sin(a);
 box(X,y+h*.5,Z,w*.5,h,.07,0xf2dca6,4,a);
 for(let j of [-1,0,1])box(X+j*w*.239*cos(a),y+h*.5,Z-j*w*.239*sin(a),j?.055:.023,h,.10,0x6b3420,12,a);
 for(let j of [0,.22,.42,.62,.82,1])box(X,y+h*j,Z,w*.5,j===1||!j?.089:.029,.095,0x783b23,1,a);
 box(X,y+.24,Z,w*.49,.48,.09,0x9e5030,1,a);
 box(X-s*w*.18*cos(a),y+.96,Z+s*w*.18*sin(a),.055,.2,.12,0x44271f,13,a)
 }}
// Vertex = position, unit normal, UV, normalized color + material byte.
class MeshData{
 constructor(n=512){this.a=new Float32Array(n*9);this.u=new Uint32Array(this.a.buffer);this.size=0}
 v(p,n,u,v,c,m){let i=this.size;if(i>=this.a.length){let a=new Float32Array(i*2);a.set(this.a);this.a=a;this.u=new Uint32Array(a.buffer)}
 let a=this.a;a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=n[0];a[i+4]=n[1];a[i+5]=n[2];a[i+6]=u;a[i+7]=v;this.u[i+8]=(m<<24)|((c&255)<<16)|(c&65280)|(c>>16&255);this.size+=9}
}
let trimLevel=false;
function bucket(x,z,m,trim=trimLevel){if(building)return building;if(live)return live;if(m===18){
  let ridge=cells.get(-999999);
  if(!ridge){ridge=new MeshData;ridge.ridge=true;ridge.x=0;ridge.z=22;cells.set(-999999,ridge)}
  return ridge
 }
 if(m===9)return wet||(wet=new MeshData);let X=Math.floor(x/18),Z=Math.floor(z/18),k=X*1024+Z+(trim?500000:0),d=cells.get(k);if(!d){d=new MeshData;d.trim=trim;d.x=18*X+9;d.z=18*Z+9;cells.set(k,d)}return d}
function prefab(make,farMake=null,range=35,cull=155){
 let old=building,near=building=new MeshData;make();let far=near;
 if(farMake){far=building=new MeshData;farMake()}building=old;
 const chunks=new Map,model={near,far,range,cull,chunks};models.push(model);
 return (x,y,z,s=1,a=0,c=0xffffff)=>{
 let size=range<25?9:18,X=Math.floor(x/size),Z=Math.floor(z/size),key=X*1024+Z,d=chunks.get(key);
 if(!d){d={x:(X+.5)*size,z:(Z+.5)*size,data:[]};chunks.set(key,d)}
 d.data.push(x,y,z,s,cos(a),sin(a),(c>>16&255)/255,(c>>8&255)/255,(c&255)/255)
 }}
function tri(a,b,c,col,m=0,ns){let d=bucket(a[0],a[2],m),n=ns?null:unit(cross(sub(b,a),sub(c,a)));
 d.v(a,ns?ns[0]:n,0,0,col,m);d.v(b,ns?ns[1]:n,1,0,col,m);d.v(c,ns?ns[2]:n,0,1,col,m)}
function quad(d,a,b,c,e,n,col,m,w=1,h=1){
 d.v(a,n,0,0,col,m);d.v(b,n,w,0,col,m);d.v(c,n,w,h,col,m);d.v(a,n,0,0,col,m);d.v(c,n,w,h,col,m);d.v(e,n,0,h,col,m)}
function axes(a,b,c){
 let x=[cos(a),0,-sin(a)],y=[sin(a)*sin(b),cos(b),cos(a)*sin(b)],z=[sin(a)*cos(b),-sin(b),cos(a)*cos(b)];
 return [add(mul(x,cos(c)),mul(y,sin(c))),sub(mul(y,cos(c)),mul(x,sin(c))),z]}
function slab(p,u,v,n,w,h,col,m){
 let d=bucket(p[0],p[2],m),A=sub(p,mul(u,w/2)),B=add(p,mul(u,w/2)),k=mul(v,h/2);
 quad(d,sub(A,k),sub(B,k),add(B,k),add(A,k),n,col,m,w,h)}
function brick(p,w,h,d,col,m,[x,y,z]){
 trimLevel=Math.max(w,h,d)<.455;
 for(let s of [-1,1]){
 slab(add(p,mul(z,d*.5*s)),mul(x,s),y,mul(z,s),w,h,col,m);
 slab(add(p,mul(y,h*.5*s)),x,mul(z,-s),mul(y,s),w,d,col,m);
 slab(add(p,mul(x,w*.5*s)),mul(z,-s),y,mul(x,s),d,h,col,m)
 }trimLevel=false}
function box(x,y,z,w,h,d,col,m=0,a=0,b=0,c=0){brick([x,y,z],w,h,d,col,m,axes(a,b,c))}
function card(x,y,z,w,h,col,m=16,a=0,b=0,c=0){
 let [u,v,n]=axes(a,b,c),p=[x,y,z],A=sub(p,mul(u,w/2)),B=add(p,mul(u,w/2)),k=mul(v,h/2);
 quad(bucket(x,z,m),sub(A,k),sub(B,k),add(B,k),add(A,k),n,col,m)}
function along(y){let x=unit(cross(y,abs(y[1])>.99999?[0,0,1]:up));return [x,y,cross(x,y)]}
function beam(x,y,z,X,Y,Z,w,d,col,m=0){let a=[x,y,z],b=[X,Y,Z],v=sub(b,a);brick(mul(add(a,b),.5),w,Math.sqrt(dot(v,v)),d,col,m,along(unit(v)))}
function rod(x,y,z,X,Y,Z,r,col,m=0,R=r,N=8){
 let a=[x,y,z],b=[X,Y,Z],v=sub(b,a),h=Math.sqrt(dot(v,v))||.01,[u,n,l]=along(unit(v)),d=bucket(x,z,m,h<.53&&r<.31&&R<.31);
 let prev=u,A=add(a,mul(u,r)),B=add(b,mul(u,R));
 for(let i=1;i<=N;i++){
 let t=i*tau/N,f=add(mul(u,cos(t)),mul(l,sin(t))),C=add(a,mul(f,r)),D=add(b,mul(f,R)),q=unit(add(mul(add(f,prev),.5),mul(n,(r-R)/h)));
 if(N>=10||m===25){
  // Wrap a whole number of bark charts around each limb to close the seam.
  const span=m===25?Math.max(1,Math.round(tau*r/.74)):tau*r;
  const ua=span*(i-1)/N,ub=span*i/N,pa=unit(add(prev,mul(n,(r-R)/h))),pb=unit(add(f,mul(n,(r-R)/h)));
  d.v(C,pb,ub,0,col,m);d.v(A,pa,ua,0,col,m);d.v(B,pa,ua,h,col,m);
  d.v(C,pb,ub,0,col,m);d.v(B,pa,ua,h,col,m);d.v(D,pb,ub,h,col,m)
 }else quad(d,C,A,B,D,q,col,m,tau*r/N,h);
 if(r>0){let g=mul(n,-1);d.v(a,g,0,0,col,m);d.v(A,g,r,0,col,m);d.v(C,g,0,r,col,m)}
 if(R>0){d.v(b,n,0,0,col,m);d.v(D,n,R,0,col,m);d.v(B,n,0,R,col,m)}
 A=C;B=D;prev=f
 }}
const poly=(()=>{let t=1.618034,vs=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
return [vs,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1]]})();
// One level of geodesic subdivision for architectural brasswork, river stones and larger lanterns.
const roundShell=(()=>{
 let v=poly[0].slice(),indices=[],edges=new Map;
 const edge=(i,j)=>{let key=Math.min(i,j)*16+Math.max(i,j);
 if(!edges.has(key))edges.set(key,v.push(unit(add(v[i],v[j])))-1);return edges.get(key)};
 for(let i=0;i<poly[1].length;i+=3){let [a,b,c]=poly[1].slice(i,i+3),u=edge(a,b),j=edge(b,c),k=edge(c,a);
 indices.push(a,u,k,u,b,j,j,c,k,u,j,k)}
 return [v,indices]
})();
function ell(x,y,z,w,h,d,col,m=0,a=0,b=0,c=0){
 let [i,j,k]=axes(a,b,c),s=bucket(x,z,m,Math.max(w,h,d)<.56),p=[x,y,z],P=[],N=[];
 const shell=(!live&&(m===2||m===5||m===13||m===0)&&Math.max(w,h,d)>.226)?roundShell:poly;
 for(let [u,v,l] of shell[0]){P.push(add(p,add(mul(i,u*w*.5),add(mul(j,v*h*.5),mul(k,l*d*.5)))));N.push(unit(add(mul(i,u/(w||.001)),add(mul(j,v/(h||.001)),mul(k,l/(d||.001))))))}
 for(let e of shell[1]){let f=shell[0][e];s.v(P[e],N[e],f[0]*w*.5,f[1]*h*.5,col,m)}
}
