function botany(){
 const R=rng(16792), pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin,a=()=>R()*tau,pick=v=>v[Math.floor(v.length*R())],
 mix=(c,d,t)=>[16,8,0].reduce((q,b)=>q|((((c>>b)&255)*(1-t)+((d>>b)&255)*t)<<b),0),
 pos=(p,u,k=1)=>p.map((x,i)=>x+u[i]*k),up=(p,h)=>[p[0],p[1]+h,p[2]],go=(p,a,d,h=0)=>[p[0]+cos(a)*d,p[1]+h,p[2]+sin(a)*d],
 strip=(p,q,w,e,c,m=8)=>{tri(p,q,w,c,m);tri(q,e,w,c,m)},
 stem=(p,q,w=.006,c=0x648232,m=7,flat=false)=>{
  strip([p[0]-w,p[1],p[2]],[p[0]+w,p[1],p[2]],[q[0]-w*.75,q[1],q[2]],[q[0]+w*.75,q[1],q[2]],c,m)
  if(!flat)strip([p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],[q[0],q[1],q[2]-w*.75],[q[0],q[1],q[2]+w*.75],c,m)
 },
 // Bake once per cultivar. Area-weighted vertex normals carry a single
 // highlight across the broad shoulders of each petal.
 patch=(points,faces,colours,mat=8,uv=null)=>{
   let D=bucket(points[0][0],points[0][2],mat),norm=points.map(()=>[0,0,0]);
   for(let [i,j,k] of faces){
     let n=cross(sub(points[j],points[i]),sub(points[k],points[i]));
     for(let h of [i,j,k])norm[h]=add(norm[h],n)
   }
   norm=norm.map(unit);
   for(let face of faces)for(let i of face)
    D.v(points[i],norm[i],uv?uv[i][0]:.5,uv?uv[i][1]:.5,colours[i],mat)
 },
 // A tapered rib with an independently curled left and right margin.
 blade=(P,shade,sections,mat=8)=>{
   let V=[P(0,0)],C=[shade(0,0)],U=[[.5,0]],F=[];
   for(let t of sections){
     let i=V.length;
     for(let k=-1;k<=1;k++){V.push(P(t,k));C.push(shade(t,k));U.push([.5+.5*k,t])}
     if(i===1)F.push([0,1,2],[0,2,3]);
     else for(let j=i;j<i+2;j++)F.push([j-3,j,j-2],[j-2,j,j+1])
   }
   let n=V.length;
   V.push(P(1,0));C.push(shade(1,0));U.push([.5,1]);
   F.push([n-3,n,n-2],[n-2,n,n-1]);
   patch(V,F,C,mat,U)
 },
 // Cupped smaller florets. A single centre ties the rim together.
 floret=(P,c,light,throat,n=7)=>{
   let V=[P(.49,0)],F=[],C=[c];
   for(let j=0;j<n;j++){
    let t=tau*j/n;
    V.push(P(.5-.5*cos(t),sin(t)));C.push(j===0?throat:mix(c,light,.5-.47*cos(t)));
    F.push([0,j+1,(j+1)%n+1])
   }
   patch(V,F,C)
 },
 // Leaf bases and stem sections share the same centreline.
 alongShoot=(p,q,f,bow,t)=>go(onStem(p,q,f),t,bow*(1-Math.abs(2*f-1))),
 // End rings share their anchors with the root and flower.
 shoot=(p,q,w,c,bow=0,t=0)=>{
   let V=[],F=[],C=[],N=4;
   for(let j=0;j<=2;j++){
    let r=w*[1,.78,.49][j],z=alongShoot(p,q,j*.5,bow,t);
    for(let i=0;i<N;i++){
     let k=i+j*N,u=i*tau/N,l=j*N+(i+1)%N;
     V.push(go(z,u,r));C.push(mix(c,0xcedc84,.084*j));
     if(j)F.push([k-N,k,l-N],[l-N,k,l])
    }
   }
   patch(V,F,C,7)
 },
 leaf=(p,t,l,w,h,c=0x528538,bend=.05,m=7)=>{
  let broad=w>.035,phi=sin(3*t+p[1]*4),slant=.24*phi;
  if(!broad){
   let A=go(p,t,l*.48,h*.52+bend),B=go(p,t+slant*.46,l,h),
    V=[p,go(A,t+1.57,w),up(A,-.33*w),go(A,t-1.57,w),B],
    C=mix(c,0xcbd778,.21);
   patch(V,[[0,1,2],[0,2,3],[1,4,2],[2,4,3]],[c,c,C,c,C],m);
   return
  }
  let tulip=h>l,heart=l>.26&&w>.08;
  blade((s,k)=>{
    let width=w*Math.pow(Math.max(0,sin(pi*s)),heart?.64:.73)*(heart?1.39-.91*s:1.09-.18*s),
     H=h*s+bend*sin(pi*s)*(1+.24*phi*s),
     f=go(p,t,l*s,H),r=width*k;
    return go(f,t+1.571,r+slant*l*s*s,.19*Math.abs(r)+.21*r*sin(t+4*s)+.046*r*sin(14.*s+t))
   },(s,k)=>mix(mix(c,0x173f2c,.32*(1-s)),0xcecb67,(k===0?.061:.022)+.12*s),
   tulip?[.15,.34,.58,.75,.91]:heart?[.09,.19,.28,.39,.5,.59,.71,.84,.93]:[.12,.31,.52,.72,.9],22)
 },
 dot=(p,r,c,m=8)=>{
  let u=up(p,.74*r),b=up(p,-.65*r),q=go(p,0,r)
  for(let i=1;i<5;i++){let w=go(p,pi*i*.5,r);tri(u,q,w,c,m);tri(b,w,q,c,m);q=w}
 },
 bloom=(p,kind,c,coarse,q=0,random=R)=>{
   let blue=kind===2,sun=kind===5,n=blue?5:sun?24:8,r=blue?.071:sun?.196:.103,
   bend=sun?1.06+.14*cos(q):.35*sin(q),C=cos(bend),S=sin(bend),
   P=(t,w,h=0)=>[p[0]+r*w*cos(t),p[1]+r*(C*h-S*w*sin(t)),p[2]+r*(S*h+C*w*sin(t))]
   if(coarse){
     let m=sun?14:blue?7:8
     for(let i=0;i<m;i++)tri(p,P(tau*i/m,1,blue?.38:.11),P(tau*(i+1)/m,1,blue?.38:.11),c,8)
     let count=sun?9:blue?3:5,size=sun?.485:blue?.27:.23;
     for(let i=0;i<count;i++)tri(P(0,0,.19),P(i*tau/count,size,.113),P((i+1)*tau/count,size,.113),sun?0x6a3618:blue?0xe4f3ff:0xffc63d,8)
     return
   }
   // Petals change pitch, girth, notch depth and roll independently.
   for(let i=0;i<n;i++){
    let t=i*tau/n+q+.029*sin(7*q+i*2.81),
     l=sun?.84+random()*.23:.95+random()*.1,
     h=blue?.37+.049*sin(i+q):sun?.24*random()-.097:.09+.17*sin(i*2.3+q),
     rim=mix(c,0xfff7c8,.038+random()*.166),
     foot=blue?0xe5f5ff:sun?0xe0790f:mix(c,0x951544,.47),
     tilt=.038*sin(5*t+q),
     petal=(s,k)=>{
      let root=sun?.374:.019,flute=.066*sin(pi*s),
       width=(blue?.54:sun?.157:.36)*Math.pow(Math.max(0,sin(pi*s)),sun?.75:.46)*(.62+.59*s),
       side=width*k,
       notch=blue||sun?0:.072*s**8,
       dist=root+(l-root)*s-notch,
       lift=.017+h*(blue?s*s:s)+flute*(k*k-.56)+tilt*k*s+.021*sin(t*5+s*4)*s;
      return P(t+Math.atan2(side,dist)+s*tilt,Math.hypot(dist,side),lift)
     };
    blade(petal,(s,k)=>mix(mix(foot,c,Math.min(1,s*(blue?2.12:2.6))),rim,.22*s+.38*s*k*k),
      sun?[.38,.72,.88]:[.28,.59,.84,.954])
   }
   if(sun){
    for(let j=0;j<13;j++){
     let t=tau*j/13;
     tri(up(p,-.029),P(t,.435,.001),P(t+.27,.545,-.107),0x739544,7)
    }
   }
   else for(let i=0;i<5;i++){
    let a=tau*i/5;
    tri(up(p,-r*.085),P(a-.35,.16,-.009),P(a+.31,.33,.011),0x6d8a39,7)
   }
   // Domed receptacle, dark seeds and an outer ring of ripening florets.
   let m=sun?18:blue?9:12,rad=sun?.473:blue?.14:.203,H=sun?.218:.13,
       core=sun?0x46200e:blue?0xfffdee:0xfab61f,
       disk=[P(0,0,H)],colour=[core],faces=[];
   for(let j=0;j<m;j++){
    disk.push(P(tau*j/m,rad,.027));colour.push(sun?0x915016:blue?0xe4eff5:0xc36310);
    faces.push([0,j+1,1+(j+1)%m])
   }
   patch(disk,faces,colour);
   for(let j=0;j<(blue?5:sun?68:14);j++){
    let a=j*2.39996+q,d=blue?.103:rad*Math.sqrt((j+.35)/(sun?68:14)),
     y=H-(H-.027)*d/rad,w=blue?.032:sun?.035:.036,
     top=y+(blue?.203:sun?.048:.084)+.024*sin(5*a),
     T=P(a,d+w*.47,top),L=P(a-w/d,d,y),B=P(a+w/d,d,y),
     shade=sun?j>49?0xf3a427:j>30?0x9d5416:0x6d3711:blue?0x2b3478:0xffde56;
    tri(L,B,T,blue?0xfff8dc:shade,8);
    tri(T,P(a-w/d,d+w*.27,top-.037),P(a+w/d,d+w*.27,top-.024),shade,8)
   }
 },
  onStem=(p,q,d)=>p.map((v,i)=>v+(q[i]-v)*d),
  // Lush foreground variants share their crown positions with silhouette meshes.
 flower=(kind,c)=>{
   const seed=a(),green=pick([0x638436,0x507b34,0x779442,0x448348]),base=[0,-.025,0],
   make=(far,alt=false)=>{
    const phase=seed+(alt?2.473:0),variation=sin(phase*5.43),random=alt?rng(c+kind):R;
    if(kind!==6&&kind!==7)card(0,.083,0,kind===5?.77:.49,.43,green,17,phase,1.12,0)
    if(kind===2){
      for(let j=0;j<3;j++){
        let t=tau*j/3+phase,p=go(base,t,.117+.024*cos(t*3.24),.22+j*.039+.032*sin(t))
        if(!far){shoot(base,p,.004,green,.012,t);for(let k=0;k<2;k++)leaf(alongShoot(base,p,.29+k*.22,.012,t),t+k*1.9,.14,.036,.048,green,.033)}
        else if(!j)tri([-.15,0,.02],[.17,0,.04],go(base,t,.09,.23),green,7)
        bloom(p,2,c,far,t)
      }
    }else if(kind===3){
      for(let j=0;j<4;j++){
        let t=j*2.4+phase,p=go(base,t,.08+j*.039+.023*cos(phase),.88-.078*j+.068*sin(t)),q=go(p,t,-.048,-.27)
        if(!far) {
          shoot(base,q,.0058,0x708754,.01,t+1.3);
          stem(q,p,.0039,0x708754);
          for(let k=0;k<5;k++)leaf(alongShoot(base,q,.12+k*.14,.01,t+1.3),t+2*k,.097+.02*sin(k+t),.011,.14-.012*k,0x738e5f,.027);
          for(let k=0;k<8;k++){
            let h=onStem(p,q,k/8),r=.022+k*.004,d=t+k*2.38+.11*sin(k+phase),
             col=mix(c,0xffdfff,(7-k)*.046),lip=mix(col,0xffe9ff,.48);
            for(let V of [d,d+pi]){
             let B=go(h,V,r,.011),A=onStem(p,q,(k+.89)/8),E=go(B,V,r*.18,.018);
             tri(A,go(B,V+1.57,.015),go(B,V-1.57,.016),mix(c,0x402c58,.25),8);
             floret((s,j)=>go(go(A,V,r*s,.051*s+.011*j*j),V+1.57,.019*j,.003*s*sin(s*4+V)),col,lip,c,6);
             if(k%2)tri(B,go(E,V-.93,.009),go(E,V+.93,.008),0xd4abf0,8)
            }
          }
        }else{
          tri(go(base,t+1.57,.12),go(base,t-1.57,.11),q,0x738c53,7)
          tri(go(q,t+1.57,.072),go(q,t-1.57,.072),p,c,8)
          tri(go(q,t,.065),go(q,t,-.064),p,c,8)
        }
      }
    }else if(kind===4||kind===5){
      let sunflower=kind===5,h=(sunflower?1.84:.94)*(1+.072*variation),p=go(base,phase,sunflower?.157:.164,h)
      if(far)stem(base,p,sunflower?.012:.005,green,7,true)
      else shoot(base,p,sunflower?.014:.006,green,sunflower?.043:.023,phase+1.32)
      if(!far)for(let i=0;i<6;i++){
        let t=phase+i*2.39,s=.16+.123*i,j=alongShoot(base,p,s,sunflower?.043:.023,phase+1.32)
        if(sunflower)leaf(j,t,.317-.015*i,.106-.007*i,.078-.019*i,green,.081+.024*sin(t))
        else{
          let q=go(j,t,.18,.13);
          stem(j,q,.0023,green,7,true);
          for(let k=0;k<4;k++){
           let l=onStem(j,q,.21+.177*k);
           leaf(l,t+(k%2?-.61:.61),.085+.014*cos(t+k),.008,.076-.009*k,green,.014)
          }
        }
      }
      else tri(up(base,.19),go(base,phase,.224,h*.45),up(p,-.127),green,7)
      bloom(p,kind,c,far,phase,random)
    }else if(kind===6){
      let p=go(base,phase,.074+.026*variation,.462+.041*sin(phase))
      if(far)stem(base,p,.008,0x649657,7,true)
      else shoot(base,p,.009,0x649657,.012,phase+1)
      for(let j=0;j<(far?2:4);j++){
        let t=phase+j*2.4
        if(far){tri(base,go(base,t,.158,.396),go(base,t+1.2,.095,.162),green,7);continue}
        leaf(alongShoot(base,p,j*.088,.012,phase+1),t,.172-j*.026,.052,.381-j*.054,0x578950,.081)
      }
      // Two alternating whorls and a deeper yellow throat
      if(far){
        for(let j=0;j<6;j++){
          let t=j*pi/3,k=t+pi/3,A=go(p,t,.101,.083),B=go(p,k,.101,.083);
          tri(p,A,B,mix(c,0xf7964e,.14),8);
          tri(A,B,go(p,t+.53,.089,.167),mix(c,0xfff5e4,.1),8)
        }
      } else {
       for(let j=0;j<6;j++){
        let t=j*pi/3+.024*sin(phase+j),outer=j%2,b=outer?.099:.076,
         H=.181-.017*outer+.016*sin(phase+j*2.17),
         opening=.74+.13*sin(phase)+.11*outer;
        blade((s,k)=>{
         let width=.8*Math.pow(Math.max(0,sin(pi*s)),.41)*(.98+.19*s),
          radius=b*(sin(s*2.27)+.27*sin(pi*s)*opening+.15*s**4),
          y=H*(s*.91+.09*s**3)+k*k*.007*sin(pi*s);
         return go(p,t+k*width+.094*s*sin(t),radius*(1-.14*k*k+.056*k*s),y)
        },(s,k)=>mix(mix(0xf7af32,c,Math.min(1,s*3.6)),0xffefda,.03+.19*s*s+.019*k),[.17,.39,.66,.85,.967]);
        let A=go(p,t,.004,.004),B=go(p,t,.027,.09+.006*sin(t));
        stem(A,B,.0027,0xefe097,8,true);
        tri(go(B,t+1.57,.007),go(B,t-1.57,.007),up(B,.021),0x442139,8)
       }
       stem(p,up(p,.111),.0068,0xcadb6e,8);
       dot(up(p,.111),.012,0xf7e980)
      }
    }else if(kind===7){
      for(let i=0;i<(far?5:19);i++){
        let t=i*2.399+phase,j=go(base,t,.086,.26+i*.022)
        if(!far){
         let k=i%3,axis=phase+k*2.094,end=go(base,axis,.235,.681+k*.083),
          joint=alongShoot(base,end,(.26+i*.022)/(.681+k*.083),.021,axis);
         stem(joint,j,.0065,green,7,true);
         leaf(j,t,.35+.055*sin(t),.112+.012*cos(i),.022+.049*cos(t),green,.11)
        }
        else tri(base,go(j,t-.77,.41,.26),go(j,t+.77,.41,.34),green,7)
      }
      for(let j=0;j<3;j++){
       let t=j*2.094+phase,p=go(base,t,.235,.681+j*.083),shade=mix(c,j%2?0xf5eaff:0x593aa8,.124)
       if(far){
        for(let k=0;k<6;k++){
          let a=k*pi/3,i=go(p,a,.257),u=go(p,a+pi/3,.257);
          tri(i,u,up(p,.235),mix(shade,0xffebfc,.15),8);
          tri(i,u,up(p,-.106),shade,8)
        }
        continue
       }
       shoot(base,p,.014,green,.021,t);dot(p,.171,mix(shade,0x37274e,.29))
       for(let i=0;i<21;i++){
         let ang=i*2.4+phase,w=1-i*.058,r=Math.sqrt(1-w*w),g=go(p,ang,.203*r,.185*w),sc=mix(shade,0xfff9fb,.044+R()*.27)
         let pole=[r*cos(ang),w,r*sin(ang)];
         for(let k=0;k<4;k++){
           let e=k*1.571+i+.14*sin(k+t),size=.076+.01*sin(i*3+k);
           floret((s,v)=>{
            let u=size*s,b=.49*size*v,j=u*cos(e)-b*sin(e),
             a=u*sin(e)+b*cos(e),mid=go(go(g,ang,w*j,-r*j),ang+1.571,a);
            return pos(mid,pole,.012*s*s+.008*v*v-.005*sin(pi*s))
           },sc,mix(sc,0xf5f7ff,.34),mix(sc,0x663b93,.47),6)
         }
         let axis=ang+pi*.5;
         tri(go(p,axis,.006),go(p,axis,-.006),g,mix(shade,0x424834,.48),8);
         tri(go(g,axis,.011),go(g,axis,-.012),pos(g,pole,.019),0xe2d8a5,8)
       }
      }
    }else{
      let p=go(base,phase,.043,.67)
      if(far)stem(base,p,.006,0x8b9038,7,true)
      else shoot(base,p,.007,0x7a9145,.018,phase)
      if(far){
        for(let i=0;i<6;i++)tri(p,go(p,i*1.05,.184,.082),go(p,i*1.05+1.05,.184,.118),c,8)
        return
      }
      for(let j=0;j<4;j++){
        let t=phase+j*1.571+.18*sin(j+phase),g=go(p,t,.094,.058+.014*cos(2.3*j+phase));
        stem(p,g,.005,c,8,true);
        for(let k=0;k<6;k++){
         let u=t+k*pi/3+.17*sin(j+k),roll=.17*sin(phase+j*3+k);
         blade((s,v)=>{
           let d=.09*sin(2.67*s),h=.066*sin(s*4.04)+roll*.056*s,
            w=.017*sin(pi*s)*v;
           return go(go(g,u+roll*s,d,h),u+1.57,w,.006*v*sin(14*s))
          },(s,k)=>mix(mix(c,0xff7746,.46*(1-s)),0xb11524,.28*s+.044*k),[.23,.5,.79]);
         let M=go(g,u,.038,.109),A=go(M,t+.36*sin(u),.082,.055+.025*sin(u)),
          B=go(A,u,.045,.014);
         for(let [v,w] of [[g,M],[M,A],[A,B]]){
           let side=go(w,u+1.57,.0024);
           tri(v,go(v,u+1.57,.0024),w,0xfa4032,8);
           tri(go(v,u+1.57,.0024),w,side,0xff6a4d,8)
         }
         tri(go(B,u,-.011),go(B,u,.011),up(B,.008),0xffc745,8)
        }
      }
    }
   }
   // The original root transforms and planting stream stay unchanged.
   // Cultivated rows have two distinct habits per colour, chosen locally.
   const range=kind===7?10.5:kind===4||kind===6?13.5:12.5,
    original=prefab(()=>make(false),()=>make(true),range,115);
   if(kind!==3&&kind!==5&&kind!==6)return original;
   let alternate=prefab(()=>make(false,true),()=>make(true,true),range,115);
   return (x,y,z,s,a,c)=>{
     let f=sin(4.31*x+2.11*z)+.63*cos(8.47*z-1.71*x);
     (f>0?alternate:original)(x,y,z,s,a,c)
   }
 }
 // Separate palettes also select the plant's growth habit and spacing.
 const gardens=[
    [2,-55,59,.43,.43,[0x4ba6ff,0x7ad0ff,0x469afe,0x709eff]],
    [3,-55,87,.60,.41,[0x9971df,0x7349b6,0xb287f5,0x8668e4]],
    [4,-55,115,.345,.34,[0xffe4ee,0xfffaf7,0xff6394,0xd82d69,0xf996c7]],
    [5,59,10,.607,.583,[0xffb415,0xffdc22,0xffcc18]],
    [6,59,38,.345,.33,[0xff3850,0xff9758,0xffdc48,0xffeeec,0xee789f,0xb058ab]],
    [7,59,66,.93,.84,[0x528dee,0x9773d7,0x78c4ff,0x7664c6,0xbb96f7]],
    [8,59,94,.394,.374,[0xe81118,0xff4436,0xd82733]]
 ]
 for(let [id,x,z,dx,dz,colors] of gardens){
   let pack=colors.map(c=>flower(id,c))
   const infill=rng(381798+id)
   const carpet=id===2?prefab(()=>{
     const base=[0,0,0];
     for(let j=0;j<5;j++){
      let angle=tau*j/5,p=go(base,angle,.092,.18+.058*infill())
      stem(base,p,.004,0x668044,7,true)
      let bud=go(base,angle,.13,.115)
      leaf(bud,angle,.092,.029,.07,0x719040,.022)
      bloom(p,2,colors[j%4],true,angle,infill)
     }
     for(let j=0;j<6;j++)card(0,.092,0,.44,.239,0x819944,20,j*1.32,.58)
   },()=>{card(0,.103,0,.47,.284,0x8eaf64,20,0,.44);card(0,.103,0,.47,.284,0x7a9a54,20,1.67,.48)},12,49):null
   for(let i=0;i<28/dx;i++)for(let j=0;j<26/dz;j++){
     let u=-14+(i+.5)*dx,v=-13+(j+.5)*dz,tidy=id===3||id===6||id===5,
         y=v+(R()-.5)*dz*(tidy?.32:.93),walk=1.7*sin(y*.28),
         l=u+(R()-.5)*dx*(tidy?.36:.97)+(tidy?.39*sin(v*.26):.16*sin(i+v))
     if(Math.abs(l-walk)<(id===7?1.42:1.087)||Math.abs(l-3.5)<1.68&&Math.abs(y-10)<1.32||Math.abs(l)>13.98-R()*.41||Math.abs(y)>12.94-R()*.41)continue
     let f=id===6?pack[Math.floor(i/6)%pack.length]:id===3?pack[Math.floor(i/2)%pack.length]:pick(pack),
        s=(.82+R()*.31)*(1+.057*sin(l*1.7+y)),X=x+l,Z=z+y
     if(carpet&&infill()<.86){
       let a=X+.164+.095*infill(),b=Z+.19*infill();
       if(abs(a-x-1.7*sin((b-z)*.28))>1.08)carpet(a,ground(a,b),b,.73+.46*infill(),infill()*tau)
     }
     f(X,ground(X,Z),Z,s,id===5?R()*.55-.275:a(),mix(0xfffcf3,0xdde4ff,.5+.3*sin(X*1.42+Z*.57)+.2*cos(X*4.1-Z*2.6)))
   }
 }
 // Branches support clusters of blossoms. Distant foliage uses a shaded core.
 function cloud(p,r,h,c,m=16,far=false){
   let base=up(p,-.31*h),top=up(p,.34*h),ring=[],shade=mix(c,m===16?0x9b456a:0x163d24,.32)
   for(let i=0;i<7;i++)ring.push(go(p,i*tau/7,r*(.27+R()*.094),h*(R()-.5)*.23))
   for(let i=0;i<7;i++){
     let q=ring[i],v=ring[(i+1)%7]
     let leafTone=mix(c,0xfffbcf,.12*R())
     if(m!==16){tri(q,v,top,leafTone,7);tri(q,v,base,shade,7)}
     else if(far){
      // Round the dark inner mass of a group of distant blossoms.
      let n=unit(sub(q,p)),o=unit(sub(v,p));
      tri(q,top,v,leafTone,7,[n,[0,1,0],o]);
      tri(q,v,base,shade,7,[n,o,[0,-1,0]])
     }
   }
   for(let i=0;i<(far?7:22);i++){
     let t=2.4*i,d=go(p,t,r*(far?.21:.38),h*(R()-.48)*(m===16?1.31:1.16)),f=(far?.91:.44+R()*.25)
     sakuraSpray(...d,r*f*(m===16?.76:1),h*(f+(m===16?-.064:.13)),mix(c,0xfffaca,R()*.16),m,1.57-t+R()*.9-.45,R()*(m===16?1.69:1.07)-(m===16?.81:.51),m===16?.71*sin(a()+t):a(),!far?p:false)
   }
 }
 // Carry a single bark chart along a branch. Re-projecting the preceding
 // ring axis onto each tangent plane avoids flipping UVs at vertical bends.
 function barkSweep(nodes,radii,sides,phase){
   const mesh=bucket(nodes[0][0],nodes[0][2],25),end=nodes.length-1,
     wraps=Math.max(1,Math.round(tau*radii[0]/.74)),tone=0x584038
   let radial,prior,v=.45+.38*cos(phase*2.41)
   for(let i=0;i<=end;i++){
     const p=nodes[i],lo=Math.max(0,i-1),hi=Math.min(end,i+1)
     const d=sub(nodes[hi],nodes[lo]),axis=unit(d),length=Math.hypot(...d)
     const taper=(radii[lo]-radii[hi])/Math.max(.001,length)
     if(i)v+=Math.hypot(...sub(p,nodes[lo]))
     radial=radial?unit(cross(axis,cross(radial,axis))):along(axis)[0]
     const side=cross(radial,axis),ring=[]
     for(let k=0;k<=sides;k++){
       const theta=tau*(k%sides)/sides+phase+.173*sin(v*1.33+phase)
       const outward=add(mul(radial,cos(theta)),mul(side,sin(theta)))
       const radius=radii[i]*(1+.044*cos(theta*3+v*1.62)+.028*sin(theta*5-v))
       const normal=unit(add(outward,mul(axis,taper)))
       ring.push([pos(p,outward,radius),normal,wraps*k/sides,v])
       if(prior&&k){
          for(const a of [prior[k],prior[k-1],ring[k-1],prior[k],ring[k-1],ring[k]])mesh.v(...a,tone,25)
       }
     }
     prior=ring
   }
   // Close only the terminal ring. Every base joins wood or enters the soil.
   const axis=unit(sub(nodes[end],nodes[end-1]))
   for(let k=0;k<sides;k++){
     mesh.v(...prior[k+1],tone,25);mesh.v(...prior[k],tone,25);mesh.v(nodes[end],axis,0,v,tone,25)
   }
 }
 function deciduous(type){
   let cherry=type===1,maple=type===2,
    trunk=cherry?0x523834:maple?0x513229:0x5e4632,
    shades=cherry?[0xebb8bd,0xf8d3ce,0xffe8e5,0xe6a1ac,0xf7c8cc]:maple?[0xc43218,0xd45115,0xf55d22,0xe4341c,0xfa9131]:[0x467a42,0x598743,0x79a345,0x84ae53],
    spr=cherry?16:17,p=[0,-.17,0],t=a(),v=go(p,t,.25,1.32),head=go(v,t+2.36,.59,1.32),chain=[],heads=[]
   // Bake the same branching skeleton for both detail levels.
   for(let k=0;k<7;k++){
     let theta=k*2.399+t,branch=k%3?head:v,l=1.8+R()*.81,
       elbow=go(branch,theta,.99,.55+R()*.72),tip=go(elbow,theta+R()*.68-.34,l-.99,.61+R()*.24)
     chain.push([branch,elbow,.181,.103],[elbow,tip,.12,.075])
     for(let j=0;j<3;j++){
       let q=go(tip,theta+(j-1)*1.86,.64+R()*.66,.23+R()*.81)
       chain.push([tip,q,.072,.024])
       heads.push([q,2.21+R()*.94,.95+R()*.73,pick(shades)])
     }
   }
   for(let k=0;k<5;k++){
      let q=go(head,k*2.399,.91+R(),2.88+R()*1.02)
      chain.push([head,q,.175,.037]);heads.push([q,3.78,2.01,pick(shades)])
   }
   let make=far=>{
     rod(...p,...v,.427,trunk,12,.288,9);rod(...v,...head,.292,trunk,12,.223,8)
     if(!far)for(let i=0;i<6;i++)rod(...up(p,.53),...go(p,i*1.06,.71+R()*.42,.134),.19,trunk,12,.046,5)
     for(let [b,e,r,s] of chain)if(!far||r>.08)rod(...b,...e,r,trunk,12,s,far?4:6)
     for(let [q,r,h,c] of heads){
       cloud(q,r,h,c,spr,far)
       if(!far)for(let k=0;k<4;k++){
          let t=a(),v=go(q,t,r*.47,-R()*h*.43),e=go(v,t,.49,.35)
          rod(...go(q,t,.08,-.22),...e,.026,trunk,12,.007,4)
          for(let j=0;j<3;j++){
            let f=go(v,t,j*.28,.18*j-.086)
            card(...f,.61,.61,c,spr,a(),R()-.5,a())
            // Selected outer shoots carry explicit five-petalled flowers.
            if(cherry&&j===2&&k%2===0){
              let stemTip=go(e,t,.16,-.127);
              stem(e,stemTip,.0053,0x784644,12);
              for(let n=0;n<3;n++){
                let dir=t+n*2.094,r=.046+.011*sin(dir),
                 center=go(stemTip,dir,.091,.052*cos(3*dir));
                stem(stemTip,center,.0027,0x964342,12,true);
                for(let h=0;h<5;h++){
                  let angle=dir+h*tau/5;
                  floret((s,u)=>{
                   let x=r*(s*cos(angle)-u*.48*sin(angle)),
                    y=r*(s*sin(angle)+u*.48*cos(angle));
                   return go(go(center,dir,x*.31,y),dir+1.571,x,r*(.25*s*s+.18*u*u))
                  },c,0xfffaf3,0xbc4964,7)
                }
                for(let h=0;h<5;h++){
                 let w=go(center,dir,.021,.011*sin(h*2.4));
                 tri(center,go(w,dir+1.571,.011*cos(h*2.4)),go(w,dir+1.571,.011*cos(h*2.4)+.003),0xffca75,8)
                }
              }
            }

          }
       }
     }
   }
   const original=prefab(()=>make(false),()=>make(true),29,186)
   if(!cherry)return original
   // Reuse the original crown anchors and the same planting stream. Only
   // sample-area placements use the second mesh and its private seed.
   function specimen(far){
     const local=rng((t*2600793)|0),wood=0x584038
     const point=(a,b,u)=>pos(a,sub(b,a),u)
     const root=go(point(p,v,.38),t+1.3,.074),fork=go(point(v,head,.52),t-.55,.107)
     const neck=go(point(root,v,.61),t+1.05,.067)
     const shoulder=go(point(v,fork,.38),t+1.66,.05)
     const crown=go(point(fork,head,.47),t+1.64,.065)
     if(far)barkSweep([p,root,v,fork,head],[.423,.305,.263,.208,.157],8,t)
     else barkSweep([p,go(point(p,root,.29),t,.024),root,neck,v,shoulder,fork,crown,head],
       [.446,.364,.313,.252,.267,.224,.203,.171,.162],16,t)
     if(!far)for(let i=0;i<7;i++){
       const angle=i*2.399+t,heel=go(p,angle,.34+.075*sin(i),.245)
       const base=go(root,angle,.127,.1*cos(angle*3))
       const tip=go(p,angle+.08*sin(i),.93+.28*cos(i),.081)
       barkSweep([base,go(point(base,heel,.56),angle,-.035),heel,tip],[.147,.117,.094,.024],7,angle)
     }
     const twigs=new Map()
     // A leader continues through its first elbow. The other shoots emerge
     // from staggered points on the wood rather than an identical radial hub.
     let leader,leaderPhase
     for(const [base,end,r,s] of chain){
       const angle=local()*tau,shift=(local()-.44)*r
       if(r===.181){
         const origin=base===v?point(neck,v,.58+.39*sin(angle)):point(fork,head,.64+.32*sin(angle))
         const A=go(point(origin,end,.27),angle,.091,.102+shift)
         const B=go(point(origin,end,.62),angle+.481,.127,-.073+shift)
         leader=[origin,A,B,end];leaderPhase=angle
       }else if(r===.12){
         const C=go(point(base,end,.35),angle,.117,.038+shift)
         const D=go(point(base,end,.72),angle+.63,.091,-.067+shift)
         const [o,A,B]=leader
         if(far)barkSweep([o,base,end],[.148,.082,.052],5,leaderPhase)
         else barkSweep([o,A,B,base,C,D,end],[.154,.128,.115,.089,.081,.063,.048],9,leaderPhase)
         twigs.set(end,D)
       }else if(r===.175){
         const o=point(fork,head,.72+.26*cos(angle))
         const A=go(point(o,end,.19),angle,.167),B=go(point(o,end,.37),angle+.46,.197)
         const C=go(point(o,end,.62),angle+2.15,.206),D=go(point(o,end,.82),angle+2.94,.169)
         if(far)barkSweep([o,B,end],[.118,.073,.024],4,angle)
         else barkSweep([o,A,B,C,D,end],[.126,.101,.073,.058,.038,.021],8,angle)
       }else{
         const o=point(twigs.get(base),base,.58+.42*cos(angle))
         const A=go(point(o,end,.34),angle,.098,.072+shift),B=go(point(o,end,.71),angle+.84,.072,-.052+shift)
         if(far)barkSweep([base,end],[.044,.015],4,angle)
         else barkSweep([o,A,B,end],[.047,.035,.022,.012],5,angle)
       }
     }
     // Irregular islands of blossoms leave light between the scaffold limbs.
     // Both LODs use the same joints, including the drooping outer forks.
     for(const [q,r,h,c] of heads){
       const phase=local()*tau,arms=5+Math.floor(local()*3)
       for(let i=0;i<arms;i++){
         const angle=phase+i*2.399+(local()-.5)*.61
         const reach=r*(.23+local()*.29),drop=h*(.54-local()*.96)
         const knee=go(q,angle,reach*.55,drop*.38+.13)
         const tip=go(knee,angle+.66*(local()-.5),reach*.52,drop*.62-.13)
         const W=Math.min(1.58,r*(.413+local()*.189)),H=W*(.65+.2*local())
         const tint=mix(c,0xfffaf5,.28+.21*local()),tilt=(local()-.5)*1.81,roll=(local()-.5)*1.1
         const plane=1.57-angle+(local()-.5)*1.31+.37*sin(angle*2.13+phase),bank=roll+.39*cos(i*1.582+phase)
         if(far){
            card(...tip,W*1.21,H*1.17,tint,16,plane,tilt,bank)
            continue
         }
         const bend=go(point(q,knee,.45),angle+1.57,.063*sin(i+phase),.062*cos(phase+i))
         barkSweep([q,bend,knee,tip],[.0145,.011,.0068,.0024],4,angle)
         sakuraSpray(...tip,W,H,tint,16,plane,tilt*.71,bank,knee)
         if(i%3===1)sakuraSpray(...knee,.76*W,.76*H,tint,16,plane+1.24,-tilt*.68,.73*bank+.21,bend)
         for(let j=0;j<3;j++){
           const u=angle+(j===1?-.79:.64)+.56*sin(i+j*5),a=point(knee,tip,.19+j*.38)
           const spur=go(a,u,.142+.10*cos(i+3*j),-.12+.116*sin(i-j))
           stem(a,spur,.0029,wood,12)
           branchCard(spur,.32+.135*(.5+.5*sin(t+u+i)),u,.63*sin(u*4.+j),-.31+.5*sin(i+j),tint)
         }
         if(i%3===0){
           // Five separately cupped petals and pollen at the ends of two forks.
           for(let j=0;j<2;j++){
             const theta=angle+j*2.17,start=go(tip,theta,.078,-.036+.08*j)
             stem(tip,start,.0025,wood,12,true)
             for(let k=0;k<5;k++){
                const phi=theta+k*tau/5,size=.024+.004*sin(phi*3.7)
                floret((s,u)=>{
                  const x=size*(s*cos(phi)-u*.50*sin(phi)),y=size*(s*sin(phi)+u*.5*cos(phi))
                  return go(go(start,theta,x*.33,y),theta+1.571,x,size*(.27*s*s+.22*u*u))
                },tint,0xfffaf2,0xbe6271,7)
             }
             dot(start,.0044,0xeeb25c,8)
           }
         }
       }
     }
   }
   original.specimen=prefab(()=>specimen(false),()=>specimen(true),29,186)
   return original
 }
 // The horizontal branch cutout begins at U=.018 on its midline.
 function branchCard(anchor,w,theta,pitch,roll,c){
   const [x]=axes(-theta,pitch,roll)
   const center=pos(anchor,x,w*.482)
   card(...center,w,w*2/3,c,26,-theta,pitch,roll)
 }
 const sakura=Array.from({length:4},()=>deciduous(1)),
 maples=Array.from({length:3},()=>deciduous(2)),greens=Array.from({length:3},()=>deciduous(0))
// Weeping cherry shoots grow from the same crown skeleton, with a suspended tip.
 function detailShoot(seed,sample=false){
  let r=rng(seed),forks=[],bark=sample?25:12;
  function point(p,u,d,y){return [p[0]+d*cos(u),p[1]+y,p[2]+d*sin(u)]}
  let p=[0,0,0],b=point(p,0,1.5,1.44),knee=point(b,.27,1.54,.29),tip=point(knee,-.106,1.55,-.56);
  for(let j=0;j<12;j++){
   let t=.12+.86*j/11,side=(j%2?1:-1),root=t<.54?pos(b,sub(knee,b),t/.54):pos(knee,sub(tip,knee),(t-.54)/.46),
   u=r()*.72+side*(.421+1.22*r()),joint=point(root,u,.25+.68*r(),-.15-r()*.26);
   forks.push([root,joint,u,1.02+1.06*r(),r()*tau])
  }
  return prefab(()=>{
   if(sample){
     const A=go(pos(p,sub(b,p),.32),1.25,.136,.121)
     const B=go(pos(p,sub(b,p),.68),-.87,.093,-.056)
     const C=go(pos(b,sub(knee,b),.52),1.74,.089,.082)
     const D=go(pos(knee,sub(tip,knee),.47),-1.54,.063,.107)
     barkSweep([p,A,B,b,C,knee,D,tip],[.128,.103,.085,.071,.052,.036,.024,.012],9,seed*.031)
   }else{
     rod(...p,...b,.16,0x47332b,bark,.079,10);
     rod(...b,...knee,.089,0x49322e,bark,.046,9);
     rod(...knee,...tip,.054,0x473530,bark,.019,8);
   }
   const blossom=(o,w,yaw,pitch,seed)=>{
    let [u,v,n]=axes(yaw,pitch,seed);
    const edge=(t,d,h)=>add(o,add(mul(n,h*w),add(mul(u,w*cos(t)*d),mul(v,w*sin(t)*d))));
    let colour=mix(0xf9e7e2,0xf6c4ca,r()*.82);
    for(let j=0;j<5;j++){
     let theta=tau*j/5,k=.17+.26*r(),a=edge(theta-.54,.76,k),b=edge(theta+.56,.8,k),f=edge(theta,1.02,k+.08),c=edge(theta,.32,.035);
     tri(o,a,c,0xe999aa,8);tri(o,c,b,0xf6b8bf,8);tri(c,a,f,colour,8);tri(c,f,b,colour,8)
    }
    tri(edge(0,0,.12),edge(1,.235,.36),edge(4,.22,.37),0xd59d45,8)
   };
   for(let [root,joint,u,l,q] of forks){
    if(sample){
      const start=root[0]<knee[0]?b:knee,end=root[0]<knee[0]?knee:tip
      const first=start===b,frac=clamp((root[0]-start[0])/(end[0]-start[0]))
      const offset=first?[1.74,.089,.082,.52]:[-1.54,.063,.107,.47]
      const amt=Math.min(frac/offset[3],(1-frac)/(1-offset[3]))
      const anchor=go(root,offset[0],offset[1]*amt,offset[2]*amt)
      barkSweep([anchor,go(pos(anchor,sub(joint,anchor),.5),u+1.5,.074,.066),joint],[.013,.009,.004],4,q)
    }else rod(...root,...joint,.019,0x53392a,bark,.007,5);
    let last=joint;
    for(let k=0;k<14;k++){
     let t=(k+1)/14,current=point(joint,u,.31*t*(2.-t)+.042*sin(t*7+q),-l*t);
     stem(last,current,(sample?.0036:.006)*(1.15-.68*t),0x6b4231,7);
     if(sample&&(k===2||k===7||k===12)){
       branchCard(current,.336+.044*sin(q+k),u+(k===7?-1.:.8),.41*sin(q+k),-.89+.31*cos(q+k),0xffe1de)
     }
     if(r()>.19)for(let j=0;j<(r()>.46?2:3);j++){
      let a=j*2.17+q+k*1.8,c=point(current,a,.052+r()*.058,-r()*.036);
      stem(current,c,.0029,0x896146,7,true);blossom(c,(sample?.68:1)*(.027+r()*.021),a+1.42,r()*1.64-.72,q+r())
     }
     last=current
    }
   }
  },()=>{},18,27)
 }
 const trailing=[detailShoot(1435),detailShoot(1372)],specimenTrailing=[detailShoot(1435,true),detailShoot(1372,true)];
 let cherryCount=0;
 function tree(list,x,z,s,angle=a()){
    let b=ground(x,z)
    const selected=pick(list),sample=list===sakura&&(
       (abs(x)<11&&((z>=5&&z<=20)||(z>=69&&z<=78)))||
       (abs(x+55)<15&&abs(z-33)<15))
    const place=sample?selected.specimen:selected
    place(x,b,z,s,angle);
    if(list===sakura&&((abs(x)<11&&z<80)||(x<-41&&abs(z-33)<15))){
     let toward=(x< -41?cherryCount*2.4:x<0?0:pi);
     const shoots=sample?specimenTrailing:trailing;
     shoots[cherryCount%2](x,b+1.44*s,z,s*.92,toward-.47);
     shoots[1-cherryCount%2](x,b+1.53*s,z,s*.76,toward+.83);
     cherryCount++
    }
    block(x,z,.67*s,.67*s,b-.15,b+2.6*s)
 }
 for(let side of [-1,1]){
   for(let z of [5.2,12.5,19.6,53.1,63.1,70.1,77.3])
     tree(sakura,side*(9+R()*.54),z,.93+R()*.31)
   for(let z of [83,93,103,111])tree(sakura,side*(18.9+R()),z,1+R()*.29)
 }
 for(let i=0;i<5;i++)for(let j=0;j<5;j++){
   let x=-12+i*5.86+R()*2.15,z=-11.7+j*5.22+R()*1.76
   if(Math.abs(x-1.7*sin(z*.28))<2||Math.abs(x-3.5)<2&&z>8)continue
   tree(sakura,-55+x,33+z,.91+R()*.359)
 }
 const shrub=prefab(()=>{for(let i=0;i<5;i++){
   let p=go([0,.41,0],i*2.413,.43,.09*sin(i))
   cloud(p,1.04,.82,pick([0x7baf36,0x4a913a,0x53822e]),17)
   for(let j=0;j<4;j++)card(...go(p,a(),.396,.237),.284,.279,pick([0xff5c92,0xf34980,0xff8ca5]),16,a(),R(),a())
 }},()=>cloud([0,.37,0],1.92,.97,0x5d9034,17,true),22,84)
 for(let side of [-1,1])for(let x=7;x<=9;x+=.78)shrub(side*x,ground(side*x,2),2,.83+R()*.21,a())
 for(let i=0;i<5;i++)for(let j=0;j<6;j++){
   let x=-6+i*4.29+R()*2.45,z=-77+j*5.06+R()*2.75
   if(Math.abs(x-4.5)<2.44)continue
   tree(maples,x,z,.94+R()*.31)
 }
 // D9. Interlocking trellis, winding vine trunks, and long racemes.
 const violet=[0x7243b4,0x8c53ba,0xb28dde,0xa972d7,0xb783ee,0xc199e7]
 const racemes=violet.map(c=>{
   let p=[0,.046,0],q=[.093,-1,-.051],make=far=>{
    if(far){
     for(let k=0;k<5;k++){
      let t=k*tau/5,T=t+tau/5,r=go(onStem(p,q,.45),t,.104),s=go(onStem(p,q,.45),T,.104);
      strip(go(p,t,.179),go(p,T,.179),r,s,c,8);
      tri(r,s,q,mix(c,0xf4d2fe,.31),8)
     }
     return
    }
    shoot(p,q,.008,0x517c32,.018,c*.004);
    for(let j=0;j<27;j++){
      let u=j/27,t=j*2.399+.13*sin(c+j*1.75),
       v=go(onStem(p,q,u),c*.004,.018*(1-Math.abs(2*u-1))),
       w=(.074-.046*u)*(.93+.13*cos(j*2.77+c)),
       b=go(v,t,1.09*w,-w*.81),g=mix(c,0xffeefc,.09+u*.4),
       lip=mix(g,0xfffbef,.56);
      stem(v,b,.0029,0x796697,8,true);
      // The cupped standard spreads behind the paired wings and pale eye.
      floret((s,k)=>go(go(b,t,w*(.81*s+.27*k*k),w*(1.22*s-.18*k*k)),t+1.57,w*1.02*k),
       g,mix(g,0xffeeff,.31),lip,8);
      for(let sign of [-1,1]){
        floret((s,k)=>go(go(b,t,w*s*.94,-w*(s*1.43+.32*k*k)),t+1.57,w*(.48*k+.33*sign*s)),
         mix(c,g,.26),g,lip,6)
      }
      tri(b,go(b,t-.32,w*.58,-w*.46),go(b,t+.32,w*.58,-w*.46),0xffefb9,8)
    }
   }
   return prefab(()=>make(false),()=>make(true),12,116)
 })
 const crown=prefab(()=>cloud([0,0,0],1.48,.58,0x61893d,17),()=>cloud([0,0,0],1.48,.58,0x61893d,17,true),22,116)
 const level=z=>ground(59,z)+3.88
 const borderRand=rng(993712)
 for(let s of [-1,1]){
  for(let j=0;j<65;j++){
   let z=109+.4*j,x=59+s*(1.68+borderRand()*.32),y=ground(x,z);
   let v=.36+borderRand()*.39;
   shrub(x,y,z,v,borderRand()*tau)
   if(j%3===0)ell(59+1.24*s,y+.013,z,.31,.27,.39,0x615c56,2,borderRand())
  }
  for(let j=0;j<7;j++){
   let x=59+s*(6.5+borderRand()*3.75),z=110+3.53*j+borderRand(),y=ground(x,z);
   greens[j%3](x,y,z,.83+borderRand()*.25,borderRand()*tau);block(x,z,.61,.61,y-.18,y+3.4)
  }
 }
 for(let i=0;i<=8;i++){
   let z=109+i*3.25,y=level(z)
   for(let s of [-1,1]){
    let x=59+s*2.16,b=ground(x,z)
    box(x,(y+b)/2,z,.18,y-b+.23,.18,0x663e25,12)
    box(x,b+.17,z,.316,.378,.316,0x747673,2)
    box(x,y-.27,z,.217,.065,.22,0x3e382c,13)
    beam(x,y-.73,z,x-s*.73,y-.14,z,.085,.105,0x885934,12)
    block(x,z,.383,.383,b-.12,y+.18)
    if(i%2===1){
      let X=x-s*.41;
      rod(X,y-.65,z,X,y-.09,z,.019,0x4d3524,12);
      ell(X,y-.93,z,.326,.553,.326,0xffcd86,5);
      for(let k of [-1,1])rod(X,y-.93+k*.238-.038,z,X,y-.93+k*.238+.038,z,.12,0x3c261e,1,.123,12);
      glow(X,y-.93,z,1.22,0xffaa5d)
    }
    let p=[x,b-.08,z]
    for(let j=1;j<16;j++){
     let v=go([x,b+(y-b)*j/15,z],.95*j*s,.131)
     rod(...p,...v,.065,0x594533,12,.056,5);p=v
    }
   }
   box(59,y-.12,z,5.62,.208,.172,0x7e5336,1)
   if(i===8)continue
   for(let j=-4;j<=4;j++)beam(59+j*.54,y,z,59+j*.54,level(z+3.25),z+3.25,.092,.108,0x734b31,12)
   for(let j=0;j<5;j++){
     let v=z+j*.65
     box(59,level(v)+.095,v,5.69,.079,.084,0x865e3d,1)
     for(let k=-3;k<4;k++){
       let X=59+k*.74+R()*.27
       crown(X,level(v)+.18,v,1.13,a())
       for(let n=0;n<3;n++){
        let L=X+(R()-.6)*.71,Z=v+R()*.43,s=.615+R()*.764
        pick(racemes)(L,level(Z),Z,s,a())
       }
     }
   }
 }
 // G2. Segmented culms and arching leafy twigs frame a clear walking lane.
 const bamboo=[0x628537,0x7f9947,0x527e3b].map(c=>{
   let top=go([0,9.34,0],a(),.69)
   let make=far=>{
    let p=[0,-.093,0]
    rod(...p,...top,.086,c,12,.037,far?5:8)
    for(let j=1;j<17;j++){
       let v=pos(p,top,j/17)
       if(!far){
        let r=.095-.003*j
        rod(...v,...up(v,.039),r,0x406630,12,r,6)
        rod(...up(v,.041),...up(v,.066),r,0xbcd578,12,r,6)
       }
       if(j<5||far&&j%2)continue
       let t=j*2.399,q=go(v,t,1.05-j*.016,.63),g=go(v,t,.53,.46)
       card(...q,1.52,.81,0x6ea348,17,a(),R()-.5,R()-.5)
       if(far)continue
       stem(v,g,.018,c);stem(g,q,.012,c)
       for(let k=0;k<6;k++){
         let b=go(g,t,.071*k,.032*k),d=t+(k%2?-.86:.86)
         leaf(b,d,.32,.035,.146-k*.062,pick([0x659040,0x759e45,0x88b253]),.081)
       }
    }
   }
   return prefab(()=>make(false),()=>make(true),23,127)
 })
 for(let s of [-1,1])for(let i=0;i<34;i++)for(let j=0;j<3;j++){
   let z=-77+i*.945+R()*.63,x=-22+2*sin((z+61)*.23)+s*(2.12+j*.982+R()*.73),
    h=ground(x,z)
   pick(bamboo)(x,h,z,.76+R()*.59,a());block(x,z,.135,.135,h-.12,h+3)
 }
 // Mixed deciduous windbreak around the outer hills.
 for(let s of [-1,1]){
   for(let j=0;j<38;j++){
     let x=s*(93+R()*6),z=-96+j*6.13+R()*3.2
     if(x>0&&z>-76&&z<-45)continue
     tree(j%7?greens:sakura,x,z,.79+R()*.83)
   }
   for(let j=0;j<30;j++){
     let x=-89+j*6.08+R()*3.6,z=s<0?-98+R()*3:138.5+R()*3
     if(s>0&&Math.abs(x-59)<5)continue
     tree(j%9?greens:sakura,x,z,.89+R()*.81)
   }
 }

}
