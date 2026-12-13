// 花見 A1、A3　木作接縫、銅金具、瓦當與欄間
// 局部原點為各立面中線。細部依距離剔除，不改動門扇、碰撞與通道。
function patina(){
 const P=Math.PI,T=2*P,C=Math.cos,S=Math.sin,signs=[-1,1];
 let state=2837219;
 const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 const copper=0x8e5c39,brass=0xb48a50,edge=0xd2ae70,pat=0x47574c,
  oxide=0x393b33,iron=0x312b27,oak=0x754026,red=0x98371e,cedar=0x4c281b;
 function face(x,y,z,r,h,c,t=r,n=10,m=13){
  rod(x,y,z,x,y,z+h,r,c,m,t,n)
 }
 // 柱身的細裂、木芯與磨損按各柱的斜度、原木收分及多邊形切面貼合。
 function grain(x0,x1,z,y0,y1,r0,r1,n,k,lo,hi){
  let step=T/n;
  function point(a,y,offset){
   let t=(y-y0)/(y1-y0),radius=r0+(r1-r0)*t;
   let b=step*(a/step-Math.floor(a/step)-.5);
   let r=radius*C(step*.5)/C(b)+offset;
   return [x0+(x1-x0)*t+r*S(a),y,z+r*C(a)]
  }
  for(let i=0;i<k;i++){
   let a=(rnd()-.5)*3.25,b=lo+(hi-lo)*rnd()*.91;
   let len=Math.min(hi-b,(hi-lo)*(.057+.44*rnd()**2)),w=.0006+.0055*rnd()**3;
   let shade=[0x853322,0x762912,0xb13b20,0xd35833,0x813023,0x982c17][i%6];
   let p,q,drift=rnd()*.024-.012;
   for(let j=0;j<=6;j++){
    let t=j/6,y=b+len*t,f=.1+S(P*t),u=a+drift*t+.011*S(i*7+t*6)+.009*rnd();
    let A=point(u,y,.0021),B=point(u+w*f,y,.0022);
    if(j&&i%5===1){tri(p,q,A,shade,12);tri(A,q,B,shade,12)}
    p=A;q=B
   }
  }
  for(let i=0;i<n;i++){
   let a=i*step,t=lo+.019+rnd()*.09,v=hi-.04-.09*rnd();
   if(i%7!==2)continue;
   let p=point(a,t,.0008),q=point(a,v,.0008);
   tri(p,point(a+.004,(v+t)/2,.0014),q,0x762713,12);
   tri(p,q,point(a-.002,(v+t)/2,.0014),0xd86238,12)
  }
 }
 // 六瓣座金的花瓣以斜面收邊，外沿留出未氧化的亮面。
 function flower(x,y,z,r,stone=false){
  let n=36;
  const pt=(i,f,h)=>{
   let a=T*i/n,s=r*f*(.916+.084*C(6*a));
   return [x+s*S(a),y+s*C(a),z+h*r]
  };
  for(let i=0;i<n;i++){
   let a=pt(i,1,0),b=pt(i+1,1,0),u=pt(i,.854,.127),v=pt(i+1,.854,.127);
   tri(a,u,b,stone?0x777366:i%4===0?edge:brass,stone?3:13);
   tri(b,u,v,stone?0x5a5652:copper,stone?3:13);
   tri(u,[x,y,z+r*.206],v,stone?0x484841:i%6<3?pat:oxide,stone?3:13)
  }
  face(x,y,z+r*.138,r*.336,r*.164,stone?0x8b806c:brass,r*.256,10,stone?3:13)
 }
 function escutcheon(x,y,z,dangling){
  box(x,y,z,.122,.336,.036,oxide,13);
  for(let k of signs){
   box(x,y+k*.141,z+.006,.16,.09,.031,pat,13);
   box(x,y+k*.17,z+.009,.096,.096,.028,copper,13,0,0,P/4);
   face(x,y+k*.167,z+.021,.023,.018,edge,.014,8);
   box(x+k*.053,y,z+.02,.009,.213,.012,brass,13)
  }
  face(x,y,z+.014,.102,.018,iron,.089,12);
  flower(x,y,z+.032,.097);
  if(!dangling)return;
  face(x,y,z+.056,.021,.055,pat,.028,10);
  face(x,y,z+.102,.029,.021,brass,.012,10);
  let p;
  for(let i=0;i<=16;i++){
   let a=i*T/16,t=[x+.064*S(a),y-.072+.069*C(a),z+.091+.008*S(a-.5)];
   if(i)rod(...p,...t,.01,i>5&&i<12?brass:copper,13,.01,6);
   p=t
  }
 }
 // 障子木條收口及下層腰板。金具只設在固定框和門楣上。
 function screens(){
  for(let k of signs){
   const cell=4.63/11;
   for(let j=0;j<11;j++){
    let x=k*(1.87+(j+.5)*cell);
    let color=[0x82472f,0x794029,0x743921,0x814128,0x743823][j%5];
    box(x,.52,.091,cell-.008,.701,.024,color,12);
    box(x,.193,.105,cell-.008,.026,.016,cedar,1);
    box(x,.844,.106,cell-.008,.018,.012,oak,1);
    for(let s of signs){
     box(x+s*(cell*.5-.026),1.633,.084,.014,1.326,.023,0xa5643e,12);
     box(x+s*cell*.233,1.635,.074,.016,1.337,.021,oak,12)
    }
    if(j!==0&&j!==10){
     box(x,1.123,.083,.141,.141,.018,oak,1,0,0,P/4);
     box(x,1.123,.093,.097,.097,.008,0xd5b78b,4,0,0,P/4)
    }
   }
   for(let j=0;j<4;j++){
    let y=1.115+j*.35;
    box(k*4.185,y,.072,4.593,.017,.017,0x915232,1)
   }
   for(let y of [.176,.867,.957,2.292])box(k*4.185,y,.108,4.577,.023,.019,0x5d2f1c,1);
   escutcheon(4.54*k,1.057,.114,true);
   box(k*4.54,1.075,.094,.16,.292,.034,cedar,12);
   box(1.94*k,2.577,.079,.187,.432,.092,red,12);
   escutcheon(1.94*k,2.61,.12,false);
   for(let axis of [2.72,5.23]){
    let r=axis===2.72?.262:.239,x=axis*k;
    grain(x,x,.414,0,3.84,r,r,16,40,.388,axis===2.72?3.323:2.609);
    rod(x,.242,.414,x,.285,.414,r*1.074,oxide,13,r*1.072,16);
    rod(x,.272,.414,x,.287,.414,r*1.08,brass,13,r*1.072,16);
    rod(x,.209,.414,x,.25,.414,r*1.306,pat,13,r*1.079,16);
    rod(x,.136,.414,x,.172,.414,r*1.451,iron,13,r*1.447,16)
   }
  }
  box(0,2.443,.102,3.944,.101,.116,cedar,1);
  box(0,2.418,.163,3.948,.013,.016,brass,13);
  box(0,2.502,.115,3.955,.033,.072,oak,1)
 }
 // 依屋面原有曲線逐根對齊垂木，桃形瓦釘與覆輪保留細微色差。
 function roofwork(){
  const a=8.525,h=4.024,z=1.995,n=Math.ceil(a*2/.31);
  for(let i=0;i<=n;i++){
   let u=i/n*2-1,x=u*a,y=h+.56*u**4;
   let color=[0x65645d,0x6a675d,0x746e59,0x696760][i%4];
   face(x,y-.015,z+.108,.049,.013,color,.044,7,3);
   if(i%4===0)flower(x,y-.015,z+.121,.043,true);
   box(x,y-.341,z+.034,.064,.058,.012,0x83592e,13,0,0,P/4);
   if(i%4!==0)continue;
   box(x,y-.623,z-.78,.526,.095,.355,red,1);
   box(x,y-.683,z-.781,.352,.044,.315,cedar,1);
   box(x,y-.647,z-.594,.186,.046,.035,0xba8b55,13);
   for(let k of signs){
    box(x+k*.186,y-.552,z-.728,.091,.086,.25,oak,1);
    box(x+k*.191,y-.567,z-.591,.08,.06,.036,0xd0b58e,1)
   }
  }
  // 以分段的脊瓦銜接兩端的鬼瓦。
  let H=9.79,Z=-5,A=6.071-.77*4.89+.45;
  for(let i=-8;i<=8;i++){
   let x=.305*i;
   rod(x-.014,H,Z,x+.014,H,Z,.202,0x53524b,3,.202,10)
  }
  for(let k of signs){
   let x=k*A;
   box(x,H-.082,Z,.285,.345,.457,0x303435,3);
   face(x,H+.013,Z+.165,.196,.113,0x4b4b44,.168,14,3);
   flower(x,H+.013,Z+.278,.157,true);
   for(let i=0;i<4;i++){
    let t=i/4,u=(i+1)/4;
    rod(x+k*t*.397,H+.151+.186*t*t,Z,x+k*u*.397,H+.151+.186*u*u,Z,
      .091-.037*t,0x484944,3,.091-.037*u,8)
   }
   face(x,H+.24,Z-.045,.068,.129,0x4e504d,.051,8,3)
  }
 }
 // 門楣銅包角、鉚釘與退漆紋理採用鳥居原有的尺度。
 function gate(){
  for(let k of signs){
   let x=k*2.45;
   grain(x,x*.93,0,-.267,5.977,.327,.29,32,94,1.164,5.332);
   let wl=3.426*k;
   for(let s of signs){
    box(3.367*k,4.326,s*.196,.12,.284,.023,pat,13);
    box(3.284*k,4.326,s*.185,.064,.293,.024,oxide,13);
    box(3.187*k,4.326,s*.175,.192,.101,.021,oxide,13);
    box(3.082*k,4.326,s*.175,.082,.082,.018,oxide,13,0,0,P/4);
    for(let j of signs){
     box(3.375*k,4.326+j*.126,s*.209,.104,.012,.014,brass,13);
     rod(k*3.371,4.326+j*.084,s*.2,k*3.371,4.326+j*.084,s*.228,.023,copper,13,.014,8)
    }
   }
   box(wl,4.326,0,.044,.322,.337,iron,13);
   box(wl+k*.018,4.326,0,.024,.283,.29,pat,13);
   flower(k*3.207,4.326,.183,.067);
   for(let i=1;i<9;i++){
    let a=T*i/9,y=.664+.08*C(a),u=x*.991+.342*S(a),v=.342*C(a);
    rod(u,y,v,u+.048*S(a),y,v+.048*C(a),.019,oxide,13,.009,7)
   }
   // 木口下的鐵箍貼合上收的柱身。
   for(let j=0;j<10;j++){
    let a=T*(j+.5)/10;
    rod(x*.933+.397*S(a),5.52,.397*C(a),x*.933+.449*S(a),5.52,.449*C(a),.019,0x725439,13,.015,6)
   }
   rod(x*.935,5.308,0,x*.935,5.365,0,.316,copper,13,.318,24);
   rod(x*.935,5.272,0,x*.935,5.319,0,.307,oxide,13,.31,24);
   for(let j=0;j<7;j++){
    let a=(j-3)*.347;
    rod(x*.935+.302*S(a),5.337,.302*C(a),x*.935+.334*S(a),5.337,.334*C(a),.019,brass,13,.013,7)
   }
   // 沿笠木的坡度向下折返銅皮。
   const Y=t=>6.16+.502*t*t+.041*t**6;
   for(let j=0;j<2;j++){
    let a=.969+j*.022;
    for(let s of signs){
     let x=k*4.29*a;
     rod(x,Y(a)+.055,s*.502,x,Y(a)+.26,s*.513,.013,oxide,13,.013,6);
     rod(x,Y(a)+.26,s*.513,x,Y(a)+.381,0,.014,pat,13,.014,6)
    }
   }
   let u=k*4.20*.951,y=5.89+.502*.951**2+.041*.951**6;
   box(u,y,.395,.244,.297,.023,0x622d20,1,0,0,k*.266);
   box(u,y,.41,.201,.257,.017,oxide,13,0,0,k*.266);
   flower(u,y,.418,.103);
   // 扁額兩側銅角
   for(let j of signs){
    let x=.318*k,h=4.98+.536*j;
    box(x,h,.244,.088,.085,.021,0x755033,13);
    box(x,h,.256,.058,.058,.011,brass,13,0,0,P/4);
    face(x,h,.26,.013,.011,edge,.008,6)
   }
  }
  // 柱腳黑漆箍的壓花銅片與銅釘。
  for(let k of signs){
   let x=2.45*k*.992;
   face(x,.652,.339,.139,.04,iron,.125,18);
   face(x,.652,.379,.113,.014,copper,.103,18);
   flower(x,.652,.393,.098);
   for(let j of signs){
    box(x,.652+.15*j,.357,.097,.098,.022,oxide,13,0,0,P*.25);
    face(x,.652+.15*j,.365,.018,.021,brass,.013,8);
    rod(x,.652+j*.217,0,x,.652+j*.236,0,.37,iron,13,.37,14)
   }
  }
  // 笠木滴水沿的銅皮接合縫與小鉚釘。
  for(let j=-5;j<=5;j++){
   let u=j/6,x=4.29*u,y=6.16+.502*u*u+.041*u**6;
   for(let s of signs){
    rod(x,y+.034,s*.496,x,y+.214,s*.496,.009,0x232421,13,.009,5);
    rod(x,y+.265,s*.51,x,y+.377,0,.009,0x292d29,13,.009,5);
    rod(x,y+.086,s*.488,x,y+.086,s*.51,.015,0x66553d,13,.011,6)
   }
  }
  // 柱與貫木的交接處套上曲面鎹。
  for(let k of signs){
   let a=2.45*k*(1-.07*(4.326+.267)/6.244);
   for(let j of signs){
    let x=a+j*.396;
    box(x,4.326,.176,.139,.229,.022,oxide,13);
    box(x+j*.111,4.326,.173,.115,.108,.024,pat,13);
    box(x+j*.176,4.326,.173,.112,.112,.023,oxide,13,0,0,P/4);
    face(x+j*.178,4.326,.178,.026,.025,brass,.018,9);
    for(let t of signs)face(x,4.326+.078*t,.186,.021,.013,copper,.013,8);
    for(let y of [4.22,4.432]){
     let p=[x,y,.184];
     for(let i=0;i<=6;i++){
      let angle=.992-.115*i;
      let n=[a+j*.307*S(angle),y,.307*C(angle)];
      rod(...p,...n,.015,iron,13,.015,6);p=n
     }
    }
   }
  }
  // 橫木表面的舊漆裂紋沿木理逐漸變細。
  for(let i=0;i<89;i++){
   let x=(rnd()-.5)*5.91,len=.031+rnd()**2*.416,y=4.2+.252*rnd();
   let a=[x,y,.175],b=[x+len,y+.012*(rnd()-.5),.1753];
   tri(a,b,[x+.327*len,y+.004+rnd()*.009,.1751],i%4?0x9b2c17:0xda5731,1)
  }
 }
 prefab(gate,()=>{},26,31)(0,0,72,1.42);
 prefab(screens,()=>{},24,29)(0,.54,1);
 prefab(roofwork,()=>{},34,38)(0,.54,1)
}
