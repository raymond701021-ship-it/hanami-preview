// Shore gardens, black pines, wild verges and outer cedar woods.
function wild(){
 const rnd=rng(805213),{sin,cos,abs,hypot,min,max,PI}=Math,turn=2*PI,
  angle=()=>rnd()*turn,pick=a=>a[rnd()*a.length|0],tint=blendColor,
  step=(p,a,d,h=0)=>[p[0]+sin(a)*d,p[1]+h,p[2]+cos(a)*d],
  between=(p,q,t)=>p.map((v,i)=>v+(q[i]-v)*t);
 // Sample the actual two triangles per terrain cell, including the diagonal.
 const heights=new Map();
 function height(x,z){
  let i=2*Math.floor(x*.5),j=2*Math.floor(z*.5),u=(x-i)*.5,v=(z-j)*.5,key=512*i+j;
  if(!heights.has(key))heights.set(key,[ground(i,j),ground(i+2,j),ground(i,j+2),ground(i+2,j+2)]);
  let [a,b,c,d]=heights.get(key);
  return a*(1-max(u,v))+b*max(0,u-v)+c*max(0,v-u)+d*min(u,v)
 }
 // Index paths, walls, platforms, benches and existing trees locally.
 const grid=new Map(),cell=v=>Math.floor(v/8),key=(x,z)=>cell(x)*128+cell(z);
 function index(x,z,w,d,ob){
  for(let i=cell(x-w-5);i<=cell(x+w+5);i++)
  for(let j=cell(z-d-5);j<=cell(z+d+5);j++){
    let k=i*128+j;
    if(!grid.has(k))grid.set(k,[]);
    grid.get(k).push(ob)
  }
 }
 for(let {points,width} of lines)for(let i=1;i<points.length;i++){
  let [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,r=width*.5;
  index(x+dx*.5,z+dz*.5,abs(dx)*.5+r,abs(dz)*.5+r,{x,z,dx,dz,r,k:1/(dx*dx+dz*dz||1)})
 }
 for(let o of [...solids,...floors])if(o.w>0&&o.d>0&&o.w<80&&o.d<80)index(o.x,o.z,o.w,o.d,o);
 function clear(x,z,margin,edge=margin){
  for(let o of grid.get(key(x,z))||[]){
    let u=x-o.x,v=z-o.z;
    if(o.k){
      let t=max(0,min(1,(u*o.dx+v*o.dz)*o.k));
      if((u-o.dx*t)**2+(v-o.dz*t)**2<(o.r+edge)**2)return false
    }else if(abs(u)<o.w+margin&&abs(v)<o.d+margin)return false
  }
  return true
 }
 const inBed=(x,z,pad=0)=>beds.some(([X,Z],i)=>i>0&&i<8&&abs(x-X)<13.75+pad&&abs(z-Z)<12.7+pad),
  pond=(x,z)=>hypot(x/27,(z-37)/13),
  reserved=(x,z)=>abs(x)<47&&z<21&&z>-43||abs(x)<15&&z>79&&z<112||
    abs(x-20)<8&&abs(z-58)<6||abs(x-19)<3.1&&z>18&&z<34||
    abs(x-59)<3&&z>107&&z<136;
 // Soft, layered fans of needles sit on individual forks of the same
 // irregular scaffold at both levels of detail.
 function pine(){
  let bark=0x533f34,axis=angle(),trunk=[[0,-.38,0],[.08,1.03,.07]],
   layers=[],pad=[],limbs=[];
  for(let i=0;i<5;i++)trunk.push(step(trunk[i+1],axis+i*2.18,.32+rnd()*.55,.8+rnd()*.48));
  for(let i=0;i<10;i++){
    let a=axis+2.4*i+rnd()*.41,t=1.65+i*.46,
     root=between(trunk[t|0],trunk[(t|0)+1],t%1),
     reach=(1-i*.068)*(2.5+rnd()*.94),knee=step(root,a,reach*.56,.25+rnd()*.52),
     tip=step(knee,a+.43*sin(i),reach*.41,.05+rnd()*.35);
    layers.push([root,knee,tip]);
    for(let j=0;j<3;j++){
     let p=j===0?knee:tip,b=a+[-1,.95,-.52][j],
      q=step(p,b,.44+.4*rnd(),.27+rnd()*.32);
     limbs.push([p,q]);pad.push([q,b,1.52+rnd()*.78,tint(0x244938,0x6e914d,rnd()*.56+i*.029)])
    }
  }
  pad.push([trunk[6],axis,2.85,0x699052]);
  function make(far){
   for(let j=1;j<trunk.length;j++){
    let r=.34-j*.043;
    rod(...trunk[j-1],...trunk[j],r+.074,bark,12,r,far?4:8)
   }
   if(!far){
    for(let j=0;j<7;j++)rod(.06,.49,.03,...step([0,-.07,0],.898*j,.59+rnd()*.46),.16,bark,12,.026,5);
    for(let [a,b] of limbs)rod(...a,...b,.041,bark,12,.015,4)
   }
   layers.forEach(([a,b,c],i)=>{
    if(!far){
     rod(...a,...b,.145-i*.009,bark,12,.076-i*.004,6);
     rod(...b,...c,.084-i*.004,bark,12,.031,5)
    }else{
     for(let j of [0,1.571]){
      tri(step(a,j,.14),step(a,j,-.14,.17),step(b,0,0,.12),bark,12);
      tri(step(b,j,.13),step(b,j,-.13,.16),step(c,0,0,.27),bark,12)
     }
    }
   });
   pad.forEach(([p,a,w,c],i)=>{
    if(far&&i<30&&i%3===2)return;
    if(far)w*=1.27;
    card(...p,w,w*.55,c,19,a,-.26);
    card(...p,w*.96,w*.6,c,19,a+1.57,.35);
    card(...step(p,0,0,.07),w,w*.91,c,19,a,1.43);
    if(far)return;
    for(let j=0;j<8;j++){
     let u=j*2.4+a,d=w*(.18+rnd()*.28),q=step(p,u,d,w*(.21-d*.16+rnd()*.09));
     card(...q,w*.55,w*(.21+rnd()*.14),tint(c,0xa2b560,.06+rnd()*.24),19,u,.28+rnd()*.57,.39*sin(u))
    }
   })
  }
  return prefab(()=>make(false),()=>make(true),27,137)
 }
 const pines=[pine(),pine(),pine()];
 // Cedars with overlapping, drooping branch tiers form a dark broken
 // silhouette on the hills beyond the orchard and the flower gardens.
 function cedar(){
   let tiers=Array.from({length:9},(_,i)=>[i*2.4,3.35+i*.94,(3.1-i*.254)*(.85+rnd()*.28),tint(0x213f32,0x59834a,i/11)]);
   function make(far){
    rod(0,-1.47,0,0,far?5.2:10.9,0,.33,0x594334,12,far?.17:.054,far?4:7);
    tiers.forEach(([a,h,r,c],i)=>{
     if(far&&i%2)return;
     if(far){
      for(let j=0;j<3;j++)card(0,h,0,r*2.44,3.7,c,19,a+1.047*j,0,.13*sin(a));
      return
     }
     for(let j=0;j<8;j++){
      let b=a+j*.7854,d=r*(.43+.22*rnd()),p=step([0,h,0],b,d,-d*.43);
      let q=[0,h+.22,0];
      tri(step(q,b+1.57,.07),step(q,b-1.57,.07),p,0x604c38,12);
      tri(step(q,b,.009,.081),step(q,b,-.008,-.079),p,0x604c38,12);
      card(...p,r*1.32,1.75,c,19,b,1.12);
      card(...p,r*1.07,1.41,tint(c,0x8f9f60,.15),19,b,.31,.28*sin(b))
     }
    })
   }
   return prefab(()=>make(false),()=>make(true),24,170)
 }
 const fir=cedar(),groves=[];
 function plant(x,z,s,conifer=false){
  if(!clear(x,z,1.78,2.4)||groves.some(([u,v])=>(u-x)**2+(v-z)**2<15))return;
  let y=height(x,z);
  (conifer?fir:pick(pines))(x,y,z,s,angle(),tint(0xfff1d8,0xb6d9fa,rnd()*.78));
  block(x,z,.59*s,.59*s,y-.5,y+2.7*s);
  index(x,z,.31*s,.31*s,{x,z,w:.31*s,d:.31*s});
  groves.push([x,z])
 }
 // Keep torii and the long axial sightlines open. Frame the water, the
 // outer edges of the shop street and the turns in hillside paths.
 for(let [x,z,s] of [[-22,53,.87],[-26,46,.81],[-24,28,.91],[8,51,.84],
  [-16,49,.78],[28,44,1.02],[28,26,.84],[-32,64,1.13],[28,69,1.13],
  [-14,55,.79],[-15,71,.91],[16,77,1.01],[31,61,.88],[-34,36,.83]])plant(x,z,s);
 for(let i=0;i<2500;i++){
   let x=rnd()*220-110,z=rnd()*247-102,border=abs(x)>87||z< -87||z>135,
     hill=z< -46&&x< -39||x< -54&&z<12||x>53&&z< -27||z< -82,
     meadow=abs(x)>23&&abs(x)<34&&z>74&&z<110||z>119&&z<135&&x<37||x< -73&&z>11||x>83&&z>7;
   if(!border&&!hill&&!meadow||reserved(x,z)||inBed(x,z,3)||abs(x+55)<17&&abs(z-33)<16||abs(x-59)<16&&z>107&&z<138)continue;
   if(x>53&&x<94&&z> -68&&z< -29||abs(x-59)<6&&z>124&&z<141||x> -43&&x< -13&&z>122&&z<133)continue;
   let f=.37*sin(.14*z+.18*x)+.31*cos(.43*x-.13*z)+.18*sin(.35*z);
   if(rnd()>(border?.81:hill?.57:.36)+f*.63)continue;
   plant(x,z,(border||hill?.82:.72)+rnd()*(border?1.07:hill?.78:.58),border||hill&&rnd()<.74)
 }
 // Low mounds of evergreen azalea and white flowering spiraea.
 const shrub=[0xffe7d6,0xe47989,0xabc05a,0x709639].map((c,n)=>{
  let leaves=tint(0x355934,0x7a9d44,n*.16);
  function make(far){
   for(let i=0;i<3;i++)card(0,.32,0,1.65,1.09,leaves,17,i*1.047,.16);
   if(!far)for(let i=0;i<19;i++){
     let a=i*2.4,d=.61*Math.sqrt((i+.6)/19),p=step([0,.74,0],a,d,-d*d*1.32);
     card(...p,.82,.69,tint(leaves,0xb2c66c,.41-d*.58),17,a,.96-d*1.2,rnd()-.5);
     if(n<2&&i%2===0)card(...step(p,a,d*.33,.21),.35,.27,c,16,a,.98-d,rnd()-.5)
   }
   if(far&&n<2)card(0,.71,0,1.11,.35,c,16,0,.68)
  }
  return prefab(()=>make(false),()=>make(true),18,71)
 });
 // Each tuft gets a curved, light-tipped foreground silhouette. Three
 // crossed cutouts carry the same profile through the middle distance.
 function tuft(kind,cutout=false){
  const sprigs=cutout?grassSprays(824+kind,6,.348,.231):null;
  const stems=cutout?rng(9112):rnd;
  let reed=kind===1,daisy=kind===2,c=reed?0x68814b:0x76934c,H=reed?.85:.41,W=1.45*H;
  function make(far){
   if(cutout)sprigs(far);
   else for(let j=0;j<3;j++)card(0,.396*H,0,W,H,c,20,j*1.047,.12*sin(j+kind));
   if(far)return;
   let root=[0,-.048,0];
   if(!cutout)for(let i=0;i<(reed?15:7);i++){
     let a=i*2.4,r=H*(.12+rnd()*.42),h=H*(.77+rnd()*.38)-r*.31,
       p=step(root,a,r*.21),q=step(p,a,r*.46,h*.72),t=step(p,a,r,h),
       w=reed?.026:.015,b=step(q,a+1.57,w),d=step(q,a-1.57,w);
     tri(p,b,d,tint(c,0x263c22,.33),7);
     tri(b,d,t,tint(c,0xe3d67c,.14+rnd()*.32),7)
   }
   if(reed||daisy)for(let j=0;j<3;j++){
    let a=j*2.4,p=step(root,a,H*(.14+.24*stems()),H*(1.03+.45*stems()));
    tri(step(root,a,.013),step(root,a,-.013),p,0x68803b,7);
    tri(step(root,a+1.57,.01),step(root,a+1.57,-.01),p,0x8c9c48,7);
    if(reed){
     let u=step(p,a,.087,.25);
     for(let k=0;k<9;k++){
      let t=k/9,q=between(p,u,t),b=k*2.4;
      tri(q,step(q,b,.055*(1-t),.067),step(q,b+.92,.04,.10),k%2?0xeedfb2:0xc8b377,8)
     }
    }else{
     for(let k=0;k<7;k++){
      let b=k*.898,f=step(p,b,.054,.018+.017*sin(b+a));
      tri(p,step(f,b+1.57,.022),step(f,b-1.57,.022),0xfff8e5,8)
     }
     tri(step(p,0,.021,.014),step(p,2.094,.021,.014),step(p,4.19,.021,.014),0xfdb837,8)
    }
   }
  }
  return prefab(()=>make(false),()=>make(true),reed?14:daisy?13:10,reed?55:29)
 }
 const herb=tuft(0),rush=tuft(1),bloom=tuft(2),
  softHerb=grassProfiles(9704,7,.359,.225,16,35),softBloom=tuft(2,true),
  grass=(x,z,s,f=herb)=>{
   if(detailedUnderstory(x,z)){
    if(f===herb)f=softHerb;
    else if(f===bloom)f=softBloom
   }
   const yaw=angle(),shade=.5+.25*sin(x*.88+z*.32)+rnd()*.25;
   const soft=f===softHerb||f===softBloom;
   f(x,height(x,z),z,s,yaw,soft?tint(0xfff6e4,0xedfffd,shade):tint(0xffedbf,0xc5e9ff,shade))
  },
  bush=(x,z,s,f)=>f(x,height(x,z)-.04,z,s,angle(),tint(0xfff4ce,0xbcdefa,rnd()*.9));
 function fringe(x,z){
  return !reserved(x,z)&&pond(x,z)>1.006&&!inBed(x,z,-.51)&&clear(x,z,.14,.12)
 }
 // Arching fern fronds carry opposing ranks of tapered leaflets. A seam
 // casts one side of each blade into shadow.
 const fern=prefab(()=>{
  for(let j=0;j<7;j++){
   let a=j*2.399,span=.33+.061*j,rise=.76-.069*j,
    at=t=>[sin(a)*span*t,rise*t+.19*sin(PI*t)-.04,cos(a)*span*t];
   for(let i=1;i<=9;i++){
    let t=i/9,p=at(t-.111),q=at(t);
    tri(p,q,step(p,a+1.57,.014),0x93ac59,7);
    if(i<2)continue;
    let d=.135*sin(t*2.98),c=tint(0x275332,0xacc960,t*.73);
    for(let sign of [-1,1]){
     let b=a+sign*(1.25-.33*t),v=step(p,b,d,.009),m=step(p,b,d*.42,.017);
     tri(p,v,step(m,b+1.57,d*.21),c,7);
     tri(p,v,step(m,b-1.57,d*.2),tint(c,0x214726,.21),7)
    }
   }
  }
 },()=>{for(let i=0;i<3;i++)card(0,.26,0,1.24,.68,0x477838,20,i*1.047,.36)},12,43);
 for(let i=0;i<1570;i++){
   let x=rnd()*178-89,z=rnd()*219-88;
   if(!fringe(x,z)||!clear(x,z,.46,.61)||x>43&&z> -12&&z<110)continue;
   if(z> -40&&pond(x,z)>1.35&&rnd()<.51)continue;
   for(let j=0;j<3;j++){
     let u=x+rnd()*1.54,v=z+rnd()*.89;
     if(fringe(u,v)&&clear(u,v,.29,.32))grass(u,v,.41+rnd()*.61,fern)
   }
 }
 // Short swathes follow natural contours, with taller golden sedges where
 // they meet water. Existing islands, walkways and the cascade stay clear.
 for(let i=0;i<111;i++){
  let a=angle(),s=.54+rnd()*.66;
  for(let j=0;j<8;j++){
    let b=a+.111*rnd(),d=rnd()*1.69-.27,x=cos(b)*(27+d),z=37+sin(b)*(13+d);
    if(abs(x)<4||x< -17&&abs(z-39)<3||x< -10&&z<29||x>11&&z<36||!clear(x,z,.24))continue;
    if(j===0&&d>.39)bush(x,z,s,pick(shrub));
    else grass(x,z,s*(.7+.46*rnd()),j%3?herb:rush)
  }
 }
 // Stepped thickets soften the rectilinear junction of flower beds,
 // hills and woods. Cluster colours repeat within a single patch.
 for(let i=0;i<3300;i++){
  let X=rnd()*191-94,Z=rnd()*227-95;
  if(!fringe(X,Z))continue;
  let edge=inBed(X,Z,3.3),a=angle(),s=.61+rnd()*.85,f=pick(shrub);
  if(!edge&&rnd()>.34+.24*sin(X*.22+Z*.16))continue;
  if(abs(X)<19&&Z>50&&Z<79)s*=.54;
  for(let j=0;j<5;j++){
   let x=X+sin(a)*j*.68+rnd()*.72,z=Z+cos(a)*j*.68+rnd()*.72;
   if(!fringe(x,z)||!clear(x,z,.51,.63)||inBed(x,z,.44))continue;
   bush(x,z,s*(.52+.47*rnd()),j===3?shrub[2]:f)
  }
 }
 // Low grass carpets are grouped into mixed patches with open areas
 // between. The garden path edges get a separate, finer cut.
 for(let i=0;i<15140;i++){
  let X=rnd()*188-94,Z=rnd()*222-89;
  if(!fringe(X,Z))continue;
  let f=.25*sin(X*.91+Z*.22)+.24*sin(Z*.63-X*.42)+.14*cos(Z*1.45-X*.43),
    s=.85+f*.58+rnd()*.69;
  if(abs(X)<18&&Z>51&&Z<79)s*=.63;
  for(let j=0;j<7;j++){
   let x=X+2*rnd()-1,z=Z+2*rnd()-1;
   if(fringe(x,z))grass(x,z,s*(.62+.54*rnd()),!j&&f>.05?bloom:herb)
  }
 }
 for(let {points,width} of lines)for(let i=1;i<points.length;i++){
   let [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,l=hypot(dx,dz);
   if(!l)continue;
   for(let j=0;j<l*3.2;j++){
    let t=rnd(),w=(width*.5+.15+rnd()**2*.89)*(rnd()<.5?-1:1),
      u=x+t*dx+w*dz/l,v=z+t*dz-w*dx/l;
    if(!reserved(u,v)&&pond(u,v)>1&&clear(u,v,.11,.09))grass(u,v,.32+rnd()*.53,j%11===0?bloom:herb)
   }
 }
 // Short, scattered growth fills the orchard between the old groups. This stream
 // is independent of the world seed and the paths and tree roots stay clear.
 const cover=rng(253618),sward=grassProfiles(63131,6,.282,.204,14,33);
 for(let j=0;j<5910;j++){
  const x=-55+(cover()-.5)*30.65,z=33+(cover()-.5)*25.2;
  if(!fringe(x,z)||!clear(x,z,.19,.15))continue;
  const field=.52+.21*sin(x*1.7+z*.27)+.17*cos(x*.54-z*2.11);
  if(cover()>.28+field*.86)continue;
  const patch=cover()<.25*field?softHerb:sward;
  const scale=.58+.41*field+.315*cover();
  patch(x,height(x,z),z,scale,turn*cover(),tint(0xe2ffef,0xfffbdc,.14+.73*cover()))
 }
}
