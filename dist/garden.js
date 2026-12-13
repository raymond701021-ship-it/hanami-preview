function garden(){
 const r=rng(62815),T=Math.PI*2,S=Math.sin,C=Math.cos,
 cedar=0x8b4930,plank=0xc07b50,dark=0x512e2b,lac=0xb93220,gold=0xe7ac55,
 stone=[0x6b6870,0x78807b,0x766e66,0x716465,0x868887], moss=[0x688439,0x829347,0x637839],
 choose=a=>a[Math.floor(a.length*r())],mix=(a,b)=>a+(b-a)*r(),
 quad=(a,b,c,d,m,col)=>{tri(a,b,c,col,m);tri(c,d,a,col,m)},
 water=(x,y,z,w,d)=>quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],9,0x4db3ab),
 rock=(x,y,z,w,h=w,d=w,green=true)=>{
   let a=T*r();r();r();r();if(green){r();r()}
   scannedStone(x,y,z,w,h,d,a,green)
 },
 toro=(x,y,z,s=1)=>{
   let k=0x8d887e
   for(let [h,H,W] of [[.09,.18,.76],[.23,.11,.55],[.64,.72,.25],[1.03,.15,.67],[1.49,.11,.8]])box(x,y+h*s,z,W*s,H*s,W*s,k,2)
   box(x,y+1.26*s,z,.43*s,.34*s,.43*s,0xffca7a,5)
   for(let a of [-1,1])for(let b of [-1,1])box(x+a*s*.21,y+1.26*s,z+b*s*.21,.074*s,.39*s,.074*s,k,2)
   rod(x,y+1.52*s,z,x,y+1.78*s,z,.53*s,k,2,.12*s,4)
   ell(x,y+1.86*s,z,.21*s,.26*s,.21*s,k,2)
   glow(x,y+1.26*s,z,1.1*s,0xffb76e)
   block(x,z,.55*s,.55*s,y,y+1.9*s)
 }


 // Nakajima pavilion, with tiled hogyo roof, swept eaves and exposed rafters.
 function pavilion(box,ell,rod,tri,quad,rock,floor,block,glow,act){
  const x=0
  rod(x,-1.35,0,x,.22,0,5.52,0x7c775e,2,4.79,24)
  rod(x,.18,0,x,.25,0,4.83,0x92a659,0,4.8,24)
  for(let i=-4;i<=4;i++){
    let w=2*Math.sqrt(23-i*i);floor(x,i,w,1,.25)
  }
  for(let i=1;i<40;i++){
    let a=T*i/40
    if(Math.abs(a-Math.PI)<.4||Math.abs(S(a))>.26)rock(x+4.86*C(a),.04,4.86*S(a),mix(.75,1.55),mix(.65,1.04),mix(.85,1.39))
  }
  box(x,.34,0,6.82,.24,6.82,dark,1)
  floor(x,0,6.82,6.82,.49)
  for(let i=-10;i<=10;i++)box(x,.47,i*.323,6.8,.05,.316,i%3?plank:0xbc764c,1)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    if(i===0&&j===0||i===1&&j===0)continue
    let X=x+i*2.83,Z=j*2.83
    rod(X,.49,Z,X,.64,Z,.29,0x716569,2,.245)
    rod(X,.64,Z,X,3.36,Z,.154,cedar,12,.137,12)
    block(X,Z,.34,.34,.49,3.36)
    for(let [y,w] of [[.7,.17],[2.96,.17],[3.08,.24],[3.26,.31]])rod(X,y-.054,Z,X,y+.054,Z,w,y<3?gold:dark,y<3?13:1,w,8)
    for(let a of [0,T/4])box(X,3.22,Z,1.04,.12,.27,lac,1,a)
  }
  const roof=(a,u,v)=>[x+v*(C(a)*u+S(a)),5.57-1.05*v+.12*v*v+.021*v*v*u*u,v*(C(a)-S(a)*u)]
  for(let k=0;k<4;k++){
    let a=k*T/4
    for(let l=0;l<5;l++) {
      let f=.008+l*.9,g=f+.9
      for(let j=-6;j<6;j++){
        let u=j/6,v=(j+1)/6,p=roof(a,u,f),q=roof(a,u,g),b=roof(a,v,g)
        quad(p,q,b,roof(a,v,f),3,0x404654)
        if(l>0||j%2===0)rod(...p,...q,j===-6?.093:.037,0x60616a,2)
        if(l===4){
          rod(...q,...b,.105,dark,1)
          q[1]+=.1;b[1]+=.1
          rod(...q,...b,.037,gold,13)
        }
      }
    }
    for(let i=-3;i<=3;i++){
      let p=roof(a,i/3,1.3),q=roof(a,i/3,4.49)
      p[1]-=.13;q[1]-=.12
      rod(...p,...q,.087,cedar,1)
    }
    for(let [h,w,d,col] of [[3.36,.21,7.22,dark],[3.19,.13,6.52,lac],[3.07,.044,6.18,gold]]){
      box(x+S(a)*2.84,h,C(a)*2.84,d,w,.22,col,1,a)
    }
    let X=x+2.47*(C(a)+S(a)),Z=2.47*(C(a)-S(a))
    rod(X,2.68,Z,X,3.32,Z,.018,dark)
    ell(X,2.45,Z,.4,.59,.4,0xffb564,5)
    for(let y of [2.18,2.72])rod(X,y-.04,Z,X,y+.04,Z,.13,dark,1)
    glow(X,2.45,Z,1.1,0xffae53)
  }
  rod(x,5.51,0,x,6.22,0,.13,gold,13,.012)
  for(let j=0;j<4;j++)rod(x,5.49+j*.13,0,x,5.63+j*.13,0,.41-j*.076,0x555760,2,.18-j*.026)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)box(x+i*1.4,.505,j*1.4,1.386,.042,1.386,0xd6bb83,6)
  // Back screen, railings and painted hanging scroll
  // Open viewing bays on both sides of a narrow central scroll.
  box(x-2.83,1.8,0,.08,2.55,1.28,0xffebb6,4)
  for(let s of [-1,1]){
   box(x-2.83,1.82,s*.69,.166,2.63,.131,cedar,12)
   box(x-2.83,.79,s*1.72,.09,.58,2.03,0xa16642,1)
   box(x-2.83,1.09,s*1.72,.172,.09,2.17,dark,1)
   box(x-2.83,2.81,s*1.72,.13,.103,2.17,cedar,1)
   box(x-2.83,2.95,s*1.72,.088,.18,2.04,0xe3c28c,4)
   for(let k=0;k<11;k++)box(x-2.86,2.95,s*(.82+k*.185),.112,.23,.031,dark,12)
   for(let k=0;k<9;k++)box(x-2.83,1.34,s*(.81+k*.22),.07,.5,.045,cedar,12)
   box(x-2.83,1.56,s*1.72,.11,.07,2.06,cedar,1);
   rod(x-3,2.36,s*2.15,x-3,3.16,s*2.15,.016,dark,12)
   ell(x-3,2.2,s*2.15,.34,.51,.34,0xffbb62,5)
   for(let y of [1.98,2.41])rod(x-3,y-.035,s*2.15,x-3,y+.035,s*2.15,.119,dark)
  }
  for(let j=-2;j<=2;j++)box(x-2.91,1.8,j*.269,.049,2.52,.03,dark,12)
  for(let j=-4;j<=4;j++)box(x-2.91,1.8+j*.264,0,.047,.027,1.31,dark,1)
  block(x-2.83,0,.12,5.5,.48,3.3)
  for(let j=-2;j<=2;j++)box(x-2.76,1.8,j*.327,.04,2.55,.031,dark,12)
  for(let j=-3;j<=3;j++)box(x-2.76,1.8+j*.345,0,.05,.036,1.28,dark,1)
  // Tokonoma with ink-painted mountain silhouettes
  box(x-2.70,1.94,0,.043,1.89,.9,0x4b5146,4)
  box(x-2.67,1.94,0,.043,1.46,.72,0xffefc3,4)
  ell(x-2.64,2.31,-.14,.012,.17,.17,0xac3329)
  for(let j=0;j<6;j++){
    let u=-.32+j*.085,X=x-2.635+j*.003
    tri([X,1.5,u],[X,1.75+r()*.39,u+.085],[X,1.5,u+.21],j%2?0x707266:0x9c9b80)
  }
  for(let s of [-1,1]){
    for(let h of [.72,1.25])box(x,h,s*2.83,5.6,.085,.115,dark,1)
    for(let i=-9;i<=9;i++)box(x+.276*i,.99,s*2.83,.046,.5,.054,cedar,12)
    block(x,s*2.83,5.65,.12,.48,1.35)
    box(x-1.23,.585,1.3*s,.73,.13,.7,s<0?0x6f3856:0x496875,4)
  }
  let X=x-1.22
  box(X,.9,0,1.24,.1,1.53,0x68271b,1)
  box(X,.86,0,1.26,.025,1.55,gold,13)
  block(X,0,1.25,1.53,.49,1)
  for(let s of [-1,1]){
    for(let v of [-1,1])box(X+.49*v,.695,.61*s,.081,.34,.084,dark,12)
    rod(X,.95,.52*s,X,1.078,.52*s,.061,0xddccae,0,.105)
    rod(X,1.076,.52*s,X,1.081,.52*s,.093,0x7d9349)
  }
  ell(X,1.059,0,.29,.25,.29,0x35493e)
  rod(X,1.173,0,X,1.213,0,.098,0x40544a,0,.044)
  rod(X+.08,1.06,0,X+.227,1.17,0,.074,0x35493e,0,.034)

  // A bent handle and curling vapor from both tea bowls.
  for(let j=0;j<14;j++){
    let A=i=>[X-.15*C(i*Math.PI/14),1.08+.28*S(i*Math.PI/14),0]
    rod(...A(j),...A(j+1),.013,0x795022,1)
  }
  let brewed=-100
  act(X,1.05,0,'品一盞抹茶',()=>{brewed=now;toast('茶煙散盡，池裡的錦鯉又游回了廊下。')})
  dynamic(t=>{
    const v=1-(t-brewed)/8
    if(v>0)for(let j=0;j<12;j++){
      let h=(j*.37+t*.52)%1
      glow(X+h*.056*C(7*h+t),1.09+h*.36,(j%2?-.52:.52)+h*.035*S(t+j),.11*v*S(Math.PI*h),0xffe6ce)
    }
  })
 }

 const project=([x,y,z])=>[-12-x,y,39-z]
 const place=fn=>(x,y,z,w,h,d,c,m=0,a=0,...v)=>fn(...project([x,y,z]),w,h,d,c,m,a+Math.PI,...v)
 const at=fn=>(x,y,z,...a)=>fn(...project([x,y,z]),...a)
 pavilion(place(box),place(ell),
   (x,y,z,X,Y,Z,...a)=>rod(...project([x,y,z]),...project([X,Y,Z]),...a),
   (p,q,b,...a)=>tri(project(p),project(q),project(b),...a),
   (p,q,b,d,...a)=>quad(project(p),project(q),project(b),project(d),...a),
   at(rock),(x,z,...a)=>floor(-12-x,39-z,...a),(x,z,...a)=>block(-12-x,39-z,...a),at(glow),at(act))


 {
   box(-28.21,.068,39,.46,.132,2.86,0x908980,2)
   floor(-28.21,39,.46,2.86,.134)
   const rise=x=>.25+.96*S(Math.PI*(x+28)/12.65)
   for(let i=0;i<40;i++){
     let x=-28+i*.31625+.158,h=rise(x)
     box(x,h-.068,39,.325,.132,2.89,i%3?plank:0xa86242,1,0,0,.236*C(Math.PI*(x+28)/12.65))
     floor(x,39,.332,2.89,h)
   }
   for(let s of [-1,1])for(let i=0;i<=10;i++){
     let x=-28+i*1.265,y=rise(x),z=39+s*1.34
     box(x,y+.42,z,.154,1.35,.154,lac,12)
     if(i%2===0){
       rod(x,-1.32,z,x,y-.14,z,.139,dark,12)
       rod(x,y+1.08,z,x,y+1.22,z,.153,gold,13,.045)
     }
     if(i===10)continue
     let X=x+1.265,Y=rise(X)
     for(let h of [-.147,.34,.93])rod(x,y+h,z,X,Y+h,z,h<0?.139:.073,h<0?dark:lac,1)
     block(x+.632,z,1.265,.13,y-.1,y+1.17)
   }
 }
 function gallery(x,z,vertical,n){
   let L=3*n,w=vertical?3.1:L,d=vertical?L:3.1
   box(x,.175,z,w,.218,d,dark,1)
   for(let j=0;j<10*n;j++){
     let u=-L/2+(j+.5)*.3
     box(x+(vertical?0:u),.28,z+(vertical?u:0),vertical?3.1:.293,.062,vertical?.293:3.1,j%2?plank:0xcf8553,1)
   }
   floor(x,z,w,d,.311)
   for(let s of [-1,1]){
     for(let j=0;j<=n;j++){
       let u=-L/2+3*j,X=x+(vertical?s*1.24:u),Z=z+(vertical?u:s*1.24)
       rod(X,-1.32,Z,X,3.01,Z,.124,cedar,12)
       block(X,Z,.22,.22,.29,3.17)
       for(let y of [.36,2.72])rod(X,y,Z,X,y+.11,Z,.141,gold,13)
       box(X,2.86,Z,vertical?.33:.72,.16,vertical?.72:.33,lac,1)
       if(j===n)continue
       if(j%2===0&&s===1){
         let X1=X+(vertical?0:1.5),Z1=Z+(vertical?1.5:0)
         ell(X1,2.37,Z1,.39,.64,.39,0xff9857,5)
         rod(X1,2.65,Z1,X1,2.9,Z1,.027,dark)
         glow(X1,2.37,Z1,1.32,0xff8b54)
       }
     }
     let u=vertical?s:0,v=vertical?0:s
     for(let h of [2.96,3.08])box(x+1.24*u,h,z+1.24*v,vertical?.16:L+.74,.133,vertical?L+.74:.16,dark,1)
     box(x+u,3.27,z+v,vertical?2.25:L+1,.16,vertical?L+1:2.25,0x474951,3,0,vertical?0:s*.4,vertical?-s*.4:0)
     box(x+2*u,2.84,z+2*v,vertical?.1:L+1,.13,vertical?L+1:.1,cedar,1)
   }
   box(x,3.765,z,vertical?.26:L+1.31,.2,vertical?L+1.31:.26,0x555764,3)
 }
 gallery(-17,26,false,5);gallery(23,35,true,3)
 box(-17,.068,24.22,2.44,.14,.48,0x897d71,2)
 floor(-17,24.22,2.44,.48,.138)
 box(28.66,.068,35,.44,.14,2.42,0x897d71,2)
 floor(28.66,35,.44,2.42,.138)

 for(let i=0;i<16;i++)box(24.64+.244*i,.258,35,.242,.095,2.42,plank,1)
 floor(26.47,35,3.96,2.42,.306)
 for(let s of [-1,1]){
   box(26.47,.146,35+s*1.076,4,.17,.142,dark,1)
   for(let x of [25.34,26.88]){
     rod(x,-1.28,35+s*1.076,x,.216,35+s*1.076,.096,cedar,12)
   }
 }


 // Garden shoreline and koi loops, each loop kept clear of the island and piers.
 for(let j=0;j<144;j++){
   let a=T*j/144,b=T*(j+1)/144,x=27*C(a),z=37+13*S(a)
   tri([0,.08,37],[27*C(b),.08,37+13*S(b)],[x,.08,z],0x319a9a,9)
   if(Math.abs(x)<3.5||x<0&&Math.abs(z-39)<1.92||Math.abs(x-19)<4&&z<31)continue
   rock(x,mix(-.21,.07),z,mix(.78,1.78),mix(.45,1.09),mix(.75,1.58),r()>.19)
   if(j%3)continue
   for(let i=0;i<4;i++){
     let u=x+mix(-.42,.42),v=z+mix(-.51,.51),h=mix(.34,.94)
     rod(u,.02,v,u,h,v,.017,0x90a552,7,.006,5)
     for(let s of [-1,1])tri([u-.055,h*.35,v],[u+.055,h*.35,v+.04],[u+s*.26,h*.94,v+.13],choose(moss),7)
     if(i===0)ell(u,h,v,.063,.29,.067,0x9c5c2c,7)
   }
 }
 for(let j=0;j<23;j++){
   let a=T*j/23,x=22.96*C(a),z=37+10.5*S(a)
   if(Math.abs(x)<3||x<-5&&z>33&&z<43||x>14&&z<34)continue
   for(let i=0;i<7;i++){
     let d=mix(.27,.67),X=x+mix(-1,1),Z=z+mix(-.8,.8)
     rod(X,.09,Z,X,.103,Z,d*.35,0x7a9d47,0,d*.47,10)
   }
   for(let i=0;i<10;i++){
     let u=i*T/10
     ell(x+.094*S(u),.174,z+.094*C(u),.118,.07,.26,i%2?0xff96ad:0xffd3d3,0,u,-.61)
   }
   ell(x,.205,z,.109,.087,.109,0xf7c445)
 }
 let groups=[[12,38,7,5,9],[-14,31.3,6.7,1.67,5],[-5.3,39,1.37,7,4],[-18.3,43.02,2.15,1.13,3]]
 let fed=-100,now=0,bathed=-100
 act(2.34,.72,37,'撒下魚食',()=>{if(now-fed<17){toast('錦鯉還在品嚐上一把魚食。');return}fed=now;toast('錦鯉聽見水聲，往橋邊聚了過來。')})
 dynamic(t=>{
   now=t
   let n=0,p=Math.max(0,Math.min(1,(t-fed)/4,(17-t+fed)/5)),F=(1-C(p*Math.PI))*.5,dF=.5*Math.PI*S(p*Math.PI)*(t-fed<4?.25:-.20)
   for(let [X,Z,W,D,N] of groups)for(let j=0;j<N;j++,n++){
     let a=j*2.4+t*(.157+.011*(j%3)),w=W*(.7+.08*(j%5)),d=D*(.82+.14*S(j*5)),
      f=X===12?F:0,g=X===12?dF:0,s=.157+.011*(j%3),b=a*3.1,
      u=X+w*C(a),v=Z+d*S(a),U=4.8+1.24*C(b),V=37+1.84*S(b),x=u+(U-u)*f,z=v+(V-v)*f,
      dx=-s*(w*S(a)*(1-f)+3.844*S(b)*f)+g*(U-u),dz=s*(d*C(a)*(1-f)+5.704*C(b)*f)+g*(V-v)
     koi(x,-.108-.127*(.54+S(t*.91+n)*.5)+f*.054,z,Math.atan2(dx,dz),.85+.27*C(n),t,n)
   }
   for(let i=0;i<43;i++){if(i<14&&t-fed<7){let l=t-fed;ell(4.4+(.25+.12*l)*C(i*2.4),.104+.009*S(6*l+i),37+(.31+.16*l)*S(i*2.4),.048,.028,.047,0xc6913c);continue}
     let a=i*2.4+t*.025,x=23*C(a),z=37+11*S(a)
     ell(x,.106,z,.068,.021,.139,i%3?0xffadba:0xffdfda,0,a+t*.07)
   }
 })


 // Nishikigoi: moving white, gold and red-backed fish with articulated tails.
 function koi(x,y,z,a,v,t,i){
   let h=i%4===0?0xf9b328:0xfff2cc,k=i%4===1?0x29252b:0xf1501f,b=.46*S(t*5+i),u=S(a),w=C(a)
   function part(dx,dy,dz,W,H,D,col,A=a){
     ell(x+w*dx+u*dz,y+dy,z-u*dx+w*dz,v*W,v*H,v*D,col,0,A)
   }
   part(0,0,0,.225,.18,.74,h)
   part(v*.012*S(i),v*.05,v*(.176+.056*C(i)),.153+.04*C(i),.079,.19+.055*S(i),i%5?0xec421a:0x341d18)
   part(0,v*.069,-v*.046,.14,.058,.21,k)
   part(-b*v*.13,0,-v*.378,.098,.124,.28,h,a+b)
   for(let s of [-1,1]){
     part(s*v*.078,v*.02,v*.226,.033,.036,.039,0x281720)
     part(s*v*.139,-v*.026,v*.057,.088,.031,.205,h,a-s*.58)
     part((s*.043-b*.31)*v,0,-v*.52,.112,.043,.185,k,a+b-s*.36)
   }
 }


 // A pair of rocky cascades. Striated falling water veils a broken basalt face.
 function falls(X,Z,Y,H,W,span){
   const pool=Z+span
   for(let i=-7;i<=7;i++)for(let j=0;j<3;j++){
      let x=X+i*W/7.45+mix(-.47,.47),z=Z+j*1.33+mix(-.35,.35),
        h=H*(.78+.21*C(i*.47))+.8+r()*.79-1.061*j
      if(Math.abs(i)<3&&j>0)h*=.5
      rock(x,Y+h*.39,z,mix(2.15,3.17),h*1.14,mix(2.2,3.5),j===0||r()>.25)
   }
   block(X,Z+.9,2.05*W,4.55,Y-.9,Y+H)
   rock(X,Y+H-.56,Z,1.31*W,1.49,2.58,false)
   for(let i=0;i<21;i++){
     let white=i>=12,q=(white?(i-12+.72)/9:i/12)+mix(-.005,.005),xx=X+(q-.5)*W,w=white?mix(.033,.121):W*mix(.105,.118),p=Y+H+mix(-.037,.06),z=Z+(white?1.28:1.09)+mix(-.06,.06)
     let M=t=>[xx+.19*t*S(q*7),p-H*t*t,z+(span-1.09)*t+.049*S(q*15)*t]
     for(let j=0;j<7;j++){
        let a=M(j/7),b=M((j+1)/7),c=[b[0]+w,b[1],b[2]],d=[a[0]+w,a[1],a[2]]
        quad(a,b,c,d,10,white?0xe3faff:i%3?0x94cecf:0x7ebbc5)
     }
   }
   for(let s of [-1,1]){
     for(let k=0;k<8;k++){
       let x=X+s*(.66*W+r()*.65),z=Z+2.36+k*.48,
         h=mix(1.4,2.7)*(1.38-k*.14)
       rock(x,Y+.17*h,z,1.53,h*1.57,2.04)
     }
     let x=X+s*W*.77,z=Z+1.23,y=Y+H*.79
     rod(x,y-.78,z,x+s*.53,y+1.07,z,.23,0x583f33,12,.082)
     for(let i=0;i<16;i++){
       let q=i*T/16,x1=x+.57*s+1.29*C(q),z1=z+S(q),h=y+1.31+r()*.49
       rod(x+.46*s,y+.8,z,x1,h,z1,.057,dark,12,.021)
       ell(x1,h,z1,1.51,.69,1.36,choose([0x2e663d,0x438042,0x55864c,0x397c5a]),7,q)
     }
   }
   for(let j=0;j<52;j++)ell(X+W*mix(-.57,.57),Y+mix(-.07,.19),pool+mix(-.76,.58),mix(.51,1.45),mix(.17,.48),mix(.28,.99),0xe2f6ed,11)
   dynamic(t=>{
     for(let j=0;j<52;j++){
       if(j>=38){let q=(j-37.5)/14,k=(t*(.81+.04*S(j))+j*.618)%1,L=u=>[X+W*(q-.5)+.19*u*S(q*7),Y+H*(1-u*u),Z+1.42+(span-1.09)*u+.049*S(q*15)*u];rod(...L(k),...L(k+.043),.016+.014*S(k*3.14),0xe3fbfc,11,.003,5);continue}
       let a=j*6.57,b=(j*.319+t*(.78+.23*S(a)))%1,
         x=X+W*(.54*C(j)+.08*b*S(j)),z=pool-.31+1.63*b+.54*S(j),s=(1-b)*(.135+.067*S(a))
       ell(x,Y+.04+3.56*b*(1-b)*(.7+.43*C(a)),z,s,s*.76,s*1.34,0xf6feff,11)
     }
   })
 }
 falls(19,20,.106,6.91,4.12,5.22)
 water(19,.106,28.4,4.65,7.96)
 for(let s of [-1,1])for(let j=0;j<11;j++) {
   let z=25+j*.55
   rock(19+s*mix(2.07,2.53),.03,z,mix(.48,1.31),mix(.37,.86),mix(.52,1.52))
 }


 // Karesansui. Hand-raked ripples surround three asymmetrical stone groups.
 {
   box(20,-.46,52,15,1.2,11,0x877970,2)
   box(20,.14,52,14.8,.09,10.84,0xe2cfa3,14)
   floor(20,52,15,11,.185)
   for(let s of [-1,1]){
     box(20+s*7.38,.211,52,.25,.16,11,cedar,1)
     for(let j=0;j<27;j++){
       let x=20+s*7.3,z=46.74+j*.246
       rod(x,.19,z,x,1.54+.18*S(j),z,.098,0xc19755,12)
     }
     for(let y of [.42,1.24])rod(20+s*7.18,y,46.7,20+s*7.18,y,53.3,.061,dark,12)
     block(20+s*7.3,50,.193,6.5,.18,1.6)
     toro(20+s*6.39,.18,54,1)
   }
   box(20,.98,46.75,14.8,1.63,.26,0xe1c796,4)
   block(20,46.75,14.8,.25,.17,1.91)
   for(let j=0;j<=6;j++)box(12.8+2.4*j,.98,46.93,.17,1.63,.124,dark,12)
   for(let j=-1;j<2;j++)box(20,1.82-j*j*.083,46.75+.25*j,15,.161,.29,0x565662,3,0,j*.37)
   let circles=[[16.1,50,1.29],[21.66,53.04,.96],[24.22,49.43,1.07]]
   for(let [x,z,q] of circles){
     rock(x,.64,z,1.53*q,2.35*q,1.2*q)
     block(x,z,1.21*q,1.07*q,.179,1.59*q)
     for(let i=0;i<9;i++){
       let a=i*T/9
       rock(x+.83*q*C(a),.18,z+.81*q*S(a),.73*q,mix(.29,.91)*q,.67*q)
     }
     for(let j=0;j<5;j++)for(let k=0;k<32;k++){
       let a=T*k/32,b=T*(k+1)/32,d=q*1.12+.133*j
       rod(x+d*C(a),.184,z+d*S(a),x+d*C(b),.184,z+d*S(b),.024,0xbfae8d,14,.023,4)
     }
   }
   for(let i=0;i<46;i++){
     let z=47.39+i*.172,x0=12.96
     for(let [x,v,q] of circles){
       let d=Math.sqrt((q*1.12+.64)**2-(v-z)**2)
       if(!d)continue
       if(x-d>x0)rod(x0,.182,z,x-d,.182,z,.021,0xc4b398,14,.021,4)
       x0=Math.max(x0,x+d)
     }
     rod(x0,.182,z,27.04,.182,z,.021,0xc4b398,14,.021,4)
   }
   for(let s of [-1,1]){
     box(20+4.36*s,.373,56.14,4,.39,1.55,dark,1)
     floor(20+s*4.36,56.14,4,1.56,.609)
     for(let k=-3;k<=3;k++)box(20+4.36*s,.586,56.14+.221*k,4,.05,.213,plank,1)
     for(let k=-1;k<=1;k++)box(20+4.36*s+1.23*k,.679,56.14,.77,.148,.71,0x8e3b3d,4)
   }
 }


 falls(24,-70,7.52,8.61,4.19,6.1)
 for(let i=0;i<45;i++){
   let a=T*i/45,b=T*(i+1)/45,x=24+4.92*C(a),z=-63.88+3.85*S(a)
   tri([24,7.52,-63.88],[24+4.92*C(b),7.52,-63.88+3.85*S(b)],[x,7.52,z],0x409dad,9)
   if(z<-60.7||x<22)rock(x,7.12,z,mix(1.25,2.59),mix(1.22,2.16),1.33)
 }
 {
   for(let j=0;j<26;j++)box(26,7.681,-61.122+j*.25,8,.12,.244,j%4?plank:0xd08b66,1)
   floor(26,-58,8,6.5,7.741)
   for(let s of [-1,1]){
     for(let i=0;i<=4;i++){
       let x=26+3.85*s,z=-61.09+i*1.54
       box(x,7.58,z,.19,2.4,.19,cedar,12)
       if(i===4||i===2)continue
       for(let y of [8.1,8.58])box(x,y,z+.77,.119,.108,1.55,cedar,1)
       block(x,z+.77,.126,1.55,7.7,8.7)
     }
     for(let j=0;j<3;j++){
       let x=26+(j*1.25+.7)*s
       box(x,7.59,-61.09,.159,2.23,.159,cedar,12)
       rod(x,8.71,-61.09,x,8.84,-61.09,.142,gold,13,.045)
     }
     toro(26+3.39*s,7.74,-55.32,.76)
   }
   for(let h of [8.1,8.58])box(26,h,-61.09,7.7,.112,.13,cedar,1)
   block(26,-61.09,7.7,.124,7.7,8.68)
   for(let s of [-1,1])box(26+3.47*s,7.47,-58,.3,.31,6.5,dark,1)
 }
 // Outdoor ashiyu with cedar benches, linen towels, bamboo inlet, tiled rim.
 {
   box(40,13.067,-70,8,.15,6.5,0x936958,2)
   floor(40,-70,8,6.5,13.142)
   for(let j=0;j<21;j++)box(40,13.124,-73.045+j*.305,7.91,.055,.297,j%2?plank:0xd08f5e,1)
   box(40,13.179,-70,5.71,.089,3.92,0x527571,2)
   water(40,13.395,-70,5.7,3.86)
   floor(40,-70,5.75,3.8,13.223)
   box(40,13.203,-67.672,2.36,.159,.338,0xad9a85,2)
   floor(40,-67.672,2.36,.338,13.282)
   for(let s of [-1,1]){
     floor(40,-70+2.01*s,5.8,.32,13.475)
     floor(40+2.91*s,-70,.32,4.2,13.475)
     for(let j=0;j<10;j++)box(37.39+j*.58,13.31,-70+2.01*s,.569,.33,.32,choose(stone),2)
     for(let j=0;j<7;j++)box(40+2.91*s,13.31,-71.8+j*.6,.32,.33,.589,choose(stone),2)
     box(40+3.32*s,13.442,-70,.73,.574,4.39,dark,1)
     for(let k=-1;k<=1;k++)box(40+3.32*s+k*.246,13.763,-70,.234,.103,4.39,plank,1)
     block(40+3.32*s,-70,.73,4.39,13.12,13.8)
     for(let h of [13.86,13.956])box(40+3.31*s,h,-68.76,.46,.1,.65,0xeee8d6,4)
     toro(40+3.55*s,13.16,-72.69,.85)
     for(let j=0;j<12;j++)rock(40+4.13*s,13,-73.53+j*.51,mix(.67,1.7),mix(.51,1.58),.84)
   }
   for(let j=0;j<39;j++){
     let x=36.1+j*.206
     rod(x,13,-73.31,x,15.27+.1*C(j),-73.31,.101,0xaa9651,12)
   }
   for(let y of [13.45,14.73,15.24])rod(36,y,-73.18,44,y,-73.18,.071,0x644434,12)
   block(40,-73.31,8,.21,13,15.4)
   rod(40,13.16,-72.54,40,14.47,-72.54,.125,0x789153,12)
   rod(40,14.36,-72.61,40,14.14,-71.3,.11,0xb3ac5d,12)
   rod(40,14.14,-71.294,40,13.37,-71.13,.056,0x9ae1ea,10)
   for(let s of [-1,1]){
     rod(40+s*2.52,13.15,-67.04,40+s*2.52,15.81,-67.04,.075,dark,12)
     rod(40+s*2.64,15.77,-67.04,40+s*.38,15.77,-67.04,.065,cedar,1)
     for(let i=0;i<4;i++){
       let x=40+s*(.71+i*.51),col=s<0?0x823742:0x364b67
       box(x,15.4,-67.04,.48,.73,.027,col,4)
       for(let j=0;j<3;j++)rod(x-.113+j*.108,15.35,-67.02,x-.15+j*.107,15.5,-67.02,.016,0xf1e5bc,4)
       box(x,15.286,-67.02,.32,.019,.027,0xf1e5bc,4)
     }
   }
   act(40,13.7,-68.05,'泡一會兒足湯',()=>{bathed=now;toast('湯氣捲過竹籬，木屐聲漸漸遠去。')})
   dynamic(t=>{
     for(let j=0;j<12;j++){
       let a=(j*.37+t*.24)%1,warm=Math.max(0,1-(t-bathed)/10)
       glow(40+2.19*S(j*12)+.18*S(4*a),13.51+a*(.89+.44*warm),-70+1.48*C(j*3.55),.22+(.43+.48*warm)*S(a*3.14),0x91bec7)
     }
     for(let j=0;j<3;j++){
       let a=(t*.53+j*.33)%1
       let x=[40,5.2,-4.65][j],y=j?.116:13.403,z=[-71.11,36.27,33.24][j],R=.15+.68*a
       for(let k=0;k<18;k++){
         let b=k*T/18,c=(k+1)*T/18
         rod(x+R*S(b),y,z+R*C(b),x+R*S(c),y,z+R*C(c),.015*(1-a),0xd7fbf6,11,.015*(1-a),4)
       }
     }
   })
 }


 // Open timber mill, with canvas sails turned to the southwest.
 {
   const x=85,z=-60,y=ground(x,z),a=-.73,U=C(a),V=S(a),P=(u,v,d)=>[x+u*U+d*V,y+v,z-u*V+d*U]
   for(let s of [-1,1])for(let t of [-1,1]){
     let b=P(2.16*s,0,t*2.16)
     rock(b[0],ground(b[0],b[2]),b[2],1.28,1.7,1.27,false)
     block(b[0],b[2],1,1,y-2,y+6.6)
     rod(...P(2.16*s,-.66,2.16*t),...P(1.22*s,7.36,1.22*t),.204,cedar,12,.158)
     rod(...P(1.76*s,2.76,1.76*t),...P(-1.29*s,6.65,1.29*t),.092,dark,12)
     rod(...P(1.76*s,2.76,1.76*t),...P(1.29*s,6.65,-1.29*t),.092,dark,12)
     rod(...P(1.18*s,7,1.18*t),...P(0,9.32,0),.23,cedar,12)
   }
   for(let s of [-1,1])for(let y of [2.81,6.65]){
     let d=y<5?1.82:1.34
     for(let v of [0,1])box(...P(s*d*v,y,s*d*(1-v)),2*d+.53,.22,.25,plank,1,a+v*T/4)
   }
   rod(...P(0,7.17,0),...P(0,8.3,0),1.87,0x8b3026,1,1.28,8)
   rod(...P(0,7.99,0),...P(0,9.96,0),2.21,0x445060,3,.084,8)
   rod(...P(0,7.56,-1.79),...P(0,7.56,3.39),.34,dark,1)
   rod(...P(0,7.56,3.11),...P(0,7.56,3.62),.52,0xb63a2b,1,.32)
   ell(...P(0,7.56,3.64),.42,.42,.42,gold,13)
   let pins=[]
   for(let i=0;i<6;i++){
     let [u,,v]=P((i-2.5)*1.75,0,5.9+.4*S(i)),h=ground(u,v)
     rod(u,h-.22,v,u,h+1.73,v,.039,cedar,12)
     ell(u,h+1.61,v,.156,.156,.156,gold,13)
     pins.push([u,h+1.61,v])
   }
   dynamic(t=>{
     for(let j=0;j<4;j++){
       let b=t*.34+.15*S(t*.74)+j*T/4,Q=(u,v,w)=>P(u*C(b)-v*S(b),7.56+u*S(b)+v*C(b),w)
       rod(...Q(0,0,3.03),...Q(5.94,0,3.03),.118,plank,1,.063)
       rod(...Q(1.02,.51,3.03),...Q(5.94,1.08,3.03),.056,cedar,1)
       quad(Q(1.16,.04,3.03),Q(5.89,.04,3.03),Q(5.89,1.08,3.18),Q(1.16,.51,3.08),4,0xffe2a4)
       for(let k=2;k<=6;k++)rod(...Q(k-.095,-.171,3.13),...Q(k-.095,.44+.118*k,3.19),.033,cedar,1)
     }
     pins.forEach(([u,h,v],i)=>{
       for(let k=0;k<4;k++){
         let b=t*(1.76+i*.27)+k*T/4+i+.29*S(t),B=(r,s,d)=>[u+U*(r*C(b)-s*S(b))+V*d,h+r*S(b)+s*C(b),v-V*(r*C(b)-s*S(b))+U*d]
         tri(B(0,0,.04),B(.47,0,.03),B(.29,.25,.15),[0xc94635,0xe39726,0x5a8a9b,0xeb7785][(k+i)%4],4)
       }
     })
   })
 }
}
