// Photographic layers for the unreachable horizon. The walkable garden remains
// real 3D, while these four planes replace the old low-detail far silhouette.
function backdrops(){
 card(0,25,-124,240,92,0xffffff,46,0);
 card(-124,25,10,250,92,0xffffff,47,Math.PI/2);
 card(0,27,166,240,94,0xffffff,48,Math.PI);
 card(124,27,10,250,94,0xffffff,49,-Math.PI/2);
}
const areas=[
['參道鳥居','手水舍','拜殿','本殿','內陣','神樂殿','寶物殿','繪馬殿','祈禱室','御守授與所','神職居所','客殿','木造迴廊'],
['社務所','倉庫','更衣室','休息室','廚房'],
['錦鯉觀魚池','中島茶亭','觀水迴廊','瀑布與溪流','枯山水石庭'],
['粉紅櫻花林','粉蝶花海','薰衣草花田','波斯菊花海','向日葵花田','鬱金香花園','繡球花園','彼岸花田','紫藤花隧道'],
['表參道商店街','日式茶屋','日式料理屋','紀念品店','和服與道具租借'],
['全景觀景台','木造涼亭','風車丘','花海休憩小屋'],
['山上稻荷神社','竹林步道','紅葉谷','露天溫泉足湯','瀑布觀景平台']];
const poi={},groups=['神社本殿','社務與生活','庭園水景','花海園區','表參道','觀景休憩','後山秘境'];
[
[[0,78],[-5,64],[0,5],[0,-13],[0,-28],[-18,-13],[18,-13],[18,3],[-39,3],[-39,17],[-39,-27],[-39,-12],[-12,-4,-1.57]],
[[36,-22],[36,-11],[36,0],[36,11],[36,22]],
[[0,41,1.3],[-18,39,-1.57],[-17,23,3.14],[10,23,-1.35],[20,59]],
[[-55,33],[-55,59],[-55,87],[-55,115],[59,10],[59,38],[59,66],[59,94],[59,131]],
[[0,109],[-3,85,1.57],[-3,101,1.57],[3,85,-1.57],[3,101,-1.57]],
[[55,-15],[72,-39],[81,-53,-.55],[73,-2]],
[[-32,-74],[-22,-61],[4,-61],[40,-65],[26,-58,.2]]
].forEach((g,i)=>g.forEach(([x,z,yaw=0],j)=>{let id='ABCDEFG'[i]+(j+1);poi[id]={id,x,z,yaw,name:areas[i][j],i}}));
const beds=[[-55,33,0xff8cab],[-55,59,0x88cbff],[-55,87,0x8a57cb],[-55,115,0xe688b0],[59,10,0xffb829],[59,38,0xff794d],[59,66,0x8986cb],[59,94,0xf32829],[59,122,0x9963d0]];
function ground(x,z){
 let edge=Math.max(smooth(86,130,abs(x)),smooth(132,166,z),smooth(-90,-121,z)),
 y=clamp((-z-43)*.5,0,16);
 y=mix(y,0,smooth(49,66,x)*smooth(-60,-50,z));
 y=mix(y,7,smooth(65,79,x)*smooth(-47,-55,z)*smooth(-79,-66,z));
 const region=(cx,cz,w,d)=>smooth(1.65,1,Math.max(abs(x-cx)/w,abs(z-cz)/d));
 y=mix(y,13,region(40,-70,6,5));
 y=mix(y,7.5,region(26,-58,6,4));y=mix(y,7,region(24,-64,5,2.5));
 let hills=smooth(43,49,abs(x))*smooth(-7,5,z);
 y+=hills*(1.1+.64*sin(x*.166+z*.08)+.56*sin(z*.188)+.31*cos(x*.33-z*.14));
 y+=edge*(8+3*sin(x*.18)+2*cos(z*.17)+2*sin((x+z)*.33));
 y-=1.25*clamp((1-hyp(x/27,(z-37)/13))*8);
 if(abs(x-19)<2&&z>=20&&z<=32)y=Math.min(y,-.6);
 return y
}
function blendColor(c,d,t){return (mix(c>>16,d>>16,t)<<16)|(mix(c>>8&255,d>>8&255,t)<<8)|(mix(c&255,d&255,t)|0)}
const lines=[];
function path(points,width=2.7,col=0xd6bf96,mat=14){lines.push({points,width,col,mat})}
function roads(){
 path([[0,114],[0,51]],5.4,0xc1b9ac,2);path([[0,24],[0,1]],6.4,0xc1b9ac,2);
 path([[-44,19],[0,19],[10,16],[29,22],[42,22]],3.8,0xbeb6a6,2);
 path([[-48,17],[-48,-40],[-32,-43],[4,-43],[28,-40],[45,-36],[45,21]]);
 path([[-28,21],[-32,29],[-32,49],[-25,56],[-13,63],[0,64],[16,62],[32,53],[33,37],[31,28],[42,22]]);
 path([[-40,19],[-41,40],[-32,49]]);path([[-32,39],[-27,39]]);path([[-17,19],[-17,25]]);
 path([[31,28],[26,34],[23,34]]);path([[20,61],[20,55]]);
 path([[-27,20],[-28,6],[-28,-41]]);path([[28,21],[27,-40]]);
 for(let z of [3,-12,-27,17])path([[-48,z],[-28,z]]);
 for(let z of [-22,-11,0,11,22])path([[27,z],[45,z]]);
 path([[-27,3],[27,3]],3,0xd5c2a2,2);path([[27,-13],[19,-13]]);
 path([[45,-20],[55,-15],[69,-20],[72,-39],[80,-50],[84,-59]]);
 path([[69,-20],[64,-9],[68,-2],[76,-2],[80,9],[80,90],[71,110],[59,108]]);
 path([[45,18],[43,38],[39,67],[36,94],[39,108],[59,108]]);
 path([[0,114],[26,115],[39,108]]);path([[0,77],[19,72],[39,67]]);
 path([[-39,44],[-37,72],[-35,98],[-43,130]]);
 path([[0,114],[-25,114],[-39,111]]);path([[0,76],[-21,68],[-37,72]]);
 path([[-32,-43],[-32,-77]],3,0xb3ae9c,2);path([[-32,-77],[-22,-77],[4,-77],[17,-78],[40,-76],[51,-69],[48,-51],[45,-36]]);
 path([[4,-77],[4,-43]]);path([[26,-40],[26,-57]]);path([[40,-65],[40,-57],[32,-54],[26,-54]]);
 path([[40,-65],[47,-71]]);path([[48,-51],[60,-55],[72,-39]]);
 path(Array.from({length:38},(_,k)=>[-22+2*sin((k-18)*.23),k-79]),2.3);
 beds.forEach(([x,z],j)=>{
 let curve=t=>j===8?x:x+1.7*sin(t*.28);
 path(Array.from({length:29},(_,k)=>[curve(k-14),z+k-14]),2.05);
 if(j===8)return;
 for(let s of [-1,1]){let Z=z+14*s;path([[x<0?-37:42,Z],[curve(14*s),Z],[x<0?-73:80,Z]],2.2)}
 })
}
function terrain(){
 const r=rng(804);
 function pt(x,z){return [x,ground(x,z),z]}
 const norm=(x,z)=>unit([ground(x-.45,z)-ground(x+.45,z),.9,ground(x,z-.45)-ground(x,z+.45)]);
 for(let x=-140;x<140;x+=2)for(let z=-132;z<174;z+=2){
 let a=pt(x,z),b=pt(x,z+2),c=pt(x+2,z+2),d=pt(x+2,z),col=blendColor(0x517633,0xa4b951,.43+.19*sin(x*.42+z*.16)+.17*cos(z*.36)+.16*r());
 if(abs(x)<46&&z<20&&z>-42)col=0xb4a68a;
 if(hyp(x/27,(z-37)/13)<1)col=0x507f6e;
 for(let [cx,cz,tint] of beds)if(abs(cx-x)<15&&abs(cz-z)<14)col=blendColor(col,tint,.27);
 let ns=[norm(x,z),norm(x,z+2),norm(x+2,z+2),norm(x+2,z)];
 tri(a,b,c,col,15,ns);tri(c,d,a,col,15,[ns[2],ns[3],ns[0]])
 }
 // Rounded overlapping ridges with a broken forest silhouette. Offset the
 // centre of the ranges so no ridge cuts through the southern flower beds.
 const peak=rng(590);
 for(let k=0;k<4;k++){
  const count=924,base=[0x375743,0x3b5960,0x445b6a,0x5c6684][k],ridge=[];
  for(let i=0;i<count;i++){
   let a=i*tau/count,b=a+1.78*k,dist=158+k*40+6*sin(4*b)-3*cos(12*b)+1.4*sin(b*30),
   h=22+k*15+7.2*sin(5*b)+4.7*cos(9*b)+2*sin(17*b)+1.35*sin(48*b)+.8*sin(91*b)+.7*peak();
   ridge.push([[dist*sin(a),h,22+dist*cos(a)],[(dist-25)*sin(a),-5,22+(dist-25)*cos(a)]])
  }
  for(let j=0;j<count;j++){
   let [a,b]=ridge[j],[c,d]=ridge[(j+1)%count],col=blendColor(base,0x9a9879,.035+.05*sin(j*.043+k));
   tri(a,b,c,col,18);tri(b,d,c,col,18);
   if(k<2){
    for(let n=0;n<4;n++){
     let s=n*.25,x=mix(a[0],c[0],s),y=mix(a[1],c[1],s)-.46,z=mix(a[2],c[2],s),h=.58+peak()*1.62,t=j*tau/count;
     tri([x-.46*cos(t),y,z+.46*sin(t)],[x,y+h,z],[x+.46*cos(t),y,z-.46*sin(t)],base,18)
    }
   }
  }
 }
 for(let {points,width,col,mat} of lines){
 for(let i=1;i<points.length;i++){
 let [x,z]=points[i-1],[X,Z]=points[i],L=hyp(X-x,Z-z),u=(X-x)/L,v=(Z-z)/L;
 if(!L)continue;let n=Math.ceil(L/.72);
 function mark(s,l){let a=x+s*u-v*l,b=z+s*v+u*l;return [a,ground(a,b)+.071,b]}
 for(let j=0;j<n;j++){
 let t=j*L/n-.055,m=(j+1)*L/n+.055;
 for(let side of [-1,1]){
 let a=mark(t,0),b=mark(t,width*.5*side),c=mark(m,width*.5*side),d=mark(m,0);
 tri(a,b,c,col,mat,[up,up,up]);tri(a,c,d,col,mat,[up,up,up]);
 if(mat===2)beam(...b,...c,.16,.15,0x918b7e,2)
 }}
 }}
 // Turned bronze finials with a flared base, joint rings and acorn-shaped spire.
 const giboshi=prefab(()=>{
  let profile=[[0,.118],[.042,.119],[.049,.101],[.088,.101],[.094,.114],[.115,.104],[.151,.072],[.169,.084],[.193,.102],[.225,.099],[.268,.078],[.297,.043],[.331,.02],[.356,.004]];
  for(let i=1;i<profile.length;i++){
   let [a,r]=profile[i-1],[b,R]=profile[i];
   rod(0,a,0,0,b,0,r,i===2||i===5?0xae7d40:i%2?0x735a3d:0x776e51,13,R,16)
  }
 },()=>rod(0,0,0,0,.31,0,.126,0x706044,13,.056,8),22,129);
 // Forecourt, masonry bridge, bronze railings
 box(0,.033,10,26,.085,15,0xbfb5a3,2);
 for(let i=0;i<34;i++){
 let z=20.5+i,y=.09+.56*Math.sin(pi*i/33);
 box(0,y-.36,z,5.4,.72,1.02,0xb7b2aa,2);floor(0,z,5.4,1.02,y);
 for(let s of [-1,1]){
 let x=2.55*s;block(x,z,.18,1,y-.6,y+1.0);
 if(i%3===0){rod(x,y-.1,z,x,y+1.09,z,.104,0xbe371b,12);giboshi(x,y+1.046,z)}
 if(i<33)for(let l of [.32,.7,.94]){
  let h=.09+.56*Math.sin(pi*(i+1)/33);
  beam(x,y+l,z,x,h+l,z+1,.135,.105,0xba3723,1);
  if(l===.94)beam(x,y+l+.053,z,x,h+l+.053,z+1,.136,.014,0x763725,1)
 }
 }}
 for(let j=0;j<80;j++){
 let z=-43-.4*j,y=(j+1)*.2;box(-32,y-.22,z-.2,3.9,.44,.43,0xa9a496,2);floor(-32,z-.2,4,.41,y)
 }
 function lantern(x,z){
 let y=ground(x,z)+.04;
 // Paired Kasuga lanterns by the worship hall and the first gate.
 // Keep the old light and collision anchors independent of the visible footing.
 if(abs(x)===3.9 && [7,14,20,67,76].includes(z)){
  const stone=0x88877d, edge=0x979386, recess=0x625f52, weathered=0x787966;
  const baseY=ground(x,z), datum=z<=20?.0755:0;
  // One continuous profile per carved block. The first and last points
  // lie on the axis. The shade corners rise towards the six roof ridges.
  function carve(rows,sides=32,steps=1){
   const corner=(i,s,h,rise,turn)=>{
    const a=tau*(i-.5)/sides,b=tau*(i+.5)/sides;
    return [x+s*mix(sin(a),sin(b),turn),baseY+h+rise*(2*turn-1)**2,
            z+s*mix(cos(a),cos(b),turn)]
   };
   for(let i=0;i<sides;i++){
    let last;
    for(const [h,s,c=stone,rise=0] of rows){
     const arc=[];
     for(let j=0;j<=steps;j++)arc.push(corner(i,s,h,rise,j/steps));
     if(last)for(let j=0;j<steps;j++){
      if(last.s>0)tri(last.arc[j],last.arc[j+1],arc[j+1],c,2);
      if(s>0)tri(last.arc[j],arc[j+1],arc[j],c,2)
     }
     last={arc,s}
    }
   }
  }
  // Sink the rough lower edge below both the courtyard paving and the soil.
  carve([[-.10,0],[-.10,.499,recess],[datum+.043,.499,0x706e60],
   [datum+.073,.478,weathered],[datum+.082,.438,edge],[datum+.091,.421,recess],
   [datum+.121,.422],[datum+.144,.391,edge],[.244,.326],[.244,0]],8);
  carve([[.232,0],[.232,.342],[.262,.338],[.268,.308,edge],[.279,.302,recess],
   [.292,.318],[.324,.294],[.357,.242],[.394,.207],[.409,.196],
   [.424,.211,edge],[.446,.202],[.45,.176,recess],[.465,.169],
   [.529,.154],[.978,.137],[.995,.153,edge],[1.024,.154],
   [1.033,.14,recess],[1.044,.142],[1.058,.164],[1.085,.174],
   [1.111,.183],[1.155,.228],[1.21,.322],[1.221,0]],32);
  // Cut-stone shelf, drip groove and recessed window sill.
  carve([[1.194,0],[1.194,.287],[1.231,.377,recess],[1.237,.403],
   [1.255,.421],[1.305,.421],[1.317,.407,edge],[1.324,.353],
   [1.338,.326,recess],[1.355,.328],[1.374,.31,edge],[1.374,0]],6);
  carve([[1.352,0],[1.352,.304],[1.385,.305],[1.408,.272,edge],[1.408,0]],6);
  // Six recessed washi panels with dark joinery. The stone piers face
  // outward at the vertices and the middle of a window faces the approach.
  for(let i=0;i<6;i++){
   const a=i*pi/3,b=a+pi/6;
   const pier=(h,w,d,r,c)=>box(x+r*sin(b),baseY+h,z+r*cos(b),w,d,w,c,2,b);
   pier(1.624,.076,.474,.265,stone);
   pier(1.427,.095,.055,.261,edge);
   pier(1.818,.072,.104,.266,recess);
   pier(1.839,.099,.045,.26,edge);
   const pane=(offset,h,r,w,d,thickness,c,m=1)=>
    box(x+r*sin(a)+offset*cos(a),baseY+h,z+r*cos(a)-offset*sin(a),w,d,thickness,c,m,a);
   pane(0,1.621,.189,.222,.462,.018,0xffc480,5);
   for(let sign of [-1,1]){
    pane(.1*sign,1.619,.208,.021,.428,.024,0x4c3824);
    pane(0,1.62+.165*sign,.212,.211,.016,.02,0x523822);
    pane(0,1.62+.198*sign,.212,.216,.022,.027,0x483824)
   }
   if(i%3!==0)pane(0,1.62,.204,.013,.35,.012,0x533f27);
   else pane(0,1.649,.205,.20,.011,.012,0x644328)
  }
  carve([[1.833,0],[1.833,.281,recess],[1.858,.309],[1.889,.309],
   [1.897,.341,edge],[1.931,.36,recess],[1.94,0]],6);
  carve([[1.924,0],[1.924,.352,recess],[1.941,.417,recess,.009],
   [1.951,.494,weathered,.027],[1.951,.531,recess,.046],[1.963,.547,weathered,.051],
   [2.011,.547,weathered,.054],[2.025,.529,edge,.051],[2.034,.467,weathered,.038],
   [2.057,.381,weathered,.029],[2.098,.306,weathered,.016],[2.15,.24,stone,.008],
   [2.211,.184,stone,.004],[2.242,.147],[2.245,0]],6,8);
  // Curved jewel finial on a separate, turned lotus seat.
  carve([[2.226,0],[2.226,.136],[2.254,.15],[2.271,.147,edge],
   [2.282,.099,recess],[2.299,.087],[2.317,.093],[2.325,.127],
   [2.348,.137],[2.367,.119],[2.382,.071,recess],[2.396,.078],
   [2.413,.101],[2.441,.113],[2.476,.115],[2.513,.102],[2.553,.072],
   [2.591,.038],[2.628,.012],[2.646,0]],24);
  // Same nine pairs of terrain RNG samples as the original moss patches.
  for(let i=0;i<9;i++){
   const a=r()*tau,w=.056+.077*r(),side=a*3/pi,corner=2*abs(side-Math.round(side));
   const radius=.357/cos(corner*pi/6);
   ell(x+radius*sin(a),baseY+2.043+.032*corner*corner,z+radius*cos(a),
       w,.024,.064,0x66733f,15,a,.29)
  }
  glow(x,y+1.59,z,1.45,0xff9137);block(x,z,.55,.55,y-.15,y+2.35);
  return
 }
 const ring=(lo,hi,b,t,c=0x817f72,k=24)=>rod(x,y+lo,z,x,y+hi,z,b,c,2,t,k);
 ring(-.18,.08,.54,.54,0x676859,20);ring(.08,.17,.53,.43,0x89887d,20);
 ring(.17,.23,.39,.39);ring(.23,.36,.365,.23);ring(.36,.394,.246,.22);
 ring(.39,1.01,.181,.151);ring(.402,.431,.206,.195);ring(.447,.469,.185,.181);ring(.914,.948,.169,.169);ring(.949,.986,.179,.181);
 for(let j=0;j<18;j++){
  let t=tau*j/18;
  rod(x+.181*sin(t),y+.466,z+.181*cos(t),x+.153*sin(t),y+.91,z+.153*cos(t),.009,0x6b685b,2,.008,4)
 }ring(.98,1.08,.19,.219);ring(1.08,1.2,.223,.4);
 ring(1.2,1.265,.456,.456,0x605f54,18);ring(1.265,1.327,.395,.322,0x888b81,18);
 rod(x,y+1.324,z,x,y+1.843,z,.232,0xffbf77,5,.23,8);
 for(let i=0;i<8;i++){
  let a=i*pi/4,X=x+.267*sin(a),Z=z+.267*cos(a);
  rod(X,y+1.3,Z,X,y+1.9,Z,.044,0x5c5a4c,2,.048,6);
  for(let j of [1.39,1.76])box(x+.258*sin(a+pi/8),y+j,z+.258*cos(a+pi/8),.21,.031,.024,0x484237,1,a+pi/8)
 }
 ring(1.828,1.91,.325,.38);ring(1.91,1.974,.55,.561,0x555749,24);
 ring(1.974,2.029,.561,.393,0x727462,24);ring(2.029,2.111,.393,.272,0x7a8069,24);
 ring(2.111,2.23,.272,.173,0x777661,24);ring(2.23,2.274,.173,.115);ring(2.28,2.317,.138,.138);
 ring(2.31,2.39,.079,.124);ring(2.39,2.475,.124,.082);ring(2.47,2.58,.082,.007);
 for(let i=0;i<9;i++){let a=r()*tau;ell(x+.369*sin(a),y+2.039,z+.369*cos(a),.08+r()*.08,.06,.093,0x6c7a44,15)}
 glow(x,y+1.59,z,1.45,0xff9137);block(x,z,.55,.55,y-.15,y+2.35)
 }
 for(let z of [7,14,20,54,67,76])for(let s of [-1,1])lantern(s*3.9,z);
 for(let z of [-47,-55,-63,-71])for(let s of [-1,1])lantern(-32+s*2.7,z);
 for(let [x,z] of beds){
 let X=x+4.05,Z=z+10,y=ground(X,Z)+.05;
 for(let j of [-1,0,1])box(X,y+.47,Z+.21*j,2.45,.115,.2,0xa65d35,1);
 for(let j of [-1,1])box(X+j*.93,y+.23,Z,.14,.52,.54,0x633a24,12);
 box(X,y+.89,Z+.31,2.4,.29,.085,0x9c5a32,1);
 for(let j of [-1,1])box(X+j*.93,y+.72,Z+.31,.115,.66,.09,0x723c22,12);
 block(X,Z,2.45,.63,y-.3,y+1.12);lantern(x-3.7,z-11);
 act(X,y+1,Z,'在花間小憩',()=>{player.x=X;player.z=Z-.56;player.y=walk(X,Z-.56);player.yaw=0;player.pitch=-.07;sitting=true;toast('輕移一步即可起身')})
 }

}
