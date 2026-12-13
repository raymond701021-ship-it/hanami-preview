// 花見 · 組物、格天井、釣燈籠與室內工藝
// 建築的座標與 temples() 一致。所有近景模型皆以局部座標製作，照明另以世界座標放置。
function craft(){
 const PI=Math.PI, pair=[-1,1], sin=Math.sin, cos=Math.cos;
 const sumi=0x272329, bronze=0x344342, verdigris=0x566b60, brass=0xbb8643,
       gilt=0xe6ba6b, kiri=0xbf8457, cedar=0x703c29, red=0xa53621, wine=0x65251e,
       silk=0x304a49, lacquer=0x422324, washi=0xf4e0b9, honey=0xffcd7d;
 const detail=(fn,dist=18)=>prefab(fn,()=>{},dist,dist+4);
 function drum(x,y,z,h,r,c,m=13,t=r,n=12){
  rod(x,y,z,x,y+h,z,r,c,m,t,n)
 }
 // 六角釣燈籠採銅製反翹頂蓋，燈室以和紙與細肋組成。
 function hanging(fine){
  drum(0,-.36,0,.36,.021,bronze,13,.021,6);
  drum(0,-.39,0,.067,.091,brass,13,.033);
  drum(0,-.535,0,.162,.41,verdigris,13,.07,6);
  drum(0,-.586,0,.053,.307,bronze,13,.352,6);
  drum(0,-.956,0,.38,.255,honey,5,.255,6);
  drum(0,-1.002,0,.052,.262,bronze,13,.31,6);
  drum(0,-1.082,0,.08,.083,verdigris,13,.259,6);
  if(!fine)return;
  drum(0,-1.113,0,.049,.045,gilt,13,.089);
  drum(0,-1.178,0,.078,.008,brass,13,.045);
  for(let y of [-.603,-.95])drum(0,y,0,.016,.274,brass,13,.274,6);
  for(let i=0;i<6;i++){
   let a=PI*i/3, X=sin(a), Z=cos(a);
   for(let k=0;k<2;k++){
    const c=a+k*PI/6;
    rod(.242*sin(c),-.956,.242*cos(c),.242*sin(c),-.582,.242*cos(c),k?.011:.022,bronze,13,k?.011:.022,5);
   }
   rod(.05*X,-.382,.05*Z,.37*X,-.501,.37*Z,.016,bronze,13,.022,5);
   rod(.37*X,-.501,.37*Z,.458*X,-.471,.458*Z,.025,verdigris,13,.019,6);
   drum(.458*X,-.492,.458*Z,.065,.021,gilt,13,.006,6);
   if(i%2===0){
    rod(.36*X,-.501,.36*Z,.36*X,-.766,.36*Z,.008,brass,13,.008,5);
    drum(.36*X,-.831,.36*Z,.078,.041,verdigris,13,.015,6)
   }
  }
 }
 const lantern=prefab(()=>hanging(true),()=>hanging(false),10,23);
 const andon=detail(()=>{
  drum(0,-.405,0,.405,.015,sumi,12,.015,6);
  box(0,-.429,0,.536,.057,.536,lacquer,1);
  box(0,-.667,0,.472,.43,.472,0xffdb98,5);
  box(0,-.91,0,.54,.065,.54,lacquer,1);
  box(0,-.946,0,.399,.012,.399,washi,4);
  for(let k of pair){
   for(let j of pair)box(k*.237,-.663,j*.237,.04,.46,.04,cedar,12);
   for(let y of [-.517,-.816]){
    box(0,y,k*.239,.48,.022,.025,cedar,1);
    box(k*.239,y,0,.024,.022,.481,cedar,1)
   }
   for(let j of pair){
    box(j*.073,-.664,k*.239,.014,.446,.021,kiri,12);
    box(k*.239,-.664,j*.073,.021,.446,.014,kiri,12)
   }
  }
 },14);
 // 將格天井嵌入既有縱梁之間，橫向補上格條。
 function coffer(w,d,rank){
  let ends=[.12],n=Math.round(d/1.38),p=(d-.24)/n;
  for(let i=1;i<w;i+=1.48)ends.push(i);
  ends.push(w-.12);
  for(let j=0;j<=n;j++){
   let z=.12-d/2+j*p;
   box(0,-.147,z,w-.195,.177,.147,rank?wine:lacquer,1);
   box(0,-.235,z,w-.204,.034,.078,rank?brass:cedar,1)
  }
  for(let i=1;i<ends.length;i++){
   let x=(ends[i]+ends[i-1]-w)/2,b=ends[i]-ends[i-1]-.159;
   if(b<.02)continue;
   for(let j=0;j<n;j++){
    let z=(j+.5)*p+.12-d/2;
    box(x,-.079,z,b,.053,p-.158,[0x915338,0xa9633c,0x955534,0x884830][(5*j+3*i+j*i)%4],1);
    if(rank&&b>.49){
     for(let k of pair){
      box(x+k*(b/2-.02),-.126,z,.042,.059,p-.146,cedar,12);
      box(x,-.124,z+k*(p/2-.092),b,.058,.044,cedar,1)
     }
     if(rank===2||!((i+j)%2)){
      box(x,-.117,z,.39,.036,.39,rank===2?silk:wine,1,PI/4);
      box(x,-.139,z,.338,.011,.338,brass,13,PI/4);
      box(x,-.147,z,.31,.012,.31,lacquer,1,PI/4);
      for(let k=0;k<8;k++){
       let a=k*PI/4;
       let center=[x,-.167,z],tip=[x+.182*sin(a),-.157,z+.182*cos(a)];
       for(let s of pair){
        let edge=[x+.105*sin(a+s*.295),-.159,z+.105*cos(a+s*.295)];
        tri(center,s===1?edge:tip,s===1?tip:edge,s===1?gilt:brass,13)
       }
      }
      box(x,-.166,z,.091,.028,.091,gilt,13,PI/4)
     }
    }else if(!rank&&b>.3){
     box(x,-.11,z,.028,.028,p-.151,cedar,1)
    }
   }
  }
 }
 // 障子上方的欄間以菱格木條收邊。
 function rail(w,h,rank){
  const y=(h+2.134)/2,ht=h-2.65,n=Math.floor((w/2-1.46)/.5);
  for(let k of pair){
   let begin=rank===2?2.1:1.38, len=w/2-begin-.27;
   if(len<=0)continue;
   let cx=k*(begin+len/2);
   box(cx,y,.127,len,ht,.055,rank?wine:cedar,1);
   for(let j of pair)box(cx,y+j*ht/2,.17,len+.045,.053,.049,rank?brass:kiri,1);
   for(let i=0;i<n;i++){
    let x=k*(begin+len*(i+.5)/n),r=len/n*.49,t=Math.min(ht*.43,.312);
    for(let j of pair){
     for(let s of pair)box(x+j*r*.5,y+s*t*.5,.168,.024,Math.hypot(r,t)+.008,.034,rank?gilt:kiri,1,0,0,j*s*Math.atan2(r,t));
    }
    if(rank)box(x,y,.192,.084,.084,.023,brass,13,0,0,PI/4)
   }
  }
 }
 // 絹本掛軸上的遠山、夕陽與松枝依序設色。
 function kakemono(type){
  const cloth=[silk,wine,0x4c4352][type],dusk=[0xc4452d,0xba632f,0xbc8f47][type];
  box(0,0,0,1.075,1.953,.041,cloth,4);
  box(0,0,.023,.924,1.611,.012,brass,13);
  box(0,0,.032,.89,1.579,.011,0xe8d3a8,4);
  for(let k of pair){
   rod(-.58,k*.976,0,.58,k*.976,0,.033,lacquer,1);
   rod(k*.56,-.976,0,k*.623,-.976,0,.04,brass,13);
   rod(k*.425,.98,0,0,1.134,-.059,.009,kiri,1,.009,5);
   box(k*.248,.87,.025,.061,.237,.014,brass,13);
   box(k*.248,.87,.034,.039,.237,.009,cloth,4)
  }
  rod(0,1.134,-.184,0,1.134,-.039,.019,brass,13,.013,6);
  let J=type===1?-1:1;
  rod(.165*J,.425,.038,.165*J,.425,.041,.137,dusk,4,.137,32);
  function sweep(a,b,c,z,col){
   const pt=p=>[p[0]*J,p[1],z];
   tri(pt(a),pt(J===1?b:c),pt(J===1?c:b),col,4)
  }
  for(let k=0;k<4;k++){
   let y=.182-.194*k,z=.043+k*.002,last;
   for(let i=0;i<=20;i++){
    let x=.044*i-.44,v=.81*i+type*23+1.51*k;
    let p=[x,y+.079*Math.sin(v*.59)+.053*Math.cos(1.5*v)+.017*Math.cos(v*7)];
    if(last){
     const c=[0xc7b896,0xad9c7f,0x878670,0x586257][k];
     sweep(last,[last[0],-.785],p,z,c);
     sweep(p,[last[0],-.785],[x,-.785],z,c)
    }
    last=p
   }
  }
  let path=[[-.38,-.78],[-.274,-.41],[-.29,-.19],[-.13,.128],[-.12,.345],[-.04,.497]];
  for(let i=1;i<path.length;i++){
   let a=path[i-1],b=path[i],r=.039-i*.005;
   sweep([a[0]-r,a[1]],[a[0]+r,a[1]],[b[0]+r*.92,b[1]],.056,bronze);
   sweep([a[0]-r,a[1]],[b[0]+r*.92,b[1]],[b[0]-r*.92,b[1]],.056,bronze);
   if(i>1){
    let u=b[0]+(i%2?.156:-.126),v=b[1]-.035;
    sweep([b[0],b[1]-.08],[u,v],[b[0],b[1]-.118],.058,bronze);
    for(let j=-6;j<=6;j++){
     let t=.018*j,w=v+.07-.0018*j*j+.016*Math.sin(j*2.94);
     sweep([u,v-.026],[u+t+.028,w-.011],[u+t-.02,w],.06+j*.0002,type===1?(j%2?0xab4626:0x7e381d):(j%2?0x253e3f:0x384c43))
    }
   }
  }
  box(.326*J,-.613,.059,.088,.104,.009,red,4);
  for(let j=0;j<3;j++)box((.304+j*.022)*J,-.611,.065,.009,.071-j*.009,.003,washi,4)
 }
 const scroll=[0,1,2].map(k=>detail(()=>kakemono(k),11));
 // 青瓷梅瓶的圈足、肩、細頸與口緣分段成形。
 const vase=detail(()=>{
  const clay=0x86ab9f;
  let profile=[[0,.088],[.026,.088],[.052,.113],[.168,.157],[.239,.15],[.289,.121],[.324,.061],[.423,.049],[.444,.063]];
  for(let i=1;i<profile.length;i++){
   let [y,r]=profile[i-1],[h,t]=profile[i];
   drum(0,y,0,h-y,r,i===1?bronze:clay,0,t,16)
  }
  drum(0,.443,0,.01,.064,brass,13,.063,16);
  drum(0,.453,0,.002,.05,sumi,0,.05,16);
  for(let k of pair){
   let u=k>0?.233:-.341,v=k>0?.993:.773;
   rod(.005*k,.452,0,.093*k,.646,.032,.01,cedar,12,.008,5);
   rod(.093*k,.646,.032,u,v,.017,.008,lacquer,12,.004,5);
   for(let i=0;i<3;i++){
    let t=(i+1)/3,x=.093*k*(1-t)+u*t,y=.646*(1-t)+v*t,z=.032-.015*t;
    let b=x+k*.081*sin(4*i),h=y+.076,f=.071*cos(i*3);
    rod(x,y,z,b,h,f,.006,lacquer,12,.003,5);
    for(let j=0;j<5;j++){
     let a=j*2*PI/5;
     rod(b,h,f,b+.032*sin(a),h+.032*cos(a),f+.013,.009,i%2?0xe99f98:0xffdbc1,4,.017,5)
    }
    drum(b,h,f+.012,.012,.01,gilt,13,.009,6)
   }
  }
 },10);
 const niche=detail(()=>{
  // 以背板固定壁架，保留地面的通行空間。
  box(0,-.043,0,1.52,.075,.427,cedar,1);
  box(0,-.093,0,1.394,.037,.381,lacquer,1);
  for(let k of pair){
   box(.54*k,-.156,-.042,.087,.156,.299,wine,1);
   box(.54*k,-.155,.115,.09,.047,.021,gilt,13);
   box(.54*k,-.242,-.12,.069,.091,.151,cedar,12)
  }
 },19);
 const tea=detail(()=>{
  box(0,.016,0,.584,.032,.355,0x451d19,1);
  for(let k of pair){
   box(k*.278,.036,0,.032,.02,.363,red,1);
   box(0,.036,k*.165,.554,.022,.021,red,1)
  }
  for(let j=0;j<3;j++){
   let x=(j-1)*.165,z=j%2?-.038:.032;
   drum(x,.032,z,.061,.038,0xe7cda7,0,.066,14);
   drum(x,.093,z,.003,.057,0x72814c,0,.057,14)
  }
 },12);
 const writings=detail(()=>{
  for(let i=0;i<3;i++){
   let y=i===2?.111:.041,z=i===2?0:i?.05:-.05;
   rod(-.236,y,z,.236,y,z,.044,i===0?silk:i===1?wine:washi,4,.044,12);
   rod(-.017,y,z,.017,y,z,.047,brass,13,.047,12);
   for(let k of pair)rod(k*.236,y,z,k*.267,y,z,.021,lacquer,1,.021,8)
  }
 },10);
 // 斗栱對準正面柱心，橫向肘木支撐上層桁木。
 function bracket(rank){
  let c=rank?red:cedar;
  box(0,-.365,.044,.504,.107,.446,lacquer,1);
  box(0,-.286,.073,1.32,.12,.29,c,1);
  box(0,-.217,.094,1.407,.038,.337,rank?gilt:kiri,1);
  box(0,-.164,.291,.223,.199,.969,c,1);
  box(0,-.158,.783,.231,.174,.034,washi,1);
  for(let k of pair){
   box(.556*k,-.168,.117,.233,.121,.312,lacquer,1);
   box(.556*k,-.079,.117,.298,.061,.356,c,1);
   box(.556*k,-.028,.192,.178,.072,.59,cedar,1);
   box(.556*k,-.036,.489,.115,.071,.022,rank?brass:kiri,1);
   box(k*.348,-.293,.229,.218,.059,.042,rank?brass:kiri,1);
  }
  rod(0,-.157,.794,0,-.157,.817,.066,brass,13,.048,10)
 }
 const joinery=[0,1].map(r=>detail(()=>bracket(r),17));
 // 低簷的瓦當與瓦壟沿著 roof() 的各段斜面排列，保留轉角的反翹弧度。
 function eaves(w,d){
  let a=(w+2.8)/2,l=(d+2.7)/2,f=Math.min(a*.76,l*.77);
  for(let side of pair){
   let n=Math.round(a/.174);
   for(let i=1;i<n;i++){
    let u=2*i/n-1,x=a*u,z=side*l;
    let q=Math.abs(u)*5,k=Math.floor(q),h=.116+.29*((1-q+k)*(k/5)**4+(q-k)*((k+1)/5)**4);
    rod(x,h,z+side*.111,x,h,z-side*.092,.073,0x4b4e53,3,.061,7);
    rod(x,h,z+side*.12,x,h,z+side*.107,.041,0x86806c,3,.041,5);
    box(x,h-.251,z-side*.45,.101,.121,.964,cedar,1,0,.089*side);
    box(x,h-.289,z+side*.035,.103,.108,.018,kiri,1);
    if(i%2===0||Math.abs(x)>=a-f-.15)continue;
    let y=h;
    for(let j=1;j<=3;j++){
     let v=j/3,b=.116+1.78*(.37*v+.63*v*v)+.29*(x/(a-f*v))**4*(1-v);
     rod(x,y,z,x,b,side*l*(1-v),.04,0x474e58,3,.04,6);z=side*l*(1-v);y=b
    }
   }
   box(0,-.135,side*(d/2+.918),w+.82,.189,.127,lacquer,1)
  }
 }
 const frames=new Map();
 function room(id,X,Z,w,d,r=0,q=0,Y=.54){
  const h=[3.07,3.29,3.84][r],u=d*.5,a=w*.5;
  function pt(x,y,z){return [X+x*cos(q)+z*sin(q),Y+y,Z+z*cos(q)-x*sin(q)]}
  const put=(model,x,y,z,s=1,t=0)=>model(...pt(x,y,z),s,q+t);
  let key=[w,d,r].join('/');
  if(!frames.has(key)){
   const ceiling=detail(()=>coffer(w,d,r),11);
   const panel=detail(()=>rail(w,h,r),11);
   const tile=r?null:detail(()=>eaves(w,d),15);
   frames.set(key,{ceiling,panel,tile})
  }
  const {ceiling,panel,tile}=frames.get(key);
  put(ceiling,0,h,0);
  if(tile)put(tile,0,h,0);
  for(let k of pair){
   put(joinery[r?1:0],k*(r===2?2.72:1.68),h,u+.414,r===2?1.23:.88);
   put(panel,0,0,u*k,1,k>0?PI:0)
  }
  // 懸燈下緣與地坪至少相隔 2.19 公尺。
  function light(x,z,s,cast=r>0){
   put(cast?lantern:andon,x,h,z,s,cast?PI/6:0);
   glow(...pt(x,h-(cast?.753:.675)*s,z),s*(cast?1.43:1.11),cast?0xff9e4e:0xffb15e)
  }
  function art(x,type,scale=.836,z=-u+.184){
   put(scroll[type],x,2.396-scale*.977,z,scale);
  }
  function alcove(x,type){
   art(x,type,.82);
   put(niche,x,.691,-u+.294);
   put(vase,x-.421,.691,-u+.33,.61);
   put(writings,x+.326,.691,-u+.32,.81)
  }
  if(id==='A3'){
   for(let k of pair){
    for(let z of [-1.23,1.19])light(2.17*k,z,1.086);
    light(4.74*k,2.78,.91);
    alcove(k*3.166,k>0?0:1)
   }
  }else if(id==='A4'){
   for(let k of pair){
    light(1.792*k,-1.83,.895);
    light(1.792*k,1.88,.83);
    alcove(k*2.773,k>0?2:1)
   }
  }else if(id==='A5'||id==='G1'){
   for(let k of pair){
    light(k*1.616,1.47,.901);
    art(k*(a-1.589),k>0?2:0)
   }
  }else if(id==='A6'){
   for(let k of pair)light(k*1.841,-.681,.825);
   art(.026,1)
  }else if(id==='A7'){
   art(0,2);
   for(let j=-1;j<=1;j++)light(j*2.4,.17,j?.691:.739,true)
  }else if(id==='A8'){
   for(let k of pair){
    light(k*2.54,-1.14,.782);
    alcove(k*2.86,k>0?1:2)
   }
   put(writings,1.519,.69,2.197,.785,PI/2)
  }else if(id==='A9'){
   for(let k of pair)light(k*1.94,.23,.711,true)
  }else if(id==='A11'||id==='A12'){
   for(let k of pair){
    light(k*2.5,1.56,.787);
    art(k*2.5,k>0?0:1,.757,-.227)
   }
   light(2.5,-2.04,.698);
   if(id==='A11')put(writings,1.341,.733,-1.811,.881,PI/2);
   if(id==='A12')art(2.5,2)
  }else if(id==='B1'){
   light(0,.38,.875);
   put(writings,-1.502,.786,.265,.93,PI/2)
  }else if(id==='B2'){
   light(0,-1.057,.783);
   light(0,1.742,.751)
  }else if(id==='B3'){
   light(1.81,1.09,.776);
   put(tea,2.208,.43,1.069,.93);
   put(vase,3.05,.43,1.101,.797);
   put(scroll[1],-1.701,1.329,.127,.823)
  }else if(id==='B4'||id==='F4'){
   light(-1.82,.44,.819);
   if(id==='B4')art(1.854,0);
   if(id==='F4')put(writings,1.65,.72,1.382,.747,PI/2)
  }else if(id==='B5'){
   light(.42,.35,.812);
   put(tea,1.675,.821,.34,.988)
  }else if(id==='E2'||id==='E3'){
   for(let k of pair)for(let z of [-.67,1.78])light(k*2.5,z,.72);
   if(id==='E2')put(tea,-1.91,.91,-2.391,.934)
  }else if(id==='E5'){
   light(2.729,.46,.794);
   put(writings,1.642,.91,.227,.91,PI/2)
  }else{
   for(let k of pair)light(k*2.5,.69,.786)
  }
 }
 for(const [i,x,z,w,d,r] of [
  [3,0,-4,13,10,2],[4,0,-20,10,9,1],[5,0,-34,9,7,1],
  [6,-18,-20,10,8,1],[7,18,-20,10,8,0],[8,18,-4,10,8,1],
  [9,-39,-4,10,8,0],[10,-39,10,10,8,0],[11,-39,-34,10,8,0],[12,-39,-19,10,8,0]
 ])room('A'+i,x,z,w,d,r);
 for(let i=1;i<=5;i++)room('B'+i,36,-39+i*11,8,7);
 for(let j=0;j<4;j++)room('E'+(j+2),j<2?-10:10,j%2?101:85,10,8,0,j<2?PI/2:-PI/2);
 room('F4',73,-9,8,6);
 room('G1',-32,-83,8,8,1,0,ground(-32,-83)+.54)
}


