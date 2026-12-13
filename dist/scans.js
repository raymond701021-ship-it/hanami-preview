// glTF 2 triangle streams and vertex-clustered LODs. Rocks are instanced in local metres.
function readBytes(s){
 if(typeof Uint8Array.fromBase64==="function")return Uint8Array.fromBase64(s);
 const a=atob(s),raw=new Uint8Array(a.length);for(let j=0;j<a.length;j++)raw[j]=a.charCodeAt(j);return raw
}
const stoneFactory=new Map();
function surveyModel(which){
 let gltf=surveyGLTF[which],buf=readBytes(surveyBIN[which]).buffer;
 let m=gltf.meshes[0].primitives[0],attrs=m.attributes;
 const field=i=>{
  let a=gltf.accessors[i],d=gltf.bufferViews[a.bufferView],T=a.componentType===5123?Uint16Array:Float32Array;
  return new T(buf,(d.byteOffset||0)+(a.byteOffset||0),d.byteLength/T.BYTES_PER_ELEMENT)
 };
 let p=field(attrs.POSITION),n=field(attrs.NORMAL),uv=field(attrs.TEXCOORD_0),idx=field(m.indices),g=gltf.accessors[attrs.POSITION];
 for(let i=0;i<p.length;i++){let k=i%3,span=g.max[k]-g.min[k];p[i]=(p[i]-g.min[k])/span-.5;n[i]*=span}
 let lod=new Map;
 function cluster(bins){
  if(lod.has(bins))return lod.get(bins);
  if(!bins)return idx;
  let v=new Map,rep=[],out=[];
  for(let i=0;i<p.length;i+=3){
   let key=0;for(let k=0;k<3;k++)key=key*128+Math.round((p[i+k]+.5)*bins);
   if(!v.has(key))v.set(key,i/3);
   rep.push(v.get(key))
  }
  for(let i=0;i<idx.length;i+=3){
   let a=rep[idx[i]],b=rep[idx[i+1]],c=rep[idx[i+2]];
   if(a!==b&&b!==c&&a!==c)out.push(a,b,c)
  }
  lod.set(bins,out);return out
 }
 return (w,h,d,detail,far)=>{
  let mesh=bucket(0,0,23+which),indices=cluster(detail);
  for(let ix of indices){
   let i=ix*3,P=[p[i]*w,p[i+1]*h,p[i+2]*d],N=unit([n[i]/w,n[i+1]/h,n[i+2]/d]);
   if(far)mesh.v(P,N,uv[ix*2],uv[ix*2+1],0x86867c,2);
   else mesh.v(P,N,uv[ix*2],uv[ix*2+1],0xffffff,23+which)
  }
 }
}
let stoneEmitters;
function scannedStone(x,y,z,w,h,d,angle,moss=true){
 if(!stoneEmitters)stoneEmitters=[surveyModel(0),surveyModel(1)];
 let variant=(Math.floor(2.384*x+3.713*z)&1),flat=h/Math.max(w,d)<.51,tall=h/Math.max(w,d)>1.17;
 let type=flat?0:tall?2:1,k=variant*3+type,model=stoneFactory.get(k);
 if(!model){
  let emit=stoneEmitters[variant],H=[.49,.82,1.43][type],L=variant?.83:1;
  model=prefab(()=>emit(L,H,1.03,0,false),()=>emit(L,H,1.03,7,true),9.5,115);stoneFactory.set(k,model)
 }
 const s=(Math.max(w,d)*.58+Math.min(w,d)*.22+h/[.49,.82,1.43][type]*.2);
 model(x,y,z,s,angle,moss?0xc7d2b5:0xefe8de)
}
