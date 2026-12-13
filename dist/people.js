"use strict";
// Indexed garment panels are generated once per actor and resolution. Skin
// shared vertices once, then expand into the scene's interleaved streaming VBO.
const festival=(()=>{
 let enabled=true,talking=0
 const white=0xfffaf6,ink=0x30232c,gold=0xf4bf70,scarlet=0xc72632
 const roles=new Map()
 function proportions(p){
   const child=p.role==='kid',female=p.female
   const id=p.id.startsWith('u')?Number(p.id.slice(1)):0
   const scale=child?[.71,.745,.775][p.variant%3]:female?[.985,.967,.997,.981,.953,.97][p.variant%6]:[1.033,1.055,1.02,1.062,1.048,1.06][p.variant%6]
   return {scale:scale*(id?1+.024*sin(id*2.47):1),head:child?1.24:1+.023*sin(id*1.82),width:(child?1.09:female?1:1.13)*(id?1+.074*cos(id*3.42):1)}
 }
 function tailor(p,lod){
   const {head,width}=proportions(p),kid=p.role==='kid',woman=p.female,miko=p.role==='miko',vendor=p.role==='vendor',j=p.variant%6
   const fine=lod===2,mid=lod>0,K=[7,12,20][lod],R=[5,8,12][lod]
   const cloth=miko?0:woman?[6,5,2,5,6,3][j]:kid?0:(j===1||j===4||j===5?7:3)
   const hue=miko?0xfffdfb:woman?[0xfff4f0,0xe6f8ff,0xffccd7,0xf5f6ff,0xbfdde1,0xe6b4cb][j]:kid?[0xe4a642,0x5bbdb0,0xd75d41,0xf1bd53,0x879cb1,0x76a8a7][j]:[0xbec9e0,0x9e9d92,0xbbd4c9,0xc7a5b4,0xefedf1,0x7f8ab0][j]
   const obi=miko?0xfeefee:[0xb33442,0xb17737,0x564572,0xdd9152,0xda7886,0xf1c57c][j]
   const face=kid?3:miko?0:woman?2:1
   const serial=Number(p.id.slice(1)),site=p.id[0]==='u'
   const portrait=(site||vendor||p.role==='performer'||p.id[0]==='t'||p.id==='g2'||p.id==='g3'||p.id==='m2')&&!kid
   const portraitId=(woman?0:8)+(miko?1:p.role==='performer'?2:vendor?(j*3+3)%8:site?(Math.floor((serial-1)/2)*5+2)%8:(serial+1)%6)
   const mature=portrait&&portraitId%8>=5
   const skintone=[0xfff8f5,0xfff9f9,0xfffcff,0xfff5ef,0xf1e4df,0xffeeeb][j]
   const points=[],ids=[],weights=[],paint=[],tex=[],lips=[]
   // Bones: pelvis, trunk, neck, hair, arms, thighs, shins, feet, forearms.
   function patch(bone,n,m,tile,color,surface,wrap=true){
     const start=points.length/6,P=[]
     for(let y=0;y<=m;y++)for(let x=0;x<=n;x++)P.push(surface(x/n,y/m,y))
     const get=(x,y)=>P[y*(n+1)+x]
     for(let y=0;y<=m;y++)for(let x=0;x<=n;x++){
       const h=get(x,y),a=get(x?x-1:wrap?n-1:0,y),b=get(x<n?x+1:wrap?1:n,y)
       const c=get(x,Math.max(0,y-1)),d=get(x,Math.min(m,y+1))
       let norm=unit(cross(sub(b,a),sub(d,c)))
       if(dot(norm,norm)<.1)norm=[0,1,0]
       points.push(h[0],h[1],h[2],...norm)
       const u=h[3]??x/n,v=h[4]??(1-y/m)
       const pick=tile===-3?0:tile<0?face:tile%4
       const s=tile===-1?u:tile===-2?.3+.044*u:.016+.968*u
       const t=tile===-1?v:tile===-2?.565+.051*v:.016+.968*v
       if(portrait&&tile===-1)tex.push(((portraitId&1)+s)*.5,(((portraitId>>2)&1)+t)*.5)
       else tex.push(((pick&1)+s)*.5,((pick>>1)+t)*.5)
       const mat=tile===-1?(portrait?36+((portraitId>>1)&1)+((portraitId>>2)&2):30):tile===-2?32:tile===-3?33:tile>=4?35:31
       if(tile===-1&&fine&&h[2]>.052){
         const y=scalp+(h[1]-scalp)/head
         const lip=bell(h[0]/.024,(y-1.468)/.009)
         const jaw=(1-smooth(1.455,1.476,y))*(1-smooth(.034,.067,abs(h[0])))
         if(lip+jaw>.002)lips.push(points.length-6,.0014*jaw+.0027*lip)
       }
       const col=h[5]??color
       paint.push((mat<<24)|((col&255)<<16)|(col&65280)|(col>>16&255))
       weights.push(bone,h[6]??bone,h[7]??0)
       if(x<n&&y<m){const i=start+y*(n+1)+x;ids.push(i,i+1,i+n+2,i,i+n+2,i+n+1)}
     }
   }
   // Rounded profiles use height, half-width/depth, centre x/z.
   function panel(b,t,c,rows,N=K,fold=0,neckline=false){
     patch(b,N,rows.length-1,t,c,(u,v,i)=>{
       const [y,w,d,x=0,z=0,to=b,blend=0]=rows[i]
       const a=(u-.5)*tau,pleat=fold*(1-v*.68)*(.59*cos(a*10)+.38*sin(a*14+.66*v)+.18*cos(a*20))
       const across=x+(w+pleat)*sin(a)
       let depth=z+(d+pleat)*cos(a)
       if(neckline&&cos(a)>0){
         // Fold the centre front back into the robe below the two lapels.
         // Keep a clearance even where a low-detail torso spans the opening.
         const opening=mix(.042,.077,smooth(1.238,1.35,y))
         const inset=(1-smooth(opening,opening+.038,abs(across)))*smooth(1.225,1.29,y)
         depth-=.043*inset*smooth(.06,.55,cos(a))
       }
       return [across,y,depth,u,1-v,undefined,to,blend]
     })
   }
   function oval(b,t,c,x,y,z,w,h,d,n=R,rings=Math.max(3,n>>1),tilt=0){
     patch(b,n,rings,t,c,(u,v)=>{
       const angle=(u-.5)*tau,a=(v-.5)*3.105,dx=w*sin(angle)*cos(a),dy=h*sin(a)
       return [x+dx*cos(tilt)-dy*sin(tilt),y+dy*cos(tilt)+dx*sin(tilt),z+d*cos(angle)*cos(a)]
     })
   }
   function band(b,t,c,centers,span,depth=.004){
     patch(b,4,centers.length-1,t,c,(u,v,i)=>{
       const [x,y,z]=centers[i],off=(u-.5)*span
       return [x+off,y,z+depth*sin(pi*u),t>=2?.36+.13*u:u,1-v]
     },false)
   }
   const scalp=1.55,HP=y=>scalp+(y-scalp)*head
   // Orthographic skin UVs on a profiled skull. Taper the jaw, raise the
   // nose bridge, round both cheeks, inset eye sockets and crown the lips.
   const shape=[[1.427,.018,.023,.040],[1.44,.045,.052,.017],[1.47,.064,.076,.004],[1.503,.074,.084,0],[1.545,.079,.086,-.003],[1.586,.080,.089,-.006],[1.626,.068,.075,-.009],[1.657,.039,.048,-.009],[1.67,.003,.004,-.009]]
   const profile=y=>{let i=1;while(i<shape.length-1&&y>shape[i][0])i++
     let a=shape[i-1],b=shape[i],f=clamp((y-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)]}
   const sq=n=>n*n,bell=(x,y)=>Math.exp(-sq(x)-sq(y))
   patch(2,[10,22,54][lod],[8,16,38][lod],-1,skintone,(u,v)=>{
     const a=(u-.5)*tau,y=1.427+.243*v,[w,d,z]=profile(y),x=sin(a)*w*(kid?1.05:woman?.99:1.034)
     const front=Math.max(0,cos(a)),ax=abs(x)
     let sculpt=.019*bell(x/.012,(y-1.503)/.015)+.011*bell(x/.009,(y-1.53)/.028)
         +.005*bell((ax-.012)/.005,(y-1.5)/.008)-.006*bell((ax-.031)/.017,(y-1.542)/.010)
         +.004*bell((ax-.037)/.021,(y-1.521)/.016)+.004*bell(x/.022,(y-1.475)/.006)
         +.004*bell((ax-.034)/.024,(y-1.56)/.008)+.003*bell(x/.022,(y-1.447)/.010)
     if(portrait){
       const eye=[.472,.468,.455,.456][portraitId>>2]
       const U=.511+x*4.42*(.53+.47*smooth(-.14,.41,cos(a)))
       return [x*head*(1+.043*sin(serial*3.946)),HP(y),(z+d*cos(a)+sculpt*front)*head,U,cos(a)<0?.59:clamp(eye-(y-1.542)*4.38,.05,.946)]
     }
     const U=[.513,.52,.51,.521][face]+x*3.39*(.54+.46*smooth(-.16,.36,cos(a)))
     const V=[.89,.89,.91,.895][face]-(y-1.427)*[3.56,3.65,3.71,3.51][face]
     return [x*head,HP(y),(z+d*cos(a)+sculpt*front)*head,U,cos(a)<0?.59:clamp(V,.075,.855)]
   })
   for(const s of [-1,1])if(mid)oval(2,-2,skintone,s*.078*head,HP(1.519),-.001,.014*head,.027*head,.015*head,8)
   if(woman||!kid){
     const throat=[
       [1.245,.014,.122],[1.265,.03,.117],[1.3,.051,.094],[1.338,.065,.073],[1.366,.066,.057],
       [1.383,.060,.051],[1.393,.049,.045],[1.408,.041,.043],[1.43,.041,.046],[1.455,.04,.05],[1.477,.034,.05]]
     patch(1,mid?24:10,throat.length-1,-2,skintone,(u,v,i)=>{
       const [y,w,z]=throat[i],a=tau*(u-.5)
       const phi=sin(a),h=cos(a)
       const back=mix(.012,.043,smooth(1.335,1.407,y))
       const wedge=1-smooth(1.336,1.4,y)
       const depth=h>0?z*mix(h,1.-.16*phi*phi,wedge*smooth(0,.21,h)):back*h
       const blend=smooth(1.41,1.477,y)
       return [w*phi,y,depth+.003*blend,u,1-v,undefined,2,blend]
     })
   }else panel(1,-2,skintone,[[1.31,.068,.058],[1.381,.046,.044],[1.435,.041,.042,0,.004,2,.45],[1.478,.039,.04,0,.012,2,1]],R)
   // Fitted crown with a swept hairline and temples, then ribbons following
   // the contour of the scalp. Side and back views keep a real silhouette.
   const hair=mature?0xfff6f1:woman?0xeaddd8:0xb9b0af
   patch(2,[10,22,48][lod],mid?13:5,-3,hair,(u,v)=>{
     const a=(u-.5)*tau,s=cos(a),x=sin(a),rim=1.425+.185*smooth(-.37,.99,s)
     const part=.19*sin(3*j+serial*.49)-.08
     const temple=(.009*cos(4*a+j)+.003*cos(9*a+serial))*smooth(.35,1,s)
     const bottom=rim+(woman?.013:.001)*Math.max(0,s)-temple-.007*bell((a-part)/.12,0)
     let angle=mix(Math.asin(clamp((bottom-1.551)/.132,-.97,.93)),1.56,v)
     const wave=(.0019*cos(a*12+v*5)+.0011*sin(23*a-v*4))*(mid?1:0)
     return [head*(.09+wave)*(kid?1.09:1)*x*cos(angle),HP(1.551+(.132+wave)*sin(angle)),head*(-.011+(.111+wave)*s*cos(angle)),u+.043*sin(a*2)*sin(v*pi),v]
   })
   if(mid&&woman){
     // Sweep each side of the part in overlapping locks. Very thin isolated
     // triangles flicker across the forehead when the handheld tier scales down.
     const parting=.145*sin(3*j+serial*.49)-.05
     for(const side of [-1,1]){
       const shift=side*(.025*sin(serial*.7+j))
       patch(2,fine?20:10,fine?14:7,-3,hair,(u,t)=>{
         const drift=.025*sin(u*10+j)*sin(pi*u)
         const a=parting+side*(.019+u*1.38+t*(.13+.22*u)+drift)
         const lock=(miko?.013:.019)+shift
         const edge=1.618+.007*sin(u*6.8+serial*2)-.134*u*u-
             lock*sin(u*pi)-.01*(1-smooth(.0,.17,u))
         const bottom=Math.asin(clamp((edge-1.551)/.133,-.89,.9))
         const tilt=mix(bottom,1.47,t)
         const r=.0036*sin(pi*u)+.00085*cos(u*39+t*3)
         return [head*(.092+r)*sin(a)*cos(tilt),HP(1.551+(.134+r)*sin(tilt)),
           head*(-.011+(.113+r)*cos(a)*cos(tilt)),.06+.76*u+.045*t,t]
       },false)
     }
   }
   if(woman){
     if(miko){
       panel(3,-3,hair,[[.85,.012,.015,0,-.186],[.9,.047,.029,0,-.19],[1.025,.051,.036,.005,-.18],[1.27,.052,.042,0,-.155],[1.393,.043,.032,0,-.118],[1.45,.037,.036,0,-.1],[1.54,.063,.054,0,-.068]],R,.004)
       panel(2,0,white,[[1.352,.049,.05,0,-.132],[1.403,.048,.045,0,-.119],[1.432,.043,.042,0,-.107]],R)
       for(const s of [-1,1])oval(2,1,white,s*.047,1.431,-.136,.057,.023,.014,8,4,s*.32)
     }else{
       const side=site?.032*sin(serial*1.8):.009
       const lift=site?.075*cos(serial*1.72):0
       oval(2,-3,hair,side,1.598+lift,-.109,.069,.063,.062)
       if(site&&serial%3===1)panel(3,-3,hair,[[1.094,.032,.018,0,-.159],[1.236,.052,.032,.005,-.15],[1.433,.047,.037,0,-.112],[1.52,.06,.046,0,-.07]],R,.003)
       oval(2,-3,hair,0,1.5,-.089,.07,.054,.045)
     }
     for(const s of [-1,1]){
       if(fine)for(let h=1;h<5;h++){
         const offset=.0017*h
         panel(2,-3,hair,[[1.435-.022*sin(7*h+j),.0006,.0006,s*(.08+offset),.029+.003*h],
           [1.481,.0011,.0013,s*(.077+offset),.043+.003*cos(h)],
           [1.549,.002,.003,s*(.074+offset),.046],
           [1.59,.003,.004,s*(.069+offset),.044],
           [1.625,.004,.006,s*(.036+offset),.057]],5)
       }
       if(mid)panel(2,-3,hair,[[1.417,.002,.002,s*.078,.041],[1.48,.006,.007,s*.08,.039],[1.552,.011,.014,s*.076,.033],[1.607,.012,.018,s*.062,.039],[1.637,.019,.014,s*.04,.04]],6)
     }
     if(mid)for(let a=0;a<5;a++){
       let q=a*tau/5
       oval(2,0,miko?white:obi,.088+.006*sin(q),1.551+.0165*cos(q),-.034+.017*sin(q),.01,.013,.013,6,4)
     }
     oval(2,0,gold,.098,1.55,-.034,.01,.011,.011,6)
   }
   if(mid&&!woman){
     // A continuous swept fringe keeps the silhouette stable at handheld resolution.
     patch(2,fine?32:15,fine?10:6,-3,hair,(u,t)=>{
       const a=(u-.5)*2.65+.28*(1-t)*cos(serial+j)
       const wave=.043*cos(18*u+serial)*sin(pi*u)+.019*cos(44*u-j)
       const root=.526-.4*sq(a)+.065*cos(3.1*a+j)+wave
       const angle=mix(root,1.45,t)
       const depth=.002*sin(29*u+3*t)+.001*cos(40*u)
       return [head*(.092+depth)*sin(a)*cos(angle),
          HP(1.551+.135*sin(angle)),head*(-.01+(.112+depth)*cos(a)*cos(angle)),
          .05+.87*u+.062*t,t]
     },false)
   }
   const jacket=cloth
   const border=miko?0xa12732:woman?0xfff2dc:kid?0xfdf2d8:0x343349
   panel(1,jacket,hue,[[.79,.162*width,.112,0,-.004,0,1],[.89,.151*width,.114,0,-.003,0,.84],[.995,.138*width,.102,0,.002,0,.46],[1.084,.146*width,.111],[1.153,.165*width,.122,0,.007],[1.228,.177*width,.126,0,.004],[1.297,.187*width,.099],[1.342,.181*width,.078],[1.37,.112,.057],[1.378,.048,.039]],fine?36:mid?22:12,.004,woman||!kid)
   if(woman||!kid){
     for(const s of [-1,1]){
       // Raise one lapel over the other; continue the inner fold under the obi.
       let raw=[[.041*s,1.396,-.041],[.064*s,1.394,-.004],[.071*s,1.372,.059],
         [.072*s,1.342,.083],[.053*s,1.301,.107],[.026*s,1.262,.129],
         [-.012*s,1.213,.143],[-.067*s,1.155,.133],[-.09*s,1.091,.102],[-.1*s,1.053,.089]]
       raw=raw.map(([x,y,z],i)=>[x,y,z+(s<0?.008:0)*smooth(2,5,i)])
       band(1,0,border,raw,.054)
       band(1,jacket,miko?white:hue,raw.map(([x,y,z])=>[x+s*.008,y,z+.0045]),.052,.003)
       if(fine)band(1,0,miko?0xf3e4d7:border,raw.map(([x,y,z])=>[x+s*.029,y,z+.008]),.002,.0005)
     }

   }else panel(1,0,white,[[1.36,.087,.08],[1.384,.085,.08],[1.399,.069,.066]],K)
   // The wrap, obi knot, apron and skirt are independent layers. The hem follows
   // the two shins with progressively weaker influence towards the waist.
   if(woman){
     const rim=miko?.271:.178,da=miko?.225:.16,fold=miko?.023:.004
     const tile=miko?1:cloth,base=miko?0xffe5f0:hue
     patch(0,miko?[14,32,64][lod]:K,mid?9:5,tile,base,(u,f)=>{
       let a=tau*(u-.5),g=1-f,bias=miko?-.016*sin(3*a)*g:.008*sin(4*a+f)
       let dr=g*(fold*(.71*cos(12*a+.17*f)+.35*sin(20*a+.15*f)) + bias)
       let x=sin(a)*(.144+(rim-.144)*g+.012*sin(f*pi)+dr)
       let z=cos(a)*(.109+(da-.109)*g+dr)
       return [x,.089+.903*f+.007*sin(8*a)*g,z,u,1-f,undefined,x>0?10:11,g*g*(miko?.48:.61)]
     })
     panel(0,miko?1:0,obi,[[.896,.159,.126],[.919,.162,.127],[.98,.161,.124],[1.034,.158,.122],[1.069,.162,.125]],K)
     if(mid){
       for(const h of [.919,.987,1.052])panel(0,0,h===.987?gold:obi,[[h,.163,.13],[h+.009,.163,.13]],K)
       oval(0,0,gold,0,.99,.13,.022,.015,.01,9)
     }
     const zb=miko?.142:-.142
     for(let s of [-1,1]){
       oval(0,miko?1:0,obi,s*(miko?.042:.075),.992,zb,miko?.043:.079,miko?.023:.075,miko?.022:.039,R,5,s*.26)
       if(mid)band(0,miko?1:0,obi,[[s*.064,.812,zb],[s*.056,.88,zb*1.11],[s*.011,.984,zb*1.14]],miko?.026:.077)
     }
     oval(0,miko?1:0,obi,0,.99,zb*1.11,.031,.039,.025,R)
   }
   if(vendor){
     const waist=woman?1.06:.974
     patch(0,K,5,3,0xbfc6bc,(u,v)=>{
       let a=(u-.5)*2.55
       return [sin(a)*(.211-.024*v),.54+v*(waist-.54),cos(a)*(.19-.05*v),u,1-v]
     },false)
     panel(0,0,0xeee1cb,[[waist-.025,.187,.144],[waist+.01,.187,.144]],K)
     if(mid)band(0,0,0xf1ebe5,[[-.029,.642,.189],[-.029,.648,.189]],.153)
   }
   for(const s of [1,-1]){
     const i=s>0?0:1,arm=4+i,leg=6+i,shin=8+i,foot=10+i,hand=12+i
     const sx=s*.202*width,ax=s*.237*width
     const lower=woman?1.011:.966
     // Deep rectangular furisode drape with an arm slot. The upper arm swings
     // at the shoulder while a separately weighted cuff rotates at the elbow.
     panel(arm,jacket,hue,[[lower-.039,.071,.078,ax,.033,hand,.72],[lower+.028,.088,.088,ax,.012,hand,.24],[1.125,.079,.083,ax-s*.007,-.005],[1.18,.078,.082,sx+s*.018,-.003],[1.24,.075,.085,sx+s*.008,0],[1.265,.074,.087,sx,.003],[1.31,.07,.076,sx*.91,0],[1.332,.057,.067,sx*.865,0],[1.35,.042,.054,sx*.74,0],[1.356,.012,.011,sx*.66,0]],fine?20:R,.0045)
     if(woman){
       patch(arm,fine?24:mid?14:6,mid?10:6,jacket,hue,(u,v)=>{
         const a=tau*(u-.5),z=.023+.003*cos(a)
         const fold=.0075*sin(7*a+v*2.1)+.003*cos(a*11-4*v)
         const bottom=.025*sq(cos(a))+.018*cos(a)+.011*cos(4*a)
         const x=ax-s*.023*v+(.066+fold)*sin(a)*(.45+.55*v)
         return [x,.682+.465*v+bottom*(1-v),z+(.121-.058*v+fold)*cos(a),u,1-v,undefined,hand,(1-v)*.425]
       })
     }
     const hx=ax+s*.018
     panel(hand,jacket,hue,[[.803,.053,.057,hx,.071],[.887,.061,.06,hx,.049],[1.007,.071,.077,ax,.028],[1.05,.051,.061,ax,.016]],R)
     panel(hand,0,border,[[.791,.054,.056,hx,.072],[.811,.055,.06,hx,.071]],R)
     panel(hand,-2,skintone,[[.687,.011,.021,hx,.096],[.71,.018,.033,hx,.093],[.746,.019,.034,hx,.09],[.767,.017,.029,hx,.085],[.811,.019,.027,hx,.073]],mid?9:5)
     if(fine){
       for(let k=0;k<4;k++)oval(hand,-2,skintone,hx-s*.006,.68+.006*abs(k-2),.069+k*.017,.007,.034-.005*abs(k-2),.0079,8,5,s*.24)
       oval(hand,-2,skintone,hx-s*.015,.736,.121,.011,.034,.012,7,4,-s*.33)
     }
     if(!woman){
       const x=.089*s,denim=kid?0x463e40:0x393341
       panel(leg,0,denim,[[.065,.056,.067,x,0,shin,1],[.13,.062,.073,x,0,shin,1],[.255,.063,.075,x,0,shin,.95],[.444,.068,.074,x,.004,shin,.58],[.497,.069,.082,x,.006,shin,.11],[.661,.078,.092,x],[.814,.087,.096,x],[.887,.085,.091,x]],R,.003)
     }
     panel(foot,0,0xfff8ef,[[.035,.032,.048,s*.09,.003],[.134,.035,.049,s*.09,0],[.243,.041,.044,s*.09,0,shin,1]],R)
     panel(foot,0,0x493530,[[.002,.044,.107,s*.09,.045],[.024,.049,.12,s*.09,.045],[.033,.05,.118,s*.09,.045]],R)
     oval(foot,0,white,s*.09,.048,.048,.046,.03,.109,R)
     if(mid)oval(foot,0,miko?scarlet:ink,s*.09,.063,.075,.05,.021,.031,8)
   }
   return {lips,xyz:new Float32Array(points),idx:new Uint32Array(ids),bind:new Float32Array(weights),color:new Uint32Array(paint),uv:new Float32Array(tex),out:new Float32Array(points.length)}
 }
 // Column bases plus translation. Apply child transforms in bind coordinates.
 function joint(parent,x,y,z,ax=0,ay=0,az=0,dx=0,dy=0,dz=0){
   const [a,b,c]=axes(ay,ax,az)
   const local=[...a,...b,...c,x+dx-a[0]*x-b[0]*y-c[0]*z,y+dy-a[1]*x-b[1]*y-c[1]*z,z+dz-a[2]*x-b[2]*y-c[2]*z]
   if(!parent)return local
   const out=[]
   for(let j=0;j<=9;j+=3)for(let k=0;k<3;k++)
     out[j+k]=parent[k]*local[j]+parent[3+k]*local[j+1]+parent[6+k]*local[j+2]+(j===9?parent[k+9]:0)
   return out
 }
 function position(m,x,y,z){return [0,1,2].map(i=>m[i]*x+m[i+3]*y+m[i+6]*z+m[i+9])}
 function pose(p,t,night){
   const {scale,width}=proportions(p)
   const active=p.id===hanamiChat.id,kid=p.role==='kid',vendor=p.role==='vendor'
   const a=p.phase,walking=clamp(p.speed/.62),v=sin(a)*walking,w=cos(a)*walking
   const breath=sin(t*2.53+p.variant*2)*.003,lean=p.bow*(active?.235:.41)
   const dance=p.id==='f1'&&!active,drum=p.id==='f2'&&!active,q=p.perform||0
   const m=[],base=joint(null,0,0,0,0,p.yaw,0,p.x,p.y,p.z)
   for(let i=0;i<9;i++)base[i]*=scale
   m[0]=joint(base,0,.896,0,0,.094*v,0,.016*w,breath-.022*abs(v),0)
   m[1]=joint(m[0],0,.954,0,lean+.028*walking,-.164*v,-.023*w,0,breath,0)
   if(dance)m[1]=joint(m[1],0,.914,0,.09*cos(2.3*q),.16*sin(q*1.8),.127*cos(q*1.56),.046*sin(q*1.56))
   m[2]=joint(m[1],0,1.41,0,.038+p.bow*.075+(active?.023*sin(5*t):.01*cos(t*1.72))-(kid&&active?.22:0),p.look,.021*sin(t*1.2+p.variant))
   m[3]=joint(m[2],0,1.427,-.103,-.066*sin(t*1.7)-.09*v+lean*.6,0,.072*w)
   for(let i=0;i<2;i++){
     const s=i?-1:1,holding=night&&i===1,g=i===0?p.gesture:0,folded=p.role==='miko'&&!night
     const present=active&&!kid?.085*(sin(4.7*t)+1):0
     const armSwing=holding?-.22+.08*v:folded?-.16:.225*s*v-.05
     m[4+i]=joint(m[1],s*.172*width,1.305,0,armSwing-g*.51-(vendor?.11:0),0,s*(holding?.235:.009+.033*sin(t*.93+p.variant)+g*.35))
     m[12+i]=joint(m[4+i],s*.244*width,1.009,.019,holding?-.98:(folded?-.54:-.085)-g*1.58-present-(vendor?.49:0),0,-s*(folded?.88:.09))
     if(dance){
       const rise=sin(2.17*q+i*2.1)
       m[4+i]=joint(m[1],s*.172*width,1.305,0,-.61-.38*cos(q*2.17),0,s*(1.245+.63*rise))
       m[12+i]=joint(m[4+i],s*.244*width,1.009,.019,-.62+.26*cos(q*2.17),0,s*.31)
     }
     if(drum){
       const strike=percussion(q,i)
       m[4+i]=joint(m[1],s*.172*width,1.305,0,-1.11+.86*strike,0,s*.013)
       m[12+i]=joint(m[4+i],s*.244*width,1.009,.019,-1.01+.16*strike,0,-s*.25)
     }
     // Solve a two-link sagittal chain for a foot anchored during stance.
     // The swing foot has a shorter return interval and lifts over the ground.
     const phase=(a/tau+i*.5)%1,travel=phase<.55?.275-phase:(-.275+.55*smooth(.55,1,phase))
     const swing=phase<.55?0:sin((phase-.55)/.45*pi)
     const stepZ=travel*walking*(kid?1.1:1),lift=swing*walking*.102
     const span=.805-lift-.031*walking
     const bend=Math.acos(clamp(hyp(span,stepZ)/.824,.01,1))
     const angle=Math.atan2(stepZ,span)
     m[6+i]=joint(base,s*.089,.874,0,-angle-bend,0,0,.015*w,-.02*walking,0)
     m[8+i]=joint(m[6+i],s*.089,.464,0,bend*2)
     m[10+i]=joint(base,s*.09,.045,0,.22*lift,0,0,0,lift,stepZ)
   }
   return m
 }
 function stream(mesh,bones,speech){
   const {xyz,idx,bind,color,uv,out}=mesh
   for(let i=0,j=0;i<xyz.length;i+=6,j+=3){
     const a=bones[bind[j]],b=bones[bind[j+1]],w=bind[j+2]
     for(let k=0;k<3;k++){
       const l=a[k]+(b[k]-a[k])*w,m=a[k+3]+(b[k+3]-a[k+3])*w,n=a[k+6]+(b[k+6]-a[k+6])*w
       out[i+k]=l*xyz[i]+m*xyz[i+1]+n*xyz[i+2]+a[9+k]+(b[9+k]-a[9+k])*w
       out[i+3+k]=l*xyz[i+3]+m*xyz[i+4]+n*xyz[i+5]
     }
   }
   if(speech>0){
     const head=bones[2]
     for(let j=0;j<mesh.lips.length;j+=2){
       const q=mesh.lips[j],shift=mesh.lips[j+1]*speech
       for(let k=0;k<3;k++)out[q+k]-=head[k+3]*shift
     }
   }
   const size=live.size+idx.length*9
   if(size>live.a.length){
     const buf=new Float32Array(Math.max(live.a.length*2,size+9000));buf.set(live.a);live.a=buf;live.u=new Uint32Array(buf.buffer)
   }
   const f=live.a,bits=live.u
   let pos=live.size
   for(let k=0;k<idx.length;k++){
     const j=idx[k],q=j*6
     f[pos]=out[q];f[pos+1]=out[q+1];f[pos+2]=out[q+2];f[pos+3]=out[q+3];f[pos+4]=out[q+4];f[pos+5]=out[q+5]
     f[pos+6]=uv[2*j];f[pos+7]=uv[2*j+1];bits[pos+8]=color[j];pos+=9
   }
   live.size=pos
 }
 function carry(p,bones,time,lod){
   const {width,scale}=proportions(p)
   // A suspended paper lantern hangs vertically even as the elbow rotates.
   const [x,y,z]=position(bones[13],-.237*width-.018,.706,.095)
   const swing=.034*sin(p.phase+.65)*p.speed+.007*sin(time*2+p.variant)
   const X=x+sin(p.yaw)*swing,Z=z+cos(p.yaw)*swing
   const h=y-.284*scale,r=.103*scale,color=p.role==='miko'?0xffbf79:p.female?0xff9251:0xffbc78
   let n=lod?16:8
   for(let s of [-1,1]){
     rod(x,y,z,X+s*cos(p.yaw)*r*.7,h+r*1.14,Z-s*sin(p.yaw)*r*.7,.005,ink,0,.004,5)
   }
   // A continuous lantern shell without overlapping caps inside the paper.
   const rows=lod?10:5
   for(let i=0;i<rows;i++){
     const profile=f=>.655+.345*Math.pow(Math.max(0,sin(f*pi)),.6)
     let v=i/rows,w=(i+1)/rows
     for(let j=0;j<n;j++){
       let a=tau*j/n,b=tau*(j+1)/n
       const at=(a,k)=>[X+r*profile(k)*sin(a),h+r*2.26*(k-.5),Z+r*profile(k)*cos(a)]
       quad(live,at(a,v),at(b,v),at(b,w),at(a,w),[sin((a+b)/2),0,cos((a+b)/2)],color,40,1,10/rows)
     }
   }
   for(let s of [-1,1])rod(X,h+r*1.09*s,Z,X,h+r*1.28*s,Z,r*.71,0x411e18,0,r*.69,n)
   rod(X,h-1.3*r,Z,X,h-1.98*r,Z,.008,scarlet,0,.014,5)
   glow(X,h,Z,.48,0xff9246);lights[lights.length-1].portable=true
   p.lantern=[X,h,Z]
 }
 function instruments(p,m,t,level,night){
   if(p.role!=='performer')return
   const playing=hanamiChat.id!==p.id,q=p.perform||0,hand=i=>position(m[12+i],(i?-1:1)*(.243*proportions(p).width+.018),.707,.094)
   if(p.id==='f1'&&playing){
     const anchor=hand(0),open=1.164+.22*sin(q*2.8)
     const A=axes(p.yaw+.32*sin(q*2),.34*sin(q*2.5),-.43+.87*sin(1.59*q))
     const point=(a,r,z=0)=>add(anchor,add(mul(A[0],sin(a)*r),add(mul(A[1],cos(a)*r),mul(A[2],z))))
     const sections=level?22:12
     for(let i=0;i<sections;i++){
       const a=mix(-open,open,i/sections),b=mix(-open,open,(i+1)/sections)
       const row=(angle,r,h)=>point(angle,r,h%2?.009:0)
       for(const [inner,outer,dye] of [[.09,.242,i%2?0xd0393c:0xae222d],[.242,.253,gold],[.253,.28,i%2?0xffe8bb:0xf9c696]]){
         const a0=row(a,inner,i),a1=row(a,outer,i),b0=row(b,inner,i+1),b1=row(b,outer,i+1)
         quad(live,a0,a1,b1,b0,unit(cross(sub(a1,a0),sub(b1,a0))),dye,6)
       }
       if(i%2===0)rod(...anchor,...row(a,.246,i),.0024,gold,0,.0015,4)
       if(level&&i%4===1)ell(...point(a,.202,.012),.024,.024,.022,0xffdda1,0)
     }
     rod(...anchor,...point(open,.282),.004,gold,0,.003,5)
   }
   if(p.id==='f2'){
     const x=p.x,z=p.z+.554,y=p.y
     const N=level?24:12
     for(let s of [-1,1]){
       beam(x+s*.283,y,z-.17,x-s*.23,y+.58,z-.17,.077,.087,ink,1)
       beam(x+s*.283,y,z+.17,x-s*.23,y+.58,z+.17,.077,.087,ink,1)
     }
     for(let [a,b,r,r2,c,mat] of [[.382,.431,.309,.31,0xe4c99e,6],[.431,.71,.296,.36,0x8d3923,12],[.71,1.002,.36,.295,0x8d3923,12],[.938,.971,.319,.319,0x271e1b,0],[.975,1.045,.309,.311,0xdcb98d,6],[1.046,1.05,.28,.28,0xf1d8b3,6]]){
       rod(x,y+a,z,x,y+b,z,r,c,mat,r2,N)
     }
     if(level)for(let k=0;k<24;k++){
       const a=tau*k/24
       ell(x+.313*sin(a),y+1.001,z+.313*cos(a),.028,.026,.027,0x4b3025,13)
     }
     if(playing)for(let i=0;i<2;i++){
       const a=hand(i),lift=1-percussion(q,i),s=i?-1:1
       const tip=[x+s*.132,y+1.064+lift*.57,z-.078-lift*.05]
       rod(...a,...tip,.014,0xe1b179,1,.012,8)
       ell(...tip,.028,.028,.028,0xeac08d,0)
     }
   }
   if(playing&&night){
     const x=p.x+(p.id==='f1'?-.85:.85),z=p.z+.12
     const holder=m.slice()
     holder[13]=joint(null,0,0,0,0,0,0,x+.26,p.y-.20,z-.09)
     carry(p,holder,t,level)
     rod(x,p.y,z,x,p.y+.098,z,.124,ink,1,.09,10)
   }
 }
 function percussion(t,side){
   const f=t/.86-side*.5
   return Math.pow(.5+.5*cos(tau*f),3.4)
 }
 function draw(t){
   if(!enabled)return
   const night=hour>=18||hour<5.5
   for(const p of hanamiCrowd.people){
     p.lantern=null
     p.contact=null
     let d=hyp(p.x-worldEye[0],p.z-worldEye[2],p.y-worldEye[1])
     if(d>[21,24,32,43][quality])continue
     let level=d<(quality===0?3.1:5.4)||hanamiChat.id===p.id?2:d<(quality<2?10:16)?1:0
     let meshes=roles.get(p.id)
     if(!meshes){meshes=[];roles.set(p.id,meshes)}
     const mesh=meshes[level]??=tailor(p,level)
     const bones=pose(p,t,night)
     if(d<20){
       const size=proportions(p).scale
       // Transform the centres of the sandals with the same joints used by the mesh.
       p.contact=[...position(bones[10],.09,.003,.044),1/size,
         ...position(bones[11],-.09,.003,.044),1/size,
         sin(p.yaw),cos(p.yaw),1-smooth(15,20,d),d]
     }
     if(hanamiChat.id===p.id){
       if(p.line!==hanamiChat.line){
         p.line=hanamiChat.line
         p.voice=t
       }
       const dt=t-p.voice
       const active=1-smooth(.108*p.line.length,.108*p.line.length+.32,dt)
       stream(mesh,bones,active*clamp(.29+.35*sin(21*dt)+.4*cos(33*dt)+.28*sin(11*dt)))
     }else{p.line=null;stream(mesh,bones,0)}
     instruments(p,bones,t,level,night)
     if(night&&(p.role!=='performer'||p.id===hanamiChat.id))carry(p,bones,t,level)
   }
 }
 function init(){
   hanamiCrowd.init()
   dynamic(draw)
   const check=$('showPeople')
   enabled=check.checked=new URLSearchParams(location.search).get('people')!=='0'
   check.onchange=()=>{
     enabled=check.checked
     if(!enabled)for(const p of hanamiCrowd.people)p.lantern=null
   }
 }
 // Match the walk camera's eye line, easing towards a short portrait lens.
 // The player stays where the conversation began.
 function advance(dt,t){
   const id=hanamiChat.id
   if(enabled){hanamiCrowd.step(dt,t,id);const performer=hanamiCrowd.people.find(p=>p.id==='f2');if(performer&&id!==performer.id)soundscape.taiko(performer,worldEye)}
   if(!id){talking=0;return control(dt)}
   const p=hanamiCrowd.people.find(p=>p.id===id)
   const dx=player.x-p.x,dz=player.z-p.z,d=Math.max(.001,hyp(dx,dz)),yaw=Math.atan2(dx,dz)
   const scale=proportions(p).scale,face=p.y+1.548*scale,vertical=innerHeight>innerWidth
   talking=Math.min(1,talking+dt*3.6)
   const blend=smooth(0,1,talking),height=mix(viewHeight,face+.023,blend)
   const distance=Math.max(.94,d)
   const endFov=2*Math.atan((vertical?.575:.397)*scale/distance)*180/pi
   const pitch=Math.atan2(face-height,distance)-(vertical?.245:.235)*endFov*pi/180
   const bias=vertical?0:.072*endFov*pi/180
   const turn=yaw-bias-player.yaw
   const l=mix(d,distance,blend)
   return {p:[p.x+l*sin(yaw),height,p.z+l*cos(yaw)],yaw:player.yaw+Math.atan2(sin(turn),cos(turn))*blend,pitch:mix(player.pitch,pitch,blend),fov:mix(fov,endFov,blend)}
 }
 return {init,advance,get visible(){return enabled}}
})()