// The hanging indigo silk in the eaves is cut into full spans between support posts.
// The edge of a span is pulled up by its tie cords. The embroidered motif follows
// material coordinates, independent of mesh position and wind.
function brocade(){
 const silk=0x49415d, metal=0xb38a51,wood=0x482b20;
 function maku(a,b,h,z,tall){
  const at=(u,v)=>{
   const dip=Math.sin(Math.PI*u), fold=2*Math.PI*(u*5.5+.043*v*sin(11*u));
   let dx=.026*v*Math.sin(fold+1.7);
   return [a+(b-a)*u+dx,h-v*tall*(.63+.37*dip)-.021*sin(fold+.7)*v,
     z+v*(.068+.064*Math.cos(fold)+.019*Math.cos(fold*2.11+1.3))+.036*dip]
  }
  const normal=(u,v)=>unit(cross(sub(at(u+.001,v),at(u-.001,v)),sub(at(u,v-.001),at(u,v+.001))));
  const data=bucket(a,z,21);
  for(let i=0;i<54;i++)for(let j=0;j<6;j++){
    for(let k of [0,1,3,0,3,2]){
     let u=(i+(k&1))/54,v=(j+(k>>1))/6;
     data.v(at(u,v),normal(u,v),u,v,silk,21)
    }
  }
  let n=Math.ceil((b-a)*3.1);
  for(let i=0;i<=n;i++){
   let x=mix(a,b,i/n);
   box(x,h+.041,z,.066,.17,.063,0x42394b,1);
   rod(x,h+.044,z+.038,x,h+.044,z+.052,.021,metal,13,.017,8)
  }
  for(let sign of [-1,1]){
   let p=at(sign<0?.022:.978,.86);
   rod(...p,p[0]+sign*.084,p[1]-.106,p[2]+.018,.014,metal,13,.026,8);
   for(let j=0;j<7;j++){
    let a=tau*j/7;
    rod(p[0]+sign*.084,p[1]-.099,p[2]+.018,p[0]+sign*.08+sin(a)*.043,p[1]-.266+.018*cos(a),p[2]+.019+.045*cos(a),.011,0xb9854e,1,.014,5)
   }
  }
 }
 function screens(x,y,z,w,n){
  let delta=w/n;
  for(let i=0;i<n;i++){
   let a=x-w/2+i*delta;
   maku(a+.021,a+delta-.021,y,z,.815)
  }
  rod(x-w/2-.08,y+.1,z,x+w/2+.08,y+.1,z,.044,wood,1,.044,10);
  for(let sign of [-1,1])rod(x+sign*(w/2+.04),y+.1,z,x+sign*(w/2+.115),y+.1,z,.062,metal,13,.038,10)
 }
 // The centre is left clear for the shimenawa and the ritual mirror.
 for(let sign of [-1,1]){
   screens(sign*4.486,4.023,1.462,3.406,2);
   for(let j=0;j<13;j++){
     let a=j/12*Math.PI*.83+.26;
     let y=3.661+.508*Math.cos(a),r=.419*Math.sin(a);
     let x=sign*3.286;
     for(let k=0;k<12;k++){
       let t=k*Math.PI/12,u=(k+1)*Math.PI/12;
       rod(x+r*Math.cos(t),y,1.71+r*Math.sin(t),x+r*Math.cos(u),y,1.71+r*Math.sin(u),.005,0x995532,1,.005,4)
     }
   }
   // Lanterns strung from the porch beam.
   for(let i of [0,1]){
    let x=sign*(4.48+.27*i),z=1.677;
    rod(x,4.226,z,x,3.978,z,.025,metal,13,.022,8)
   }
   let xx=sign*2.72;
   for(let y of [.68,.709,.87,3.88,4.04])rod(xx,y,1.414,xx,y+.024,1.414,.273,metal,13,.273,24)
   for(let i=0;i<12;i++){
     let a=tau*i/12;
     rod(xx+.265*sin(a),.76,1.414+.265*cos(a),xx+.277*sin(a),.76,1.414+.277*cos(a),.021,metal,13,.016,8)
   }
 }
 // Shorter lengths at the other primary halls.
 for(let [x,z,w] of [[0,-15.5,10],[0,-30.5,9],[-18,-16,10],[18,0,10]]){
  for(let sign of [-1,1])screens(x+sign*(w*.25+.96),3.55,z+.335,w*.5-2.0,2)
 }
}
