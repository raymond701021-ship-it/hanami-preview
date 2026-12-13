// 花見・神隱之境　建築、參道、商店與室內陳設
// local() 回傳同一局部座標下的幾何、門窗、碰撞和互動生成函式，+Z 為建築正面。
// 尺度以公尺計。每卷屋頂由四側曲面和脊瓦構成，殿堂的門與迴廊共用地坪高度。
function temples(){
 const P=Math.PI,red=0xc93d24,dk=0x392328,ced=0x813f29,oak=0xc58452,rice=0xffeace,gold=0xffc067,tile=0x283247,grey=0x877e79,ink=0x232240,green=0x456859,peach=0xe88571;
 const spin=(x,z,q)=>[x*Math.cos(q)+z*Math.sin(q),z*Math.cos(q)-x*Math.sin(q)];
 // 相同尺寸的前坡與側坡各建一次，旋轉半圈補齊後坡。近景保留瓦壟、搭接與簷底工藝。
 const canopyCache=new Map();
 function canopy(w,d,r,grand,porch){
  const key=[w,d,r,+grand,+porch].join('/');
  if(canopyCache.has(key))return canopyCache.get(key);
  const a=w*.5,l=d*.5,f=Math.min(a*.76,l*.77),lift=grand?.56:.29;
  const main=grand&&(w>15||r>3),tau=2*P;
  const ceramic=0x3b4041,slate=0x44494b,shadow=0x242729,cap=0x575852,
        soot=0x35251e,wood=0x66331f,rouge=grand?0x873321:0x683b28,bronze=0x84724e;
  const ramp=v=>r*v*(.37+.63*v);
  const hipY=v=>ramp(v)+lift*(1-v);
  function slope(k,near){
   // 取沿簷方向為 X，向外為 Z。切換至側坡時，座標與法向量一併轉向。
   const orient=(x,y,z)=>k?[z,y,-x]:[x,y,z];
   const plank=(x,y,z,w,h,d,col,m=1,rx=0)=>box(...orient(x,y,z),w,h,d,col,m,k*P*.5,rx);
   const half=k?l:a,cut=k?l:f,run=k?f:l,edge=k?a:l;
   const span=v=>half-cut*v;
   const height=(u,v)=>ramp(v)+lift*u**4*(1-v);
   const face=(u,v,h=0)=>orient(span(v)*u,height(u,v)+h,edge-run*v);
   const normal=(u,v)=>{
    let dx=4*lift*u**3*(1-v)/Math.max(.002,span(v));
    let dy=r*(.37+1.26*v)-lift*u**4+dx*cut*u;
    return unit(orient(-dx,1,dy/run))
   };
   const mesh=bucket(0,0,3);
   const panel=(A,B,C,D,col,mat=3)=>{
    const n=unit(cross(sub(B,A),sub(D,A)));
    quad(mesh,A,B,C,D,n,col,mat,Math.hypot(...sub(B,A)),Math.hypot(...sub(D,A)))
   };
   const rows=near?Math.ceil(Math.hypot(r,run)/.338):6;
   const div=near?(grand?14:10):8;
   const colors=[0x3d4143,0x383e40,0x3a4041,0x444849,0x3f4545,0x3f4245];
   // 一列瓦的前緣壓在下列背面，薄立面形成水平陰影。UV 用公尺保持瓦紋密度。
   for(let j=0;j<rows;j++){
    let v=j/rows,t=(j+1)/rows,lip=near?.015:.004;
    function knot(u,s,z){
     return [face(u,s,z),normal(u,s),u*span(s),s*run]
    }
    let A=knot(-1,v,lip),D=knot(-1,t,0);
    for(let i=1;i<=div;i++){
     let u=2*i/div-1,B=knot(u,v,lip),C=knot(u,t,0),col=near?colors[(j*13+Math.floor(i/4)+k*2)%colors.length]:ceramic;
     for(let p of [A,B,C])mesh.v(...p,col,3);
     if(!k||j<rows-1)for(let p of [A,C,D])mesh.v(...p,col,3);
     if(near){
      let F=A[0],G=B[0];
      panel([F[0],F[1]-lip,F[2]],[G[0],G[1]-lip,G[2]],G,F,shadow)
     }
     A=B;D=C
    }
   }
   // 丸瓦列互相平行，遇上隅脊即收頭，隨屋面切線調整半圓斷面。
   const N=grand?Math.ceil(2*half/.31):Math.round(half/.174),rise=grand?.068:.054;
   const glazing=[0x505658,0x464e51,0x525656,0x484e4d,0x515655,0x484d52,0x4d5153];
   if(near||main){
    let seg=near?(grand?7:5):3,arcs=near?3:2;
    for(let i=1;i<N;i++){
     let x=half*(2*i/N-1),end=Math.min(1,(half-Math.abs(x))/cut);
     let length=Math.max(2,Math.ceil(end*seg));
     let previous;
     for(let j=0;j<=length;j++){
      let v=end*j/length,u=x/Math.max(.001,span(v));
      let y=height(u,v)+.009,z=edge-run*v;
      let tilt=(r*(.37+1.26*v)-lift*u**4+4*lift*u**4*cut*(1-v)/Math.max(.001,span(v)))/run;
      let up=unit([0,1,tilt]),now=[];
      for(let h=0;h<=arcs;h++){
       let angle=(h/arcs-.5)*P,dx=Math.sin(angle),dy=Math.cos(angle);
       let n=orient(dx,dy*up[1],dy*up[2]);
       let p=add(orient(x,y,z),mul(n,rise));
       now.push([p,n,h*.058,run*v])
      }
      if(previous){
       let col=glazing[(i*3+Math.floor(j/3)+k*2+Math.floor(i/5))%glazing.length];
       for(let h=0;h<arcs;h++)
        for(let p of [previous[h],previous[h+1],now[h+1],previous[h],now[h+1],now[h]])
         mesh.v(...p,col,3)
      }
      previous=now
     }
    }
   }
   // 瓦口、裏甲與茅負分層放樣；簷下收暗，銅皮只露出窄邊。
   const sections=near?Math.ceil(half*3.2):10;
   const profile=near?[
    [0,.015,slate,3],[.066,.012,slate,3],[.076,-.037,shadow,3],[.016,-.069,soot,1],[.018,-.123,wood,1],
    [.033,-.136,bronze,13],[.033,-.151,soot,1],[.003,-.17,rouge,1],[-.006,-.232,soot,1],[-.105,-.22,wood,1]
   ]:[[0,.004,ceramic,3],[.067,.012,ceramic,3],[.066,-.07,wood,1],[.003,-.222,soot,1],[-.105,-.22,wood,1]];
   let last;
   for(let i=0;i<=sections;i++){
    let u=i/sections*2-1,x=half*u,y=height(u,0);
    let pts=profile.map(([z,v])=>orient(x,y+v,edge+z));
    if(i){
     for(let h=0;h<pts.length-1;h++)
      panel(last[h+1],pts[h+1],pts[h],last[h],profile[h][2],profile[h][3]);
     let before=(i-1)/sections*2-1;
     const base=p=>orient(half*p,height(p,0)-.22,edge-.105),
           back=p=>orient((half-.933)*p,height(p,0)*.78-.151,edge-.933);
     panel(base(u),base(before),back(before),back(u),0x4d2d20,1);
     let inset=main?1.724:1.21;
     const inside=p=>orient((half-inset)*p,height(p,0)*.28-.064,edge-inset);
     panel(back(u),back(before),inside(before),inside(u),0x48291e,1)
    }
    last=pts
   }
   // 低殿正面由 craft.js 另配瓦當和垂木。主殿簷端沿用 patina.js 的定位。
   let timber=grand||k||porch;
   if(timber){
    for(let i=0;i<=N;i++){
     let u=2*i/N-1,x=half*u,y=height(u,0),col=glazing[(i*3+k)%7];
     if(near){
      let rad=grand?.088:.073;
      rod(...orient(x,y-.015,edge-.023),...orient(x,y-.015,edge+.095),rad,col,3,rad*.991,8);
      rod(...orient(x,y-.015,edge+.094),...orient(x,y-.015,edge+.112),rad*.685,cap,3,rad*.612,6)
     }
     if(k&&(i===0||i===N))continue;
     if(near||grand){
      let length=grand?1.01:.844;
      plank(x,y-.298,edge-length*.5+.015,.124,.126,length,[wood,0x77432d,rouge,0x753820,wood][i%5],1,.09);
      if(near)plank(x,y-.34,edge+.02,.131,.125,.026,[0x927557,0xa1876d,0xa9825b,0xa88d6d][i%4])
     }
    }
   }
   if(!grand)return;
   // 斗栱之間以通桁相連，木鼻削角，端木的朝向與用色交錯。
   let prev;
   for(let i=0;i<=sections;i++){
    let u=i/sections*2-1,x=(half-.654)*u,y=height(u,0)*.83;
    let p=orient(x,y-.413,edge-.65);
    if(i)rod(...prev,...p,.101,0x512c20,1,.101,6);
    prev=p
   }
   for(let i=0;i<=N;i+=4){
    if(k&&(i===0||i===N))continue;
    let u=i/N*2-1,original=!k&&w>15;
    let x=(half-(original?0:.654))*u,y=height(u,0)*(original?1:.83);
    if(original&&(i===0||i===N))plank(x,y-.391,edge-.684,.181,.145,.308,wood);
    plank(x,y-.505,edge-.727,.427,.112,.367,rouge);
    plank(x,y-.63,edge-.782,.213,.155,.354,soot);
    if(!near)continue;
    let nose=[[0,.047],[.296,.047],[.292,-.031],[.243,-.051],[.222,-.109],[.146,-.129],[0,-.129]];
    let left=nose.map(([z,t])=>orient(x-.074,y-.515+t,edge-.742+z)),
        right=nose.map(([z,t])=>orient(x+.074,y-.515+t,edge-.742+z));
    for(let j=0;j<nose.length;j++){
     let n=(j+1)%nose.length;
     panel(left[n],right[n],right[j],left[j],j===1?0x926749:wood,1);
     if(j>0&&n>0){
      tri(left[0],left[j],left[n],rouge,1);
      tri(right[0],right[n],right[j],rouge,1)
     }
    }
    plank(x,y-.486,edge-.688,.631,.064,.181,0x633727)
   }
  }
  function build(near){
   slope(0,near);slope(1,near);
   // 每半座屋頂分攤兩道隅脊和半根大棟。沿脊加上錯位的熨斗瓦及半圓冠瓦。
   for(let s of [-1,1]){
    let count=near?Math.ceil(Math.hypot(l,f,r)/.58):6;
    let prev=[s*(a+.078),lift+.089,l+.078];
    for(let i=1;i<=count;i++){
     let v=i/count;
     let p=[s*(a-f*v),hipY(v)+.077,l*(1-v)];
     rod(...prev,...p,grand?.126:.095,i%4===1?0x505355:0x484c50,3,grand?.118:.089,near?7:5);
     if(near){
      rod(prev[0],prev[1]-.094,prev[2],p[0],p[1]-.094,p[2],.151,0x343536,3,.146,5)
     }
     prev=p
    }
    if(near){
     rod(s*a,lift+.069,l,s*(a+.118),lift+.105,l+.118,.123,0x363c3f,3,.126,10);
     rod(s*(a+.118),lift+.105,l+.118,s*(a+.143),lift+.116,l+.143,.094,cap,3,.079,10)
    }
   }
   let end=a-f+.45;
   box(end*.5,r-.043,0,end,.246,.349,0x313436,3);
   let n=near?Math.ceil(end/.41):1;
   for(let j=0;j<n;j++){
    let x=(j+.5)*end/n;
    if(near)box(x,r-.068,0,end/n-.009,.062,.423,j%3?slate:ceramic,3);
    rod(x-.5*end/n,r+.044,0,x+.5*end/n,r+.044,0,.163,slate,3,.154,near?10:7)
   }
   rod(end-.038,r+.011,0,end+.092,r+.011,0,.217,0x2d3031,3,.213,12);
   if(near){
    rod(end+.089,r+.011,0,end+.12,r+.011,0,.176,0x66675e,3,.158,12);
    rod(end+.118,r+.011,0,end+.14,r+.011,0,.113,0x414446,3,.094,10)
   }
   if(!grand||w>15)return;
   // 千木保留木質骨架，僅在末段包銅。鰹木端面分別以木芯和銅箍收尾。
   let x=end*.74;
   for(let s of [-1,1]){
    const point=t=>[x,r-.45+1.4*t,s*(-.52+1.38*t)];
    beam(...point(0),...point(.914),.146,.148,0x592f1f,1);
    beam(...point(.883),...point(1),.154,.151,bronze,13);
    if(near){
     beam(...point(.828),...point(.853),.158,.158,0x383930,13);
     beam(...point(.946),...point(.963),.157,.16,0xa98c5d,13)
    }
   }
   for(let j=0;j<3;j++){
    let X=j*.73,y=r+.194;
    let start=j===0?0:-.511;
    rod(X,y,start,X,y,.511,.148,wood,1,.148,12);
    for(let s of j===0?[1]:[-1,1]){
     rod(X,y,s*.431,X,y,s*.522,.157,0x4b4233,13,.15,10);
     if(near){
      rod(X,y,s*.521,X,y,s*.533,.115,0x79563a,1,.108,10);
      rod(X,y,s*.533,X,y,s*.544,.046,bronze,13,.035,8)
     }
    }
   }
  }
  let model=prefab(()=>build(true),()=>build(false),main?46:25,158);
  canopyCache.set(key,model);
  return model
 }
 // 暖簾的染紋隨布面起伏，五瓣紋直接染在布上，兩側保留竹簾與出窗。
 const fabricCache=new Map();
 function fabric(dye){
  if(fabricCache.has(dye))return fabricCache.get(dye);
  function draw(near){
   const nx=near?26:16,ny=near?30:16,data=bucket(0,0,4);
   const weave=(u,t)=>{
    let wave=Math.sin(u*P*4+.42*t)+.31*Math.sin(u*P*8-.38*t);
    return [(u-.5)*.558+.009*t*t*Math.sin(P*u*2+.62),
     .378-.756*t+t**3*(.008*Math.sin(P*4*u)+.008*u),
     t*(.021+.038*wave)+.003*Math.sin(P*u*2)]
   };
   const tint=(a,b,t)=>{
    let c=0;
    for(let i=0;i<=16;i+=8)c+=Math.round(((a>>i)&255)*(1-t)+((b>>i)&255)*t)<<i;
    return c
   };
   let previous;
   for(let j=0;j<=ny;j++){
    let v=j/ny,row=[];
    for(let i=0;i<=nx;i++){
     let u=i/nx,p=weave(u,v),n=unit(cross(sub(weave(u+.001,v),weave(u-.001,v)),sub(weave(u,v-.001),weave(u,v+.001))));
     let x=.558*(u-.5),y=.363-.756*v,d=.155-Math.hypot(x,y);
     for(let k=0;k<5;k++){
      let a=k*2*P/5;
      d=Math.min(d,Math.hypot(x-.074*Math.cos(a),y-.074*Math.sin(a))-.037)
     }
     let c=tint(dye,0xedddbe,Math.max(0,Math.min(1,.5+d*106)));
     if(j===ny||!i||i===nx)c=tint(c,0x45281d,.18);
     row.push([p,n,u*.558,v*.756,c,4]);
     if(i&&j)for(let vtx of [previous[i-1],row[i-1],row[i],previous[i-1],row[i],previous[i]])
      data.v(...vtx)
    }
    previous=row
   }
   for(let k of [-1,1])box(k*.182,.397,0,.072,.074,.092,dye,4)
  }
  let model=prefab(()=>draw(true),()=>draw(false),15,112);
  fabricCache.set(dye,model);return model
 }
 const sudare=prefab(()=>{
  box(0,.153,0,1.807,.066,.15,0x543522,1);
  for(let i=0;i<11;i++){
   let y=.111-.022*i;
   box(0,y,.02,1.755,.021,.031,[0x9a7143,0x91643b,0xa2784b,0x9c6839][i%4],1)
  }
  rod(-.893,-.142,.027,.893,-.142,.027,.056,0x94704a,1,.055,10);
  for(let k of [-1,1]){
   for(let i=0;i<3;i++){
    let x=k*(.132+.259*i);
    box(x,-.003,.04,.012,.263,.01,0x5b4028,12);
    if(i===2)rod(x-.016,-.142,.027,x+.016,-.142,.027,.06,0x59412d,1,.06,8)
   }
   box(k*.892,-.574,-.061,.068,1.616,.174,0x67371e,12)
  }
  box(0,-1.329,.005,1.957,.087,.268,0x583022,1);
  box(0,-1.278,.029,2.036,.035,.31,0x85512e,1)
 },()=>{
  box(0,0,.018,1.762,.356,.064,0x8d673d,1);
  box(0,-1.329,.005,1.957,.087,.268,0x583022,1)
 },22,96);
 // E1. Shared near and distant meshes for all six counters, UV charts in row-major
 // order from the upper left of market.png. Keep filtering away from adjacent foods.
 let marketStock;
 function makeMarketStock(){
  const white=0xffffff, T=2*P, full=(make)=>prefab(()=>make(true),()=>make(false),16,55)
  function cloth(tile,n,m,point,colour=white,closed=true){
   const data=bucket(0,0,50),rows=[];
   const ox=(tile%4)*.25+.012,oy=(tile>>2)*.25+.012;
   for(let j=0;j<=m;j++){
    let row=[];
    for(let i=0;i<=n;i++){
     const u=i/n,v=j/m,[p,x=u,y=1-v]=point(u,v,i,j)
     row.push([p,null,ox+.226*clamp(x),oy+.226*clamp(y),colour,50]);
    }
    rows.push(row)
   }
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    const lo=closed&&i===0?n-1:Math.max(0,i-1),hi=closed&&i===n?1:Math.min(n,i+1)
    const tangent=sub(rows[j][hi][0],rows[j][lo][0])
    const across=sub(rows[Math.min(m,j+1)][i][0],rows[Math.max(0,j-1)][i][0])
    const dx=Math.sqrt(dot(tangent,tangent)),dy=Math.sqrt(dot(across,across))
    let d=unit(cross(mul(tangent,1/(dx||1)),mul(across,1/(dy||1))))
    if(dot(d,d)<.1)d=[0,j?1:-1,0]
    rows[j][i][1]=d
   }
   for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const a=rows[j][i],b=rows[j][i+1],c=rows[j+1][i+1],d=rows[j+1][i]
    for(const k of [a,b,c,a,c,d])data.v(...k)
   }
  }
  function lathe(tile,profile,count,scale,tint=white,flutes=0){
   cloth(tile,count,profile.length-1,(u,v,i,j)=>{
    const a=u*T,[r,h]=profile[j],w=Math.max(.00001,r)*(1+flutes*cos(a*10))
    return [[w*sin(a),h,w*cos(a)],.5+.49*w*sin(a)/scale,.5+.49*w*cos(a)/scale]
   },tint)
  }
  function bowl(glaze,fine){
   const n=fine?60:20,g=glaze===9?.026:glaze===8?.008:0;
   const profile=fine?[[.0001,.007],[.051,.007],[.052,0],[.062,0],[.065,.008],[.086,.009],[.125,.017],[.151,.026],[.167,.041],[.17,.047],[.168,.05],[.163,.051],[.159,.046],[.151,.04],[.128,.031],[.10,.025],[.052,.022],[.0001,.022]]
     :[[.001,.001],[.061,0],[.134,.02],[.169,.049],[.153,.041],[.105,.026],[.001,.022]];
   lathe(glaze,profile,n,.18,white,g)
   if(fine){
    if(glaze===10)lathe(15,[[.120,.0297],[.117,.029]],n,.18,0xffe8c5)
    lathe(15,[[.1704,.0455],[.171,.0486],[.168,.051],[.165,.0519],[.162,.051]],n,.18,0xffdfb9,g)
    lathe(glaze===8?13:15,[[.152,.0413],[.149,.0404]],n,.18,white,g)
   }
  }
  function morsel(tile,x,y,z,w,h,d,detail,kind='',tint=white){
   const flower=kind==='bloom',berry=kind==='berry',rice=tile===2;
   const n=flower?(detail?50:20):detail?(rice?32:24):12
   cloth(tile,n,detail?(flower||rice?16:12):6,(u,v)=>{
    const a=u*T,f=Math.max(.0002,Math.sin(P*v)),t=.5-.5*cos(P*v)
    let w0=Math.pow(f,berry?.82:.77),h0=t
    if(berry)w0*=1.19-.53*t
    const seam=flower?(.5+.5*cos(a*5))**5:0
    const grain=rice?.028*sin(12*a+2*v)*sin(29*v+sin(a*7)):0
    const r=w0*(1+.022*sin(3*a+v*4)+.012*cos(5*a+v*6)+grain-.148*seam)
    if(flower)h0-=.153*seam*r*t+.12*t**18;
    if(!berry&&!flower)h0+=.017*sin(4*a+.5)*w0*t;
    return [[x+w*r*sin(a)+(berry?.006*t:0),y+h*h0,z+d*r*cos(a)],berry?u:.5+.46*r*sin(a),berry?1-v:.5+.44*r*cos(a)-.07*(1-t)]
   },tint)
  }
  function sweet(kind,fine){
   if(kind===0||kind===1){
    const tile=kind?0:1;
    morsel(tile,0,0,0,.065,.088,.065,fine,'bloom')
    morsel(6,0,.075,0,.017,.017,.017,false)
    if(fine)for(let n=0;n<8;n++){
     const a=n*T/8
     morsel(6,.012*sin(a),.084,.012*cos(a),.004,.01,.004,false,'',0xffefac)
    }
    // Fine radial spatula marks and stamen dots are visible from above.
    if(fine)for(let j=0;j<5;j++){
     const a=j*T/5+P/5
     for(let s of [-1,1]){
      const t=a+s*.11,dx=sin(t),dz=cos(t)
      rod(dx*.014,.084,dz*.014,dx*.035,.079,dz*.035,.0008,0xefb956,13,.00035,7)
     }
    }
   }else if(kind===2){
    // The rice sheet curls over the azuki seam. The tip of the salted leaf
    // narrows toward the ends, with the midrib following its long axis.
    morsel(2,0,0,0,.075,.092,.05,fine)
    cloth(5,fine?16:6,fine?22:8,(u,v)=>{
     const a=(u-.5)*3.8-.45, width=Math.pow(Math.max(.0004,sin(P*v)),.56)
     const b=a*width, r=Math.pow(Math.max(.0002,sin(P*v)),.39)
     const rib=1+.02*cos(P*2*(u-.5))+.021*cos(T*13*v)*Math.abs(2*u-1)**4
     return [[.152*(v-.5),.046+.051*r*cos(b)*rib+.005*(v-.5),.057*r*sin(b)*rib],u,v]
    },0xddffc4,false)
   }else if(kind===3){
    morsel(0,0,0,0,.061,.085,.060,fine)
    morsel(7,0,.074,0,.039,.017,.036,fine)
    morsel(4,0,.080,0,.031,.059,.030,fine,'berry')
    // The lips of the split mochi fold up around the fruit.
    for(let s of [-1,1])cloth(0,fine?20:10,fine?6:3,(u,v)=>{
     const a=(u-.5)*2.56+s*P/2,rr=.031+.016*cos(P*v)
     return [[sin(a)*rr,.066+.027*sin(P*v)*sin(P*u),cos(a)*rr],u,v]
    },white,false)
   }else if(kind===4){
    morsel(3,0,0,0,.064,.083,.06,fine)
    morsel(7,0,.073,0,.033,.019,.025,fine)
    if(fine)for(let i=0;i<6;i++){
     const a=T*i/6;
     morsel(6,.023*sin(a),.087,.014*cos(a),.003,.005,.002,false)
    }
   }else{
    morsel(0,0,0,0,.056,.09,.06,fine)
    // Folded rabbit ears on a snow-white usagi manju.
    for(const s of [-1,1]){
     morsel(1,s*.018,.078,-.018,.011,.015,.034,fine,'',0xf7c4c3)
     morsel(7,s*.019,.054,.051,.004,.008,.004,false)
    }
   }
  }
  function garnish(fine){
   cloth(5,fine?8:4,fine?16:7,(u,v)=>{
    const side=u*2-1,w=Math.max(.0005,sin(P*v))**.64
    return [[side*.053*w,.003+.006*abs(side)+.018*(2*v-1)**4+.006*sin(4*v)*side,.289*(v-.5)],u,v]
   },0xbafa9c,false)
  }
  function boxWrap(tile,w,h,d,bottom,fine,tint=white){
   // Round off the four paper folds without rounding the lid seam or the print.
   const r=Math.min(.012,w*.17,d*.17,h*.35),corners=fine?4:2
   const path=[]
   for(let edge=0;edge<4;edge++){
    const signX=edge<2?1:-1,signZ=edge===0||edge===3?1:-1
    for(let k=0;k<=corners;k++){
     const a=(edge+k/corners)*P*.5
     path.push([signX*(w*.5-r)+r*sin(a),signZ*(d*.5-r)+r*cos(a)])
    }
   }
   path.push(path[0]);
   const bands=[[.985,0],[1,.08],[1,.92],[.985,1]]
   cloth(tile,path.length-1,bands.length-1,(u,v,i,j)=>{
    const [x,z]=path[i],[s,t]=bands[j]
    const span=i%(corners+1)/corners
    // Alternate the grain direction at folds so a repeat never crosses a full panel.
    const face=Math.floor(i/(corners+1))
    const uv=face%2?1-span*.052:.052*span
    return [[x*s,bottom+t*h,z*s],uv,1-t]
   },tint)
   cloth(tile,path.length-1,1,(u,v,i)=>{
    const [x,z]=path[i],s=v?.0001:.985
    return [[s*x,bottom+h,s*z],.5+x*s/w,.5+z*s/d]
   },tint)
  }
  function gift(idx,fine,tied=true){
   const tile=12+idx%3,h=[.154,.197,.139,.163,.176,.136][idx],w=idx%2?.271:.307,d=idx%2?.268:.243
   const lid=h+.054,offset=idx%2?.024:-.023
   boxWrap(tile,w,h,d,0,fine)
   boxWrap(10,w+.003,.006,d+.003,h-.005,fine)
   boxWrap(tile,w+.011,.054,d+.011,h,fine)
   const ribbon=idx<3?15:8,colour=idx<3?0xfff9f5:0xfff8f2
   // Narrow silk bands continue over the lip of the lid and onto the package.
   for(const dir of [-1,1]){
    const a=dir<0?d:w
    for(const s of [-1,1]){
     const curve=[[a*.5+.0015,.001],[a*.5+.002,h-.009],[a*.5+.007,h+.005],[a*.5+.007,lid-.003],[a*.5+.004,lid+.002],[0,lid+(dir<0?.002:.004)]]
     cloth(ribbon,2,curve.length-1,(u,v,i,j)=>{
      const [p,y]=curve[j],e=(u-.5)*.022
      return [dir<0?[e+offset,y,p*s]:[p*s,y,e],u,v]
     },colour,false)
    }
   }
   if(fine&&tied){
    // Two real folded loops and two loose tails, lifted off the lid.
    for(let s of [-1,1]){
     cloth(ribbon,3,24,(u,v)=>{
      const a=T*v,f=(u-.5)*.014,k=sin(a),p=1-cos(a)
      return [[offset+s*.044*p,lid+.024+.011*p+.018*k+f*cos(a),s*(.016*p+.011*k)+f],u,v]
     },colour,false)
     cloth(ribbon,3,9,(u,v)=>{
      const end=.012*sin(u*P)*v**9
      return [[offset+s*(.061*v+(.5-u)*.019),lid+.007+.015*(1-v)**2+.005*sin(v*P),s*(.094*v+end+(u-.5)*.009)],u,v]
     },colour,false)
    }
    morsel(15,offset,lid+.032,0,.015,.019,.013,false)
   }
  }
  function dango(type,fine){
   const colors=[[3,0,1],[3,0,1],[0,1,0],[3,0,1],[3,0,3],[7,6,0]][type]
   const angle=(type%3-1)*.068
   rod(0,0,0,angle*.432,.432,.016,.0055,0xeabc75,1,.0045,fine?12:8)
   for(let i=0;i<3;i++){
    const y=.128+i*.103, r=.056+.002*cos(8*i+4*type)
    morsel(colors[i],angle*(y+.052),y,.036*y,r,.108,r*.97,fine,'',type===1?0xffefdf:white)
   }
  }
  function plinth(length,width,h,fine){
   boxWrap(11,length,h,width,0,fine,0xe0b581)
   if(fine){
    boxWrap(10,length+.002,.006,width+.002,h*.35,fine)
    boxWrap(11,length+.008,.023,width+.01,h-.022,fine,0xffe7c3)
   }
  }
  function skewerTray(fine){
   plinth(.336,.191,.104,fine)
   if(fine)for(let side of [-1,1]){
    rod(-.154,.105,.086*side,.154,.105,.086*side,.005,0xc88642,1,.005,10)
   }
  }
  return {
   plates:[8,9,10].map(g=>full(f=>bowl(g,f))),
   treats:Array.from({length:6},(_,i)=>full(f=>sweet(i,f))),
   packages:Array.from({length:6},(_,i)=>full(f=>gift(i,f))),
   basePackages:Array.from({length:6},(_,i)=>full(f=>gift(i,f,false))),
   dango:Array.from({length:6},(_,i)=>full(f=>dango(i,f))),
   trays:[.045,.099,.137].map(h=>full(f=>plinth(.352,.356,h,f))),
   skewerTray:full(skewerTray),leaf:full(garnish)
  }
 }
 function local(X,Y,Z,q=0){
  const pt=(x,y,z)=>{let [i,j]=spin(x,z,q);return [X+i,Y+y,Z+j]};
  const b=(x,y,z,w,h,d,c,m=1,a=0,l=0,j=0)=>box(...pt(x,y,z),w,h,d,c,m,q+a,l,j);
  const e=(x,y,z,w,h,d,c,m=0,a=0,l=0,j=0)=>ell(...pt(x,y,z),w,h,d,c,m,q+a,l,j);
  const R=(x,y,z,u,v,s,r,c,m=0,f=r,n=8)=>rod(...pt(x,y,z),...pt(u,v,s),r,c,m,f,n);
  const K=(x,y,z,w,d,h=3.3)=>{let [a,t,r]=pt(x,y,z),[i,j]=spin(w,d,q);block(a,r,Math.abs(i),Math.abs(j),t,t+h)};
  const F=(x,y,z,w,d)=>{let [a,t,r]=pt(x,y,z),[i,j]=spin(w,d,q);floor(a,r,Math.abs(i),Math.abs(j),t)};
  const L=(x,y,z,s=1)=>{
   if(X===0&&Z===-4&&z>5){
    // Paper stretched around thin bamboo hoops. Each rib changes the silhouette.
    let profile=u=>s*(.185+.085*Math.pow(Math.max(0,1-u*u),.65));
    const count=18;
    for(let i=0;i<count;i++){
     const a=i*2/count-1,b=(i+1)*2/count-1,base=y+.286*s*a,top=y+.286*s*b;
     R(x,base,z,x,top,z,profile(a),0xfbb370,5,profile(b),30);
     R(x,base,z,x,base+.0038*s,z,profile(a)+.0012*s,0x863a1d,1,profile(a)+.0013*s,30);
    }
    for(let k of [-1,1]){
     const end=y+k*.289*s;
     R(x,end-.027*s,z,x,end+.027*s,z,.187*s,ink,1,.187*s,28);
     R(x,end-.003*s,z,x,end+.003*s,z,.189*s,0xc79b54,13,.189*s,28);
    }
    glow(...pt(x,y,z),1.2*s,0xff924f);return
   }
   R(x,y-.37*s,z,x,y+.37*s,z,.19*s,dk,1);e(x,y,z,.52*s,.64*s,.52*s,0xff9144,5);for(let i=-1;i<2;i++)R(x,y+i*s*.17,z,x,y+(i+.08)*s*.17,z,(i?.226:.266)*s,red);glow(...pt(x,y,z),1.5*s,0xff7939)};
  function face(w,h,c,open=0,windows=false){
   const panel=(a,t)=>{
    let x=(a+t)/2,u=t-a;
    if(windows){
      b(x,(h+2.341)*.5,0,u,h-2.34,.14,rice,4);
      for(let s of [-1,1])b(x+s*.362*u,1.629,0,u*.276,1.43,.146,rice,4)
    }else b(x,h*.48,0,u,h*.96,.14,rice,4);
    b(x,.48,0,u,.96,.19,ced);
    for(let y of [.13,.91,2.34])b(x,y,0,u,.08,.235,dk);
    let n=Math.ceil(u/.43);for(let i=0;i<n;i++)b(a+i*u/n,1.62,0,.034,1.4,.174,ced);
    for(let j=1;j<4;j++)b(x,.94+j*.35,0,u,.031,.169,ced);
    for(let i=1;i<u/2.2;i++)b(a+i*2.2,h/2,0,.15,h,.25,c);
    K(x,0,0,u,.2,h);
   }
   if(open){panel(-w/2,-open/2);panel(open/2,w/2);
     door(...pt(0,0,.19),open,2.35,q);
     for(let i of [-1,1])b(i*(open/2+.07),1.2,0,.14,2.42,.32,c);
     b(0,(2.36+h)/2,0,open,h-2.36,.17,0x382522);
     for(let j=-2;j<=2;j++)b(j*open/5,(2.36+h)/2,0,.029,h-2.36,.213,0x97704a,13,0,0,P*.21);
     if(open>3){
      for(let j=-2;j<=2;j++){
       b(j*open/5,(2.36+h)/2,0,.031,h-2.36,.202,0x805334,1,0,0,-P*.21);
       b(j*open/5,(2.36+h)/2,.107,.084,.084,.022,0x9c7040,13,0,0,P/4)
      }
      for(let y of [2.517,h-.268])b(0,y,0,open,.051,.217,0x653b28,1)
     }
   }else panel(-w/2,w/2)
   b(0,h-.07,0,w+.28,.22,.32,c)
  }
  function roof(w,d,h,r,c,grand=false){
   const model=canopy(w,d,r,grand,!grand&&w<9);
   model(...pt(0,h,0),1,q);model(...pt(0,h,0),1,q+P)
  }
  const localSpace=(x,z,a=0)=>local(...pt(x,0,z),q+a)
  function post(x,z,h,c,r=.138){
    R(x,0,z,x,h,z,r,c,12,r,16);K(x,0,z,r*1.65,r*1.65,h);
    R(x,0,z,x,.19,z,r*1.44,dk,1);
    R(x,.19,z,x,.23,z,r*1.3,0x90643b,13,r*1.29,14);
    b(x,h-.32,z,r*2.65,.22,r*2.65,dk);
    b(x,h-.17,z,r*4.6,.15,r*4.6,c);
    b(x,h-.06,z,r*5.8,.07,r*5.7,0x905131)
  }
  function base(w,d){
    b(0,-.33,0,w,.38,d,grey,2);
    b(0,-.1,0,w+.04,.2,d+.04,ced);
    F(0,0,0,w+.04,d+.04);
    let n=Math.ceil(d/.43);for(let i=1;i<n;i++)b(0,.005,d*(i/n-.5),w,.011,.013,dk)
  }
  function stairs(z,w=3,h=.54,n=3){
    for(let i=1;i<=n;i++){
      let a=-h*i/(n+1),d=z+i*.375-.1875;
      b(0,a-.128,d,w+.11*i,.256,.38,oak);
      b(0,a-.118,d+.19,w+.12*i,.04,.033,dk);
      F(0,a,d,w+.11*i,.39);
      if(w>5){
       b(0,a-.025,d+.193,w+.114*i,.036,.034,0x724022,1);
       for(let j of [-1,1]){
        b(j*(w*.5+i*.055-.033),a-.112,d,.071,.211,.4,0x693820,1);
        R(j*(w*.5+i*.055-.033),a-.103,d+.187,j*(w*.5+i*.055-.033),a-.103,d+.212,.013,0x554537,13,.012,8)
       }
      }
    }
  }
  function mats(w,d){
    let n=Math.max(2,Math.floor(w/1.03)),m=Math.max(2,Math.floor(d/1.84));
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      let x=((i+.5)/n-.5)*w,z=((j+.5)/m-.5)*d;
      b(x,.027,z,w/n,.034,d/m,green,1);
      b(x,.048,z,w/n-.045,.022,d/m-.016,(j+i)%2?0xceb887:0xd8c495,6);
    }
  }
  function cup(x,y,z,c=rice,scale=1){
    R(x,y,z,x,y+.15*scale,z,.088*scale,c,0,.123*scale);
    R(x,y+.15*scale,z,x,y+.152*scale,z,.096*scale,green);
  }
  function cabinet(x,z,w,t=0){
    b(x,1.05,z,w,2.1,.19,dk);K(x,0,z+.18,w,.59,2.1);
    for(let s of [-1,1])b(x+s*w*.5,1.1,z+.16,.1,2.2,.62,ced)
    for(let j=0;j<4;j++){
      let y=.09+j*.51;
      b(x,y,z+.18,w,.074,.54,oak);
      let n=Math.floor(w/(t===1?.16:.48));
      for(let i=0;i<n;i++){
        let a=x+w*((i+.5)/n-.5),c=[peach,ink,rice,green,gold,red][(i+j*2)%6],u=z+.25;
        if(t===0){
          R(a,y+.04,u,a,y+.27,u,.15,c,0,.12);
          R(a,y+.27,u,a,y+.4,u,.077,c)
        }else if(t===1){
          b(a,y+.215,u,.137,.33+.07*Math.sin(i+j),.34,c,4);
          b(a,y+.194,u+.17,.05,.14,.014,oak)
        }else if(t===2){
          b(a,y+.24,u,.42,.4,.32,c,1);b(a,y+.24,u,.08,.406,.338,oak)
        }else if(t===3){
          R(a-.19,y+.21,u,a+.19,y+.21,u,.153,c,4);
          b(a,y+.21,u,.1,.316,.315,rice,4)
        }else{
          b(a,y+.19,u,.33,.245,.17,ink,0);
          R(a,y+.18,u+.08,a,y+.18,u+.215,.094,dk,0);
          R(a,y+.18,u+.215,a,y+.18,u+.23,.065,0x7baccc,13)
        }
      }
    }
    b(x,2.105,z+.18,w+.14,.08,.62,ced)
  }
  function table(x,z,w,d=.9,h=.42,tea=0,c=ced){
    b(x,h-.067,z,w,.134,d,c);K(x,0,z,w,d,h);
    for(let s of [-1,1])for(let t of [-1,1])b(x+s*(w/2-.115),h/2-.03,z+t*(d/2-.11),.125,h-.06,.125,dk)
    if(tea===1){
      for(let s of [-1,1]){
        b(x,.13,z+s*(d/2+.39),.81,.14,.66,ink,4);
        cup(x,h,z+s*d*.28)
      }
      b(x,h+.028,z,.63,.056,.36,dk);
      e(x,h+.173,z,.31,.22,.32,green);
      R(x,h+.18,z,x+.22,h+.24,z,.05,green);
      e(x,h+.3,z,.09,.048,.09,gold,13)
    }
    if(tea===2){
      b(x,h+.021,z,w*.7,.042,d*.7,rice,4);
      b(x+w*.29,h+.066,z,.079,.091,d*.79,ink);
      R(x-.44,h+.04,z+.08,x-.08,h+.04,z-.24,.023,dk);
      cup(x+w*.39,h,z)
    }
    return h
  }
  function sprig(x,z,h=0){
    R(x,h,z,x,h+.61,z,.2,ink,0,.14);
    for(let i=-2;i<=2;i++){
      let a=x+.24*i,y=h+1.39-.11*Math.abs(i),k=z+.21*Math.cos(i*4);
      R(x,h+.43,z,a,y,k,.018,ced,1);
      e(a,y,k,.24,.19,.21,i%2?0xffb4b7:rice,8);
      e((a+x)*.5,h+.86,(z+k)*.5,.13,.37,.16,green,7,0,.4,i*.56)
    }
  }
  function shimenawa(w,h,z){
    const heroRope=X===0&&(Z===72||(Z===-4&&z>5));
    let heavy=w>5.8,r=heavy?.084:.046,n=heroRope?(heavy?155:104):(heavy?88:40);
    const strand=(u,phase)=>{
     let a=u*P*(heavy?27:17)+phase;
     return [w*(u-.5),h+.33*(2*u-1)**2+.48*r*Math.cos(a),z+.48*r*Math.sin(a)]
    };
    for(let i=0;i<n;i++)for(let k=0;k<3;k++){
     let p=k*2*P/3;
     R(...strand(i/n,p),...strand((i+1)/n,p),r*.64,[0xab763a,0xcd9851,0xe6bc75][k],heroRope?29:1,r*.64,heroRope?11:5)
    }
    for(let i=-2;i<=2;i++){
     let x=w*i*.171,y=h+.33*(i*.342)**2;
     for(let j=0;j<4;j++){
      let u=x+(j%2)*.066,bottom=y-.15-j*.128;
      b(u,bottom,z+.026,.11,.204,.013,0xf8f1d9,4,0,0,j%2?.65:-.65)
     }
     R(x,y-r*.78,z,x,y+.065,z,.048,0xd8ae67,1);
     if(heavy)for(let s of [-1,1])for(let t=0;t<6;t++){
      let a=x+.19*s;R(a,y-.05,z,a+(t-2.5)*.03,y-.38-Math.cos(t)*.034,z+.025*Math.sin(t),.013,0xcd934a,heroRope?29:1,.006,heroRope?7:4)
     }
    }
  }
  function altar(x,z,w){
    table(x,z,w,.935,.87,0,red);
    b(x,1,z,w*.74,.2,.7,dk);
    b(x,1.15,z,w*.62,.117,.67,oak);
    for(let s of [-1,1]){
      let a=x+s*w*.41;
      b(a,1.05,z,.24,.34,.24,dk);L(a,1.49,z,.8);
      R(x+s*.76,1.2,z,x+s*.76,2.43,z,.055,ced);
      e(x+s*.76,2.46,z,.2,.24,.2,gold,13)
    }
    b(x,2.36,z,1.74,.14,.126,red);
    b(x,2.47,z,2.16,.121,.42,dk);
    R(x,1.785,z,x,1.785,z+.088,.456,gold,13,.456,24);
    R(x,1.785,z+.088,x,1.785,z+.097,.373,0xcde4e2,13,.373,24);
    cup(x,1.214,z+.18,rice,1.4)
  }
  function drum(x,z,r=.5){
    for(let s of [-1,1])b(x+s*.31,.54,z,.11,1.16,.15,dk,1,0,0,s*.26);
    R(x,1.23,z-.35,x,1.23,z+.35,r,red,1,r,18);
    for(let s of [-1,1]){
      R(x,1.23,z+.35*s,x,1.23,z+.38*s,r+.029,dk,0,r+.029,18);
      R(x,1.23,z+.38*s,x,1.23,z+.39*s,r-.04,rice,4,r-.04,18);
      for(let j=0;j<10;j++)e(x+r*.91*Math.sin(j*P/5),1.23+r*.91*Math.cos(j*P/5),z+.39*s,.052,.052,.052,gold,13)
    }
    K(x,0,z,1,.72,1.7)
  }
  function plaques(x,z,lanes=3,cols=8){
    for(let i of [-1,1])b(x+i*cols*.21,1.18,z,.116,2.36,.15,ced);
    K(x,0,z,cols*.42,.21,2.34);
    for(let i=0;i<lanes;i++){
      let y=2.15-i*.48;b(x,y,z,cols*.45,.07,.09,dk)
      for(let j=0;j<cols;j++){
        let a=x+.408*(j-(cols-1)/2),c=[oak,rice,gold][(i+j)%3];
        b(a,y-.214,z+.064,.34,.24,.038,c);
        b(a,y-.105,z+.064,.201,.201,.035,c,1,0,0,P/4);
        b(a,y-.21,z+.092,.062,.144,.025,red,4,0,0,.243);
        R(a,y,z+.08,a,y-.105,z+.08,.012,dk)
      }
    }
  }
  function shade(x,z,h,c,s=1){
    R(x,0,z,x,h,z,.039,dk);
    R(x,h-.35*s,z,x,h-.29*s,z,.94*s,dk,1,.9*s,16);
    R(x,h-.29*s,z,x,h,z,.96*s,c,4,.069,16);
    for(let i=0;i<12;i++){
      let a=i*P/6;
      R(x,h+.012,z,x+.964*s*Math.cos(a),h-.29*s,z+.964*s*Math.sin(a),.012,rice,1)
    }
    K(x,0,z,.145,.145,h)
  }
  function robe(x,z,c){
    R(x-.77,2.14,z,x+.77,2.14,z,.034,oak,1);
    for(let i of [-1,1]){R(x+i*.754,0,z,x+i*.754,2.18,z,.032,dk,1);b(x+i*.754,.08,z,.122,.105,.57,ced)}
    b(x,1.227,z,.76,1.83,.22,c,4);
    for(let s of [-1,1]){
      b(x+s*.55,1.64,z,.38,1.01,.24,c,4);
      b(x+s*.112,1.921,z+.122,.095,.55,.032,rice,4,0,0,-s*.56);
      b(x+s*.55,1.23,z,.38,.054,.25,rice,4);
      e(x+s*.198,.592,z+.109,.169,.133,.056,peach,4)
    }
    b(x,1.443,z,.81,.25,.266,gold,4);
    K(x,0,z,1.44,.31,2.1)
  }
  function furnish(id,w,d){
    const x=w/4,z=.87-d/2,l=-w/2+.67,r=-l;
    if(id==='A3'){
      for(let s of [-1,1]){
        drum(s*4.63,z+1,.608);
        for(let j=-1;j<=1;j++){
          b(3.24*s,.104,j*.99,.94,.075,.71,0x9e2327,4);
          b(3.24*s,.145,j*.99,.8,.13,.579,red,4)
        }
        post(2.231*s,z+1,3.84,red,.157);
        sprig(4.55*s,3.23);let a=3.18*s;b(a,.46,2.47,1.58,.81,.88,ced);K(a,0,2.47,1.58,.88,.91);b(a,.86,2.47,1.65,.09,.91,dk);for(let i=-4;i<=4;i++)b(a+i*.17,.93,2.47,.074,.061,.89,oak);R(a,.51,2.904,a,.51,2.929,.19,gold,13,.19,14)
      }
      shimenawa(4.33,3.11,z+1)
    }
    if(id==='A4'){for(let s of [-1,1]){
      local(...pt(s*(w/2-.8),0,2.28),q-s*P/2).altar(0,0,2.76)
      L(s*3.1,2.6,-2.3);
    }shimenawa(w-1,2.799,z)}
    if(id==='A5'||id==='G1'){
      altar(0,z+.3,w*.53);
      for(let s of [-1,1]){sprig(s*r,z+.36);L(s*r,2.39,1.38,.88)}
      shimenawa(w-1,2.81,z+1.56);
      for(let i=-1;i<=1;i++)b(i*1.1,.13,.58,.8,.13,.641,0x963c41,4)
    }
    if(id==='A6'){
      drum(-2.6,z);drum(-1.05,z,.39);robe(1.83,z,red);robe(3.46,z,ink);
      b(0,.123,.04,4.44,.15,3.04,red,4);F(0,.2,.04,4.44,3.04);
      for(let j=-4;j<=4;j++)b(j*.46,.205,.12,.04,.009,2.74,gold,4);
      shimenawa(w-.46,2.79,2.03)
    }
    if(id==='A7'){
      cabinet(-2.69,z-.46,3.19);
      cabinet(2.69,z-.46,3.19,1);
      for(let i=-1;i<=1;i++){
        let a=i*2.4;
        table(a,.17,1.1,1.1,.825,0,dk);
        b(a,.88,.17,.983,.097,.98,red);
        if(i===0){
          for(let j=0;j<5;j++)R(a,1+j*.15,.17,a,1.143+j*.15,.17,.46-j*.06,gold,13,.37-j*.066);
          e(a,1.765,.17,.29,.3,.29,red,13)
        }else{
          e(a,1.19,.17,.5,.51,.49,ink);
          R(a,1.32,.17,a,1.6,.17,.125,gold,13,.172)
        }
      }
    }
    if(id==='A8'){plaques(-2.86,.44,3,7);plaques(2.86,.44,3,7);table(2.53,2.42,2.55,1,.69,2)}
    if(id==='A9'){
      altar(-2.91,z,2.99);
      for(let j=-1;j<=1;j++)for(let s of [-1,1])b(2.43*s,.129,j,.91,.156,.69,red,4);
      drum(3.12,z,.42)
    }
    if(id==='A10'||id==='E4'){
      cabinet(-2.54,z-.41,3.13,0);cabinet(2.54,z-.41,3.13,2);
      for(let s of [-1,1]){
        let a=s*x;table(a,.69,2.89,.95,.919);
        if(id==='A10')plaques(a,-1.24,2,5);
        for(let j=0;j<6;j++){
          let u=a+j*.39-.975,v=[red,gold,green,peach,ink,rice][j];
          if(id==='A10'){
            b(u,1.055,.69,.22,.25,.087,v,4);b(u,1.065,.746,.058,.13,.02,gold,13);
            e(u,1.212,.69,.131,.093,.054,red,4)
          }else{
            e(u,1.1,.69,.36,.38,.34,v);e(u,1.151,.82,.224,.17,.13,rice);
            for(let k of [-1,1])e(u+k*.059,1.16,.873,.033,.035,.022,dk)
          }
        }
      }
    }
    if(id==='A11'||id==='A12'){
      // 全高格柵隔開書房／接待室與起居空間，兩側均可由中央出入
      localSpace(0,-.41).face(w-.24,2.99,ced,2.13);
      table(-x,1.56,2.14,1.14,.449,1);
      sprig(l,z);
      cabinet(-x,z-.45,2.19,id==='A11'?1:0);
      if(id==='A11'){
        table(x,-1.72,2.73,1.22,.733,2);
        cabinet(x,z-.49,3.79,1)
      }else{
        table(x,1.67,2.49,1.29,.428,1);
        for(let i=0;i<2;i++){
          let a=x-.66+i*1.38;
          b(a,.139,z+.25,1.249,.17,2.09,rice,4);
          b(a,.23,z-.5,1.1,.14,.32,peach,4);
          b(a,.248,z+.51,1.264,.132,1.22,ink,4)
        }
      }
    }
    if(id==='B1'){table(0,.38,3.59,1.06,.786,2);cabinet(-1.74,z-.42,3.04,1);cabinet(1.74,z-.42,3.04,2);sprig(l,1.29)}
    if(id==='B2'){
      for(let s of [-1,1]){
        cabinet(s*1.64,z-.415,2.97,2);
        for(let j=0;j<3;j++){
          let a=s*2.54,u=j*1.14-.84;
          R(a,.02,u,a,1.27,u,.417,oak,1,.482,12);
          for(let t of [.169,.928,1.253])R(a,t,u,a,t+.06,u,.433+t*.057,dk);
          K(a,0,u,.82,.82,1.28)
        }
      }
    }
    if(id==='B3'){for(let i=-1;i<=1;i++)robe(i*1.77,z,[red,rice,ink][i+1]);
      b(-1.7,1.14,.04,2.86,2.28,.083,rice,4);K(-1.7,0,.04,2.86,.16,2.28);
      for(let i=0;i<5;i++)b(-3.12+i*.71,1.149,.04,.09,2.31,.11,dk);
      table(2.29,1.09,2.09,.65,.43)
    }
    if(id==='B4'||id==='F4'){
       table(-1.82,.44,1.97,1.04,.46,1);
       cabinet(-1.69,z-.48,2.84,1);
       for(let j=0;j<2;j++){
         let a=1.24+j*1.229;
         b(a,.132,z+.69,1.117,.123,2.29,rice,4);
         b(a,.23,z+.96,1.174,.134,1.768,green,4);
         b(a,.21,z-.198,.899,.162,.479,rice,4)
       }sprig(r,1.87)
    }
    if(id==='F4'){table(2.34,1.42,1.62,.78,.72,2);sprig(2.91,1.46,.72);for(let i=-1;i<=1;i++){let a=2.01+i*.84;b(a,1.71,-2.859,.736,1.231,.061,dk);b(a,1.71,-2.819,.671,1.15,.018,rice,4);R(a,1.241,-2.797,a+.11,1.943,-2.797,.012,green);for(let j=0;j<5;j++)e(a+.11+.083*Math.sin(j*P*.4),1.943+.083*Math.cos(j*P*.4),-2.779,.127,.153,.03,[peach,red,gold][i+1],4)}}
    if(id==='B5'||id==='E3'){
      table(0,z,5.67,1.18,.879);for(let i=-1;i<=1;i++){
        let a=1.59*i;
        e(a,1.092,z,.949,.53,.909,ink);
        R(a,1.23,z,a,1.314,z,.5,oak,1);
        b(a,1.354,z,.499,.078,.123,ced)
      }
      L(-1.92,2.49,z);
      if(id==='B5'){
        table(.37,.35,3.879,1.14,.821);
        for(let j=0;j<5;j++){let a=-.93+j*.41;cup(a,.82,.41,rice,1.28);e(a,1.031,.41,.209,.089,.209,j%2?peach:green)}
        localSpace(l,0,P/2).cabinet(0,0,2.56)
      }
    }
    if(id==='E2'||id==='E3'){
      if(id==='E2'){cabinet(0,z-.417,5.82);sprig(l,z);table(0,-2.47,4.56,.71,.91,0,dk);for(let j=-3;j<=3;j++)cup(j*.43,.91,-2.41,j%2?rice:green,1.14);sprig(1.92,-2.49,.91)}
      for(let s of [-1,1])for(let j=0;j<=1;j++){
        let a=s*x,u=-.67+j*2.45;
        table(a,u,2.37,1.04,.47,1);
        if(id==='E3')for(let k of [-1,1]){
          R(a+.66*k,.47,u,a+.66*k,.546,u,.27,rice,0,.34);
          for(let m=-1;m<=1;m++)e(a+.66*k+m*.17,.608,u,.15,.119,.25,m?peach:0xf4ce6c)
        }
      }
    }
    if(id==='E5'){robe(-3.58,z,red);robe(-1.87,z,peach);robe(-.15,z,green);cabinet(2.72,z-.49,2.66,4);shade(-2.74,.17,2.05,red);shade(-3.257,2.09,1.73,ink);table(2.77,.42,2.67,1.17,.91,2)}
  }
  function guardian(){
    // 石狐與注連繩。屋脊、燈籠、斗栱及殿內物件共用所在建築的局部座標。
    let c=0xc5bfb6;
    b(0,.144,0,1.07,.313,1.342,grey,2);b(0,.444,0,.913,.375,1.05,grey,2);
    b(0,.66,0,1.011,.12,1.186,grey,2);
    K(0,-.07,0,1.06,1.162,1.81);
    e(0,1.151,-.084,.67,.97,.824,c,2,0,.25);
    for(let j of [-1,1]){
      e(j*.216,.943,-.193,.38,.455,.56,c,2);
      R(j*.151,.755,.243,j*.141,1.27,.193,.092,c,2,.133);
      e(j*.155,.76,.316,.229,.136,.37,c,2);
      R(j*.165,1.933,.147,j*.249,2.355,.103,.141,c,2,.007);
      R(j*.165,1.972,.182,j*.239,2.271,.158,.115,peach,2,.004);
    }
    e(0,1.53,.106,.516,.693,.561,c,2,0,.238);
    e(0,1.428,.157,.629,.224,.646,red,4);
    b(0,1.298,.406,.341,.339,.039,red,4,0,.18,P/4);
    e(0,1.26,.436,.113,.136,.072,gold,13);
    e(0,1.859,.18,.648,.571,.634,c,2);
    R(0,1.814,.348,0,1.788,.689,.193,c,2,.083);
    e(0,1.794,.684,.14,.109,.107,dk);
    for(let s of [-1,1])e(s*.17,1.901,.434,.129,.044,.049,dk,0,0,0,.304*s);
    e(.168,1.108,-.621,.384,.999,.393,c,2,0,-.486);
    e(.187,1.627,-.688,.326,.671,.286,c,2,0,.57)
  }
  function bell(){
    R(0,3.655,0,0,2.793,0,.042,gold,13);
    e(0,2.742,0,.537,.49,.518,gold,13);
    R(0,2.714,0,0,2.656,0,.288,dk);
    for(let j=0;j<12;j++)R(0,2.57-j*.113,0,0,2.445-j*.113,0,.057,j%2?rice:red,4);
    R(0,1.26,0,0,1.063,0,.059,gold,13,.161);
    act(...pt(0,1.6,.278),'搖鈴祈願',()=>toast('願此刻的寧靜伴你同行。'))
  }
  function building(id,w,d,ports='',rank=0){
    let shop=id[0]==='E',a=w/2,u=d/2,h=rank===2?3.84:rank?3.29:3.07,c=rank?red:ced,t=rank===2;
    base(w+1.45,d+1.45);if(!['A4','A5','A7','A9','A11','A12'].includes(id))stairs(u+.725,t?5.73:3.41);
    if(!['B2','B5','E4','E5','A3','A6'].includes(id))mats(w-.48,d-.39);
    b(0,h+.038,0,w+.84,.198,d+.84,ced);
    for(let j=1;j<w;j+=1.48)b(j-a,h-.121,0,.143,.24,d+2.14,dk)
    for(let i of [-1,1]){
      for(let j of [-1,1])post(i*a,j*u,h,c,rank?.198:.138);
      let o=localSpace(i*a,0,i*P/2);
      o.face(d,h,c,ports.includes(i>0?'E':'W')?2.18:0,true);
      let m=localSpace(0,i*u,i>0?0:P);
      m.face(w,h,c,i>0?(t?3.74:2.26):ports.includes('N')?2.21:0,i<0||shop);
      m.b(0,h-.272,.274,w+.623,.096,.522,0x522b1e,1);
      m.b(0,h-.257,.539,w+.654,.026,.036,rank?0xa46a39:0x7b4c31,rank?13:1);
      m.b(0,h-.187,.491,w+.65,.092,.167,rank?0x76331e:0x6b3d2c,1);
      if(rank){
        m.b(0,h+.048,.39,w+1.586,.16,.77,dk);
        let n=Math.ceil(w/.456);
        for(let j=0;j<=n;j++){
         let x=w*(j/n-.5);
         m.b(x,h-.008,.776,.117,.138,.802,j%3?0x73371f:0x683423,1,0,.165);
         m.b(x,h-.074,1.171,.113,.103,.022,0x946b49,1,0,.165)
        }
      }
      let p=t?2.72:1.68;
      post(i*p,u+.414,h,c,t?.262:.142);
      L(i*(p+.566),h-.719,u+.71,t?1.61:1.09);
      L(i*(a-.82),h-.667,.16,.879);
      R(i*(a-.82),h-.4,.16,i*(a-.82),h,.16,.022,dk);
      R(i*(p+.566),h-.481,u+.71,i*(p+.566),h,u+.71,.022,dk);
      if(t)post(i*5.23,u+.476,h,c,.239);
    }
    if(shop||id==='A10'){
      let l=id==='E2'?green:id==='E3'?red:id==='E5'?ink:0xb13230;
      b(0,2.642,u+.684,3.098,.079,.088,dk);
      const drape=fabric(l);
      for(let i=-2;i<=2;i++)
       drape(...pt(i*.586,2.251,u+.679),1,q+.029*Math.sin(i*3.81));
      if(shop)for(let s of [-1,1])sudare(...pt(3.249*s,2.294,u+.214),1,q)
    }
    if(rank){
      shimenawa(t?5.24:3.05,h-.719,u+.5);
      // 額框以漆木、銅包角與薄繫邊組合，中央浮雕分瓣成形。
      let y=h-.426,width=t?1.16:.87;
      b(0,y,u+.62,width,.764,.131,0x422923,1);
      b(0,y,u+.697,width-.069,.674,.041,0x222726,1);
      for(let k of [-1,1]){
       b(k*(width/2-.049),y,u+.715,.026,.688,.027,0x927042,13);
       b(0,y+k*.328,u+.711,width-.089,.026,.031,0x9e7a4f,13);
       b(0,y+k*.378,u+.627,width+.088,.052,.175,0x593428);
       for(let j of [-1,1]){
        b(k*(width/2-.061),y+j*.317,u+.731,.089,.082,.021,0x685031,13);
        R(k*(width/2-.061),y+j*.317,u+.74,k*(width/2-.061),y+j*.317,u+.76,.015,0xbd985b,13,.009,7)
       }
      }
      R(0,y,u+.711,0,y,u+.73,.245,0x6c4b28,13,.235,24);
      R(0,y,u+.73,0,y,u+.74,.217,0x222a28,13,.217,24);
      for(let i=0;i<12;i++){
       let a=i*P/6;
       e(.118*Math.cos(a),y+.118*Math.sin(a),u+.751,.17,.062,.043,i%2?0xa7783f:0xc09454,13,0,0,a)
      }
      R(0,y,u+.744,0,y,u+.775,.067,0xb68749,13,.048,14)
    }
    if(t){
      roof(w+4.05,d+3.99,h+.184,2.94,c,true);
      // 上層以細連子窗取代整面亮白的填板，深挑簷的桁木落在窗間柱上。
      b(0,h+2.02,0,w*.695,1.06,d*.612,0x632b1d);
      b(0,h+2.526,0,w*.752,.157,d*.741,0x4c281e);
      for(let side of [-1,1]){
       let wing=localSpace(0,d*.306*side,side>0?0:P);
       for(let y of [1.76,1.928,2.435]){
        wing.b(0,h+y,.099,9.203,.105,.207,y===1.928?0x71311f:0x442719)
       }
       for(let i=-4;i<=4;i++){
        let x=i*.951;
        wing.b(x,h+2.186,.026,.862,.451,.066,0xaa9471,4);
        for(let j=-3;j<=3;j++)wing.b(x+j*.109,h+2.19,.099,.036,.448,.085,0x442a1e,12);
        for(let y of [2.043,2.334])wing.b(x,h+y,.115,.823,.028,.066,0x603523)
       }
       for(let i=-5;i<5;i++){
        let x=(i+.5)*.951;
        wing.b(x,h+2.052,.129,.147,.892,.211,0x8a3822,12);
        wing.b(x,h+2.267,.542,.151,.158,1.18,0x532a1a,1,0,.147);
        wing.b(x,h+2.38,.601,.261,.093,1.309,0x723a24,1,0,.153);
        wing.b(x,h+2.145,.281,.326,.137,.37,0x7b3521);
        wing.b(x,h+2.123,.398,.215,.073,.157,0x49261d)
       }
       let flank=localSpace(w*.3475*side,0,side*P/2);
       flank.b(0,h+2.155,.036,5.929,.504,.075,0x402923,1);
       for(let i=-15;i<=15;i++)flank.b(i*.188,h+2.18,.109,.058,.58,.126,0x80402a,12);
       for(let y of [1.841,2.425])flank.b(0,h+y,.12,6.21,.143,.237,0x693428)
      }
      roof(w*.934,d*.978,h+2.58,3.37,c,true)
    }else roof(w+2.8,d+2.7,h+.116,rank?2.41:1.78,c,rank===1);
    furnish(id,w,d)
  }
  function passage(len){
    base(2.74,len-1.429);
    let n=Math.ceil(len/3.42);
    for(let s of [-1,1]){
      b(s*1.35,2.61,0,.159,.174,len+.24,red);
      b(s*.867,2.91,0,1.937,.186,len+.23,tile,3,0,0,-s*.334);
      b(s*1.738,2.57,0,.125,.131,len+.25,dk);
      for(let i=0;i<n;i++){
        let z=len*((i+.5)/n-.5);
        post(s*1.258,z,2.636,red,.091);
        if(i%2===0){L(s*1.036,2.161,z,.694);R(s*1.036,2.293,z,s*1.036,2.91,z,.018,dk)}
      }
    }
    b(0,3.21,0,.196,.182,len+.289,dk)
  }
  function torii(s){
    for(let j of [-1,1]){
      let x=2.45*s*j;
      R(x,-.267*s,0,x*.93,5.977*s,0,.327*s,red,12,.29*s,32);
      R(x,-.263*s,0,x*.988,1.006*s,0,.382*s,dk,1,.355*s,14);
      R(x,1.004*s,0,x*.992,1.131*s,0,.383*s,gold,13,.373*s,14);
      R(x*.936,5.427*s,0,x*.93,5.641*s,0,.427*s,dk,1,.437*s,14);
      R(x*.936,5.362*s,0,x*.93,5.448*s,0,.348*s,gold,13);
      K(x*.975,-.2,0,.673*s,.633*s,6.24*s)
    }
    b(0,4.326*s,0,6.852*s,.324*s,.348*s,red);
    b(0,4.982*s,0,.829*s,1.26*s,.421*s,gold,13);
    b(0,4.982*s,0,.736*s,1.204*s,.45*s,ink);
    // Hand-built gilt lettering. One local unit of the glyph grid equals 4.5 cm.
    let strokes=[
     [[-4,3,4,3],[-2.1,4.4,-1.92,1.96],[1.72,4.42,1.54,1.98],[-1.44,1.36,-4.02,-1.46],[-2.48,.05,-2.6,-4.02],[.4,1.43,.31,-3.04],[.31,-3.04,.75,-3.52],[.75,-3.52,3.6,-3.47],[3.6,-3.47,4,-2.4],[-.59,-1.28,3.45,.97]],
     [[-2.56,3.82,2.48,3.82],[-2.56,3.82,-2.56,-1.14],[2.48,3.82,2.48,-1.14],[-2.56,2.17,2.48,2.17],[-2.56,.52,2.48,.52],[-2.56,-1.14,2.48,-1.14],[-1.16,-1.14,-1.85,-3.13],[-1.85,-3.13,-3.97,-4.19],[.87,-1.14,.87,-3.43],[.87,-3.43,1.33,-3.92],[1.33,-3.92,3.6,-3.85],[3.6,-3.85,4,-2.73]]
    ];
    for(let k=0;k<2;k++)for(let [x,y,u,v] of strokes[k]){
     let j=5.225-.484*k;
     R(x*.046*s,(j+.046*y)*s,.242*s,u*.046*s,(j+.046*v)*s,.242*s,.0175*s,0xffcf75,13,.014*s,6)
    }
    for(let j of [-1,1]){
     b(.326*j*s,4.98*s,.234*s,.016*s,1.128*s,.019*s,gold,13);
     b(0,(4.98+.547*j)*s,.234*s,.645*s,.018*s,.019*s,gold,13);
     if(s>1){
      let x=j*2.45*s;
      R(x,-.09,0,x,.143,0,.71,0x5a5a54,2,.71,16);
      R(x,.143,0,x,.218,0,.681,0x81796e,2,.567,16);
      for(let i=0;i<3;i++)R(x*.991,1.17+i*.083,0,x*.991,1.2+i*.083,0,.522,0xa78a52,13,.517,20);
      for(let a=0;a<10;a++)e(x+.53*Math.sin(.6283*a),.31,.53*Math.cos(.6283*a),.06,.06,.06,gold,13)
     }
    }
    // Curved kasagi, shimaki and rain cap. Each strip shares edges with the next.
    const sweep=(level,xmax,profile)=>{
     const section=t=>profile.map(([z,h])=>pt(xmax*t*s,(level+.502*t*t+.041*t**6+h)*s,z*s));
     let a=section(-1),count=s>1?72:34;
     for(let i=1;i<=count;i++){
      let g=section(2*i/count-1);
      for(let j=0;j<g.length;j++){
       let k=(j+1)%g.length,n=unit(cross(sub(g[j],a[j]),sub(a[k],a[j])));
       quad(bucket(a[j][0],a[j][2],1),a[j],g[j],g[k],a[k],n,profile[j][2],profile[j][3]||1,2*s*xmax/count,.32*s);
       if(i===1&&j>0&&k>0)tri(a[j],a[k],a[0],profile[j][2],1);
       if(i===count&&j>0&&k>0)tri(g[j],g[k],g[0],profile[j][2],1)
      }
      a=g
     }
    };
    sweep(5.89,4.20,[[-.35,-.236,0x90331f],[.35,-.236,0x8a2114],[.394,-.195,0xa9321d],[.394,.195,0xe39650],[.43,.224,0x66312a],[-.43,.224,0xe39650],[-.394,.195,0xa9321d],[-.394,-.195,0x922115]]);
    sweep(6.12,4.234,[[-.43,-.01,0x855f36,13],[.43,-.01,0xc5a16c,13],[.46,.027,0x8a6138,13],[.46,.056,0x564032],[-.46,.056,0x956a47],[-.46,.027,0xc5a16c,13]]);
    sweep(6.16,4.29,[[-.455,0,0x2c2520],[.455,0,0x181a18],[.498,.033,0x383733],[.498,.21,0x564d40],[.52,.236,0x30342f],[.52,.27,0x45463e],[0,.378,0x39413f],[-.52,.27,0x333432],[-.52,.236,0x504d42],[-.498,.21,0x353530],[-.498,.033,0x171914]]);
    for(let side of [-1,1]){
     b(3.38*s*side,4.326*s,0,.106*s,.35*s,.381*s,0x322521);
     b(3.31*s*side,4.326*s,0,.027*s,.352*s,.388*s,0x977347,13);
     b(2.61*s*side,4.53*s,0,.45*s,.104*s,.218*s,0x872a16);
     b(2.31*s*side,4.54*s,.306*s,.057*s,.54*s,.041*s,0x4b1f12,1,0,0,-.08*side);
     for(let j=0;j<12;j++){
       let a=tau*j/12,dx=.38*sin(a),dz=.38*cos(a);
       R((2.423*side+dx)*s,1.062*s,dz*s,(2.423*side+dx*1.052)*s,1.062*s,dz*1.052*s,.023*s,0x957042,13,.019*s,6)
     }
    }
    if(s>1)shimenawa(4.67*s,3.708*s,0)
  }
  function pavilion(id,w,d){
    let high=id==='F1',a=w/2,t=d/2,h=high?2.67:3.02;
    base(w,d);stairs(t,3.44,high?2.47:.54,high?12:3);
    if(high){
      b(0,-1.462,0,w-.18,2.196,d-.18,grey,2);
      K(0,-2.67,0,w-.16,d-.16,2.211);
      for(let i=1;i<=11;i++){
        let rise=2.468*(1-i/13),z=t+(i-.5)*.375;
        b(0,-2.53+rise*.5,z,3.37+.109*i,rise,.37,grey,2);
        if(rise>.511)K(0,-2.53,z,3.304+.11*i,.369,rise-.426)
      }
      for(let j of [-1,1]){
        R(1.74*j,.86,t,2.341*j,-1.43,t+4.54,.067,red,1);
        for(let i=1;i<=4;i++){
          let x=j*(1.74+.15*i),z=t+1.125*i,h=.86-i*.571;
          R(x,-2.57,z,x,h,z,.084,ced,1);K(x,-2.57,z,.17,.17,h+2.626)
        }
      }
    }
    if(!high)roof(w+1.81,d+1.91,h+.1,1.981,id==='A2'?red:ced)
    for(let i of [-1,1]){
      for(let j of [-1,1]){
        let x=i*(a-.18),z=j*(t-.18);
        if(high){R(x,-2.58,z,x,.94,z,.119,ced,1);K(x,0,z,.231,.232,1.1)}
        else post(x,z,h,ced,.12)
      }
      if(high){
        R(i*(a-.143),-2.426,0,i*(a-.143),.94,0,.139,ced,1);
        for(let j of [.38,.91]){
          b(i*(a-.18),j,0,.131,.14,d,red);
          if(i===1)b(0,j,-t+.18,w,.14,.132,red);
          b(i*(a+1.781)/2,j,t-.18,a-1.76,.139,.14,red)
        }
        K(i*(a-.18),0,0,.178,d,.961);if(i===1)K(0,0,-t+.18,w,.18,.96);
        K(i*(a+1.781)/2,0,t-.18,a-1.76,.138,.966);
      }else{
        b(i*(a-.18),h-.113,0,.33,.213,d,dk);
        b(0,h-.08,i*(t-.18),w,.222,.331,ced);
        L(i*(a-.63),2.44,t-.29)
      }
    }
    if(id==='A2'){
      b(0,.424,0,3.061,.819,1.679,grey,2);K(0,0,0,3.073,1.672,.951);
      b(0,.849,0,2.93,.066,1.531,0x6ec8ca,13);
      for(let i of [-1,1]){
        b(i*1.499,.913,0,.139,.161,1.69,grey,2);b(0,.913,i*.781,3.061,.161,.126,grey,2);
        R(i*1.084,.903,-.669,i*1.084,1.374,-.669,.049,green,1)
      }
      R(-1.22,1.359,-.665,1.22,1.359,-.669,.069,green,1);
      for(let j=-2;j<=2;j++){
        let x=j*.409;R(x,1.003,.96,x,1.058,.237,.019,oak,1);
        R(x,1.017,.226,x,1.186,.226,.112,oak,1,.117);R(x,1.184,.226,x,1.188,.226,.084,0x7cccca,13)
      }
      R(0,1.374,-.66,0,1.316,-.31,.089,green,1);R(0,1.316,-.311,0,.878,-.313,.031,0xbbedff,13);
      act(...pt(0,1,.88),'掬水淨手',()=>toast('水聲輕響，掌心微涼。'))
    }else{
      for(let i of [-1,1])table(i*(a-.961),-.21,.714,2.88,.497)
      if(!high)table(0,-.392,1.69,1.13,.63,1)
    }
  }
  function stall(c,j){
    table(0,0,2.728,.883,.84,0,ced);
    for(let s of [-1,1]){b(s*1.229,1.16,-.262,.084,2.32,.082,ced);L(s*1.002,1.941,.174,.817)}
    // Drip edge, projecting rafters, lantern ribs and a timber apron.
    b(0,2.321,0,3.14,.092,1.79,c,4,0,.107);
    b(0,2.263,.875,3.25,.067,.084,dk,1);
    b(0,2.167,.757,3.17,.105,.071,ced,1);
    for(let l of [-1,1]){
      b(l*1.229,2.19,.14,.114,.115,1.53,oak,1,0,.112);
      b(l*1.229,1.871,-.001,.074,.825,.072,oak,1,0,.72);
      b(l*1.229,.728,.36,.084,1.354,.087,ced,12);
      for(let k=-3;k<=3;k++){
       let t=k/4,rad=.198*Math.sqrt(1-t*t);
       R(l*1.002,1.937+t*.24,.174,l*1.002,1.953+t*.24,.174,rad,0xc37244,1,rad,12)
      }
      R(l*1.002,1.439,.174,l*1.002,1.735,.174,.017,red,12,.01);
      e(l*1.002,1.506,.174,.07,.189,.07,red,4)
    }
    for(let k=-6;k<=6;k++)b(k*.206,.485,.363,.196,.617,.057,k%3?ced:0x955734,12);
    for(let y of [.183,.761])b(0,y,.395,2.79,.071,.076,dk,1);
    for(let k=-7;k<=7;k++)b(k*.204,2.365,0,.022,.03,1.805,oak,1,0,.107);
    for(let i=-3;i<=3;i++){
      let x=i*.407;
      b(x,2.078,.781,.392,.395,.028,i%2?c:rice,4);
      let dye=i%2?0xfce8ba:c;
      b(x,1.91,.802,.386,.014,.013,dye,4);
      for(let w=0;w<5;w++)e(x+.051*Math.cos(w*2*P/5),2.062+.051*Math.sin(w*2*P/5),.802,.079,.056,.013,dye,4,0,0,w*2*P/5);
    }
    if(!marketStock)marketStock=makeMarketStock()
    const goods=marketStock,side=X>0?1:0,random=rng(2739+side*181+j*131)
    // 6 independent settings fit inside the two canopy posts. The table surface
    // is at .84 m, so both the foot rings and the raised trays sit flush.
    for(let i=0;i<6;i++){
     const index=i+side*6,x=(i-2.5)*.389,flair=(random()-.5)*.13
     const place=(obj,dx,h,z,scale=1,yaw=0)=>{
      const [X0,Z0]=spin(dx,z,flair)
      obj(...pt(x+X0,.84+h,Z0+.047),scale,q+flair+yaw)
     }
     if(j===0){
      const lifts=[0,2,1,0,1,2,1,0,2,1,2,0],lift=lifts[index],y=[.045,.099,.137][lift]
      place(goods.trays[lift],0,0,0)
      place(goods.plates[(i+2*side)%3],0,y+.001,0)
      place(goods.leaf,0,y+.021,0,1,.65+random()*1.7)
      const variety=[
       [2,3,0],[1,4,2],[3,0,5],[4,2,1],[5,3,0],[0,1,3],
       [3,2,4],[5,1,0],[2,4,3],[1,5,2],[0,3,1],[4,0,5]
      ][index]
      for(let k=0;k<3;k++){
       const kind=variety[k],a=k*(2*P)/3+flair+.08*side
       const sz=.915+.085*random()
       place(goods.treats[kind],.080*Math.sin(a),y+.024,.080*Math.cos(a),sz,kind===5?-.12+random()*.24:kind===2?-.43+random()*.87:random()*2)
      }
     }else if(j===1){
      place(goods.skewerTray,0,0,-.075)
      for(let k=0;k<2;k++){
       const t=k===0?(index%2):[2,3,4,1,5,3,0,4,1,5,3,2][index]
       place(goods.dango[t],(k-.5)*.157,.101,-.063,.94+.07*random(),k?.15:-.31)
      }
      // A pair of seasonal sweets on a separate ceramic tasting dish.
      place(goods.plates[(index+side)%3],0,0,.203,.78)
      place(goods.leaf,0,.017,.203,.76,P*.5)
      for(let k=0;k<2;k++)place(goods.treats[(index+k*3)%6],(k-.5)*.109,.020,.207,.74,-.2+.46*random())
     }else{
      const id=(i+2*side)%6
      place(goods.packages[id],0,0,.173,1)
      const back=(id+2)%6
      place((i+side)%3!==1?goods.basePackages[back]:goods.packages[back],0,0,-.16,.94,-flair)
      if((i+side)%3!==1){
       const baseHeight=[.154,.197,.139,.163,.176,.136][back]+.054
       place(goods.packages[(id+4)%6],0,baseHeight*.94+.003,-.16,.79,flair*.8)
      }
     }
    }
    shade(1.606,-1.371,2.993,red,1.59)
  }
  return {guardian,bell,building,passage,face,torii,pavilion,stall,b,altar,cabinet}
 }
 // A1/A2、拜殿兩側的石狐，及山中參道。
 for(let s of [-1,1]){
   local(-32+s*2.194,ground(-32,-76.74),-76.74,-s*.49).guardian();
   local(s*3.917,.001,2.957,-s*.419).guardian()
 }
 local(3.986,.542,1.458).bell();
 local(0,0,72).torii(1.42);
 local(-5,.54,60).pavilion('A2',5.12,4.81);
 // 各殿預設南向入口。ports 標明其餘連接迴廊的出口。
 for(const [i,x,z,w,d,ports,rank] of [
  [3,0,-4,13,10,'NEW',2],[4,0,-20,10,9,'NEW',1],[5,0,-34,9,7,'',1],
  [6,-18,-20,10,8,'E',1],[7,18,-20,10,8,'W',0],[8,18,-4,10,8,'NW',1],
  [9,-39,-4,10,8,'NE',0],[10,-39,10,10,8,'N',0],[11,-39,-34,10,8,'',0],[12,-39,-19,10,8,'N',0]
 ])local(x,.54,z).building('A'+i,w,d,ports,rank);
 for(let i=1;i<=5;i++)local(36,.54,-39+i*11).building('B'+i,8,7);
 for(let j=0;j<4;j++)local(j<2?-10:10,.54,j%2?101:85,j<2?P/2:-P/2).building('E'+(j+2),10,8);
 local(73,.54,-9).building('F4',8,6);
 local(55,2.47,-25).pavilion('F1',8.6,6.44);
 local(72,.54,-46).pavilion('F2',6.4,5.72);
 local(-32,ground(-32,-83)+.54,-83).building('G1',8,8,'',1);
 for(let z of [-73,-69,-65,-61])local(-32,ground(-32,z),z).torii(.762);
 for(let [x,z,len,h] of [[0,-12.25,6.55],[0,-27.5,6.04],[18,-12,8.04],[-39,-26.5,7.04],[-39,-11.5,7.04],[-39,3,6.04],[-9,-20,8.04,1],[9,-20,8.04,1],[9.75,-4,6.54,1],[-20.25,-4,27.54,1]])local(x,.54,z,h?P/2:0).passage(len);
 for(let j=0;j<3;j++)for(let s of [-1,1])local(s*5.07,0,77.42+j*15.97,-s*P/2).stall([red,ink,green][(j+(s==1?1:0))%3],j)
}
