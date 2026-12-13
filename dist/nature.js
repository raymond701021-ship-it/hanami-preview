// Extra shore planting and moss, animated wildlife and drifting petals.
// Local cutouts for the A1 avenue, A3 forecourt and D1 orchard only.
function detailedUnderstory(x,z){
 return (abs(x)<12.35 && z>=4.6 && z<21) ||
        (abs(x)<11.55 && z>=68 && (z<80.8 || (abs(x)<5.15 && z<86.5))) ||
        (abs(x+55)<15.4 && abs(z-33)<12.65)
}
// Generate both levels from the same roots. The first three tufts persist in the distance.
function grassSprays(seed,count,h,spread,inner=0){
 const sample=rng(seed),sprays=[];
 for(let i=0;i<count;i++){
  // Keep each root on the terrain even when the clump leans outwards.
  // Retain well-separated anchors in the distant mesh.
  const a=i*2.39996+sample()*.75,r=mix(inner,spread,Math.sqrt((sample()+i*3.73/count)%1)),
   low=(i%3)===1,H=h*(.77+.45*sample())*(low?.80:1),
   W=H*(1.18+sample()*.49),color=blendColor(0xe3ffee,0xfff7d9,sample()*.93),
   bend=low?.54+sample()*.51:.08+.39*sample(),lean=(sample()-.5)*.5,
   yaw=a+.69*(sample()-.5),axis=axes(yaw,bend,lean)[1],rise=H*.449;
  sprays.push([sin(a)*r+axis[0]*rise,axis[1]*rise,cos(a)*r+axis[2]*rise,
    W,H,color,27,yaw,bend,lean])
 }
 return far=>{
  for(let i=0;i<(far?Math.min(3,count):count);i++)card(...sprays[i])
 }
}
function grassProfiles(seed,count,h,spread,range,cull,inner=0){
 const variants=Array.from({length:4},(_,k)=>{
  const draw=grassSprays(seed+751*k,count,h*(.89+.065*k),spread,inner);
  return prefab(()=>draw(false),()=>draw(true),range,cull)
 });
 return (x,y,z,s,a,c)=>variants[Math.floor(abs(13.7*x-23.71*z+a)*3)%4](x,y,z,s,a,c)
}
function nature(){
 const r=rng(2247),c=(a)=>a[(a.length*r())|0];
 const shoreGrass=prefab(()=>{
  for(let i=0;i<4;i++){
   let u=r()-.5,v=r()-.5;
   r();r();r();r()
  }
  for(let i=0;i<24;i++){
   let a=r()*tau,s=r()*.72,x=cos(a)*s,z=sin(a)*s;
   tri([x-.06,0,z],[x+.06,.07,z],[x+.13*cos(a),.23+r()*.36,z+.16*sin(a)],c([0x87984b,0x799550,0x657442]),7)
  }
 },()=>{},19,39);
 const stoneside=grassProfiles(1235,14,.395,.77,19,39,.38);
 function stoneBed(x,y,z){
  // The court slab and cross paths sit above the terrain mesh.
  if(abs(x)<13 && z>=2.5 && z<17.5)return .0755;
  for(const {points,width} of lines)for(let i=1;i<points.length;i++){
   const [u,v]=points[i-1],dx=points[i][0]-u,dz=points[i][1]-v;
   const t=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1));
   if((x-u-t*dx)**2+(z-v-t*dz)**2<width*width*.25)return .071;
  }
  return y
 }
 const moss=(x,y,z,s,a)=>{
  scannedStone(x,y+.1*s,z,.94*s,.56*s,.86*s,a,true);
  if(detailedUnderstory(x,z)){
   stoneside(x,stoneBed(x,y,z),z,s,a)
  }
  else shoreGrass(x,y+.091*s,z,s,a)
 };
 for(let i=0;i<175;i++){
  let a=r()*tau,x=cos(a)*27.4,z=37+sin(a)*13.4;
  if(abs(x)<4||x>11&&z>42||x< -22&&abs(z-39)<3||abs(z-26)<2&&x< -10||x>17&&abs(z-34)<3)continue;
  moss(x,.03,z,.41+r(),r()*tau)
 }
 for(let j of [-1,1]){
  for(let i=0;i<100;i++){
   let z=5+r()*15,x=j*(6.9+r()*5);moss(x,0,z,.42+r()*.89,r()*tau)
  }
  for(let i=0;i<70;i++){
   let z=53+r()*23,x=j*(6.3+r()*5);if(j<0&&abs(z-60)<4.5||abs(z-64)<1.45)continue;
   moss(x,0,z,.45+r(),r()*tau)
  }
 }
 // Azaleas, fine grasses and pebbles frame the stone approach.
 const edging=rng(9771);
 const bush=prefab(()=>{
   for(let k=0;k<23;k++){
    let a=k*2.4,w=.19+edging()*.23,z=sin(a)*w,x=cos(a)*w,y=.23+edging()*.23;
    card(x,y,z,.52,.48,0x4c7a3e,17,-a+pi*.5,edging()-.3,a);
    if(k%4===0)card(x*1.2,y+.092,z*1.2,.237,.21,0xea7293,16,-a+pi*.5,.15,a)
   }
 },()=>{for(let i=0;i<4;i++)card(0,.29,0,1.1,.65,0x5c7b39,17,i*.78)},16,77)
 const tuft=prefab(()=>{
  for(let k=0;k<16;k++){
   let a=k*2.4,p=[sin(a)*.096,0,cos(a)*.096],q=[p[0]*1.47,.13+edging()*.17,p[2]*1.47],tip=[q[0]*1.86,q[1]+.069,q[2]*1.86],w=[cos(a)*.024,0,-sin(a)*.024];
   let l=sub(q,w),z=add(q,w),c=k%2?0x99a64c:0x5b7b40;
   tri(p,l,z,c,7);tri(z,l,tip,c,7)
  }
 },()=>{},22,28)
 const verge=grassProfiles(22611,6,.34,.165,22,28);
 for(let s of [-1,1]){
  for(let j=0;j<125;j++){
   let z=51+edging()*30;
   if(z>74.6&&z<79.5||z>58&&z<64&&s<0||z>69&&z<73.4)continue;
   let x=s*(3.19+edging()*2.1);
   if(abs(x-s*3.9)<.68&&[54,67,76].some(v=>abs(z-v)<.68))continue;
   if(j%2)bush(x,0,z,.43+edging()*.65,edging()*tau);
   else moss(x,0,z,.38+edging()*.5,edging()*tau)
  }
  for(let j=0;j<470;j++){
   let z=53+edging()*55,x=s*(2.92+edging()**2*1.02);
   if(z>79&&z<90||z>96&&z<105)continue;
   const plant=detailedUnderstory(x,z)?verge:tuft;
   plant(x,.01,z,.31+edging()*.52,edging()*tau)
  }
  for(let j=0;j<53;j++){
    let z=53+j*.61;
    if((z>65&&z<69)||(z>78&&z<82))continue;
    ell(s*2.93,.052,z,.17+edging()*.14,.17,.24+edging()*.38,0x837f70,2,edging()*.42)
  }
 }
 // Fallen petals are individually oriented, with denser drifts at the verges.
 const loose=prefab(()=>{for(let i=0;i<9;i++){
  let x=r()*.65,z=r()*.66;tri([x,.004,z],[x+.05,.008,z+.014],[x+.019,.004,z+.052],c([0xefbbc3,0xf1d7d4,0xe4b8b6]),0)
 }},()=>{},20,23);
 const drop=rng(351),resting=prefab(()=>{
  for(let i=0;i<9;i++){
   const size=.024+.028*drop();
   card(drop()*.66,.005+drop()*.003,drop()*.66,size*.82,size,
    blendColor(0xffd8dc,0xfff8ee,drop()),28,drop()*tau,-pi*.5+(drop()-.5)*.15)
  }
 },()=>{},20,23);
 for(let i=0;i<2000;i++){
  let z=r()<.48?5+r()*16:54+r()*25,x=(r()<.5?-1:1)*(1-r()**3)*5.2;
  const scatter=detailedUnderstory(x,z)?resting:loose;
  scatter(x,z<17?.078:.077,z,.44+r()*.8,r()*tau)
 }
 // Large raised rectangular floors identify covered spaces. Exclude open decks.
 const interiors=floors.filter(f=>f.w>3&&f.d>2.8&&abs(f.y-.54)<.03||f.y>16&&abs(f.x+32)<5);
 function sheltered(x,y,z){return interiors.some(a=>y<a.y+3.2&&abs(a.x-x)<a.w&&abs(a.z-z)<a.d)}
 const petals=Array.from({length:1200},()=>[r(),r(),r(),r(),r()]);
 const pollen=[0xfec5c5,0xbad9ff,0xb39bd3,0xffb4c2,0xf6c74e,0xe97956,0x9497cc,0xee5c44,0xb78ad2];
 dynamic((t,dt)=>{
  let [mx,my,mz]=worldEye,limit=[175,365,745,1200][quality],zone=beds.findIndex(([x,z])=>hyp(x-mx,z-mz)<19);
  let wind=.34*sin(t*.25)+.17*sin(t*.64);
  for(let i=0;i<limit;i++){
   let [a,b,v,k,j]=petals[i],f=t*(.52+k*.52)+18*b;
   let x=mx+((a*42+f+2*sin(t*.31+v)+4000-mx)%40)-20,z=mz+((v*40+2*cos(k*27+t*.46)+wind*3+4000-mz)%40)-20;
   let A=zone>=0&&i%4!==0?zone:0,H=A===8?3.5:A===4?1.96:A===1?.61:A?1.5:9.8;
   let phase=(b+t*(.043+.038*k)*(A===8?1.7:A===1?4:A?2.7:1))%1,y=ground(x,z)+H*(1-phase)+.2*sin(f);
   if(y<.12||hyp(x-mx,z-mz)<.42||sheltered(x,y,z))continue;
   let angle=t*(1.2+3.5*k)+a*38,h=(.025+j*.038)*Math.min(1,(1-phase)*8)*Math.min(1,phase*9),s=h*cos(angle),q=h*sin(angle),w=h*(A===2||A===7?.27:.65);
   if(!A&&detailedUnderstory(x,z)){
    if(h>.001)card(x,y,z,.75*h,h,blendColor(0xffdadf,0xfff8f4,j),28,f+angle*.31,angle,.4*sin(f));
    continue
   }
   let p=[x-s,y+.6*q,z-q*.57],e=[x+s,y-.5*q,z+.57*q],l=[x-w*sin(f),y+.43*h,z+w*cos(f)],g=[x+w*sin(f),y+.21*h,z-w*cos(f)];
   tri(p,e,l,pollen[A]);tri(p,g,e,pollen[A])
  }
  for(let j=0;j<26;j++){
   let [x,z]=beds[j%9];x+=8*sin(.23*t+2.38*j)+1.6*sin(t*.76+j);z+=9*cos(t*.28+j*9.33);
   let y=ground(x,z)+1.39+.32*sin(t*1.91+j);
   if(hyp(mx-x,mz-z)>42)continue;
   for(let s of [-1,1]){
    let a=.76+.71*sin(t*26+j),u=[x+.139*s*cos(a),y+.131*sin(a),z-.05],v=[x+.09*s*cos(a),y+.09*sin(a),z+.088];
    tri([x,y,z-.045],u,v,j%2?0xf0ad4b:0xaed4ff,5);tri([x,y,z-.05],u,[x+s*.08,y+.096,z-.09],0x463327)
   }
  }
  for(let j=0;j<14;j++){
   let a=t*.148+j*.061,x=38*sin(a)+j*2,z=16+34*cos(a)+j*2,y=23+3*sin(.58*j+t*.36);
   for(let s of [-1,1]){let v=[x+.31*s,y+.16*sin(t*6+j),z];tri([x,y,z+.16],v,[x,y,z-.16],0x383643);tri(v,[x+.68*s,y+.33*sin(t*6+j-.6),z+.22],[x,y,z+.01],0x494949)}
  }
  if(hour>17.5||hour<6.5)for(let i=0;i<110;i++){
   let [u,v,w]=petals[i],x=mx+(u*32+4050-mx+sin(t+v*58))%32-16,z=mz+(v*32+4050-mz+sin(t*.53+w*45))%32-16;
   let y=ground(x,z)+1.3+.84*sin(t*.83+i*.71);
   if(sheltered(x,y,z))continue;
   // Keep the same small glow when a firefly moves past the edge of the forecourt.
   if(detailedUnderstory(x,z)||detailedUnderstory(mx,mz)){
    const fade=Math.min(1,Math.hypot(x-mx,y-my,z-mz)/2.3);
    const pulse=.5+.5*sin(t*(1.53+.69*u)+i*2.4),core=(.004+.005*pulse)*fade;
    ell(x,y,z,core,core*.84,core,0xfcffa9,5);
    glow(x,y,z,(.038+.067*pulse)*fade,0xcbe981);
    continue
   }
   let size=.047+.018*cos(t*3+i);ell(x,y,z,size,size,size,0xfbff85,5);glow(x,y,z,.58+.29*sin(t*2+i),0xdaff7a)
  }
 })
}
