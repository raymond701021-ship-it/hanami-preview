"use strict";
// Indexed garment panels are generated once per actor and resolution. Skin
// shared vertices once, then expand into the scene's interleaved streaming VBO.
const festival=(()=>{
 // A persistent, unique UV cell for each guest. m1 has a dedicated full sheet.
 const portraitRows=[
   ['u1','u21','u25','u11','u7','u39','u41','u43','u2','u8','u24','u34','u4','u38','u44','u16'],
   ['m2','g3','u5','u15','u23','f1','u33','u35','t1','t2','t3','f2','v4','u14','u22','u40'],
   ['g1','g2','v1','v3','v5','u31','u37','u9','v2','v6','u10','u12','u18','u30','u32','u42'],
   ['u3','u13','u17','u19','u27','u29','u45',null,'u6','u20','u26','u28','u36','k1','k2','k3']
 ]
 const identity=new Map(portraitRows.flatMap((row,i)=>row.map((id,j)=>[id,i*16+j])))
 identity.set('m1',64)
 let enabled=true,talking=0
 const white=0xfffaf6,ink=0x30232c,gold=0xf4bf70,scarlet=0xc72632
 const roles=new Map()
 function proportions(p){
   const child=p.role==='kid',female=p.female
   const id=p.id.startsWith('u')?Number(p.id.slice(1)):0
   const scale=child?[.71,.745,.775][p.variant%3]:female?[.985,.967,.997,.981,.953,.97][p.variant%6]:[1.033,1.055,1.02,1.062,1.048,1.06][p.variant%6]
   return {scale:scale*(id?1+.024*sin(id*2.47):1),head:child?1.18:(female?.966:.994)+.023*sin(id*1.82),width:(child?1.06:female?.936:1.062)*(id?1+.074*cos(id*3.42):1)}
 }
 function tailor(p,lod){
   const {head,width}=proportions(p),kid=p.role==='kid',woman=p.female,miko=p.role==='miko',vendor=p.role==='vendor',j=p.variant%6
   const fine=lod===2,mid=lod>0,K=[7,12,20][lod],R=[5,8,12][lod]
   const cloth=miko?8:woman?[6,5,2,5,6,3][j]:kid?0:(j===1||j===4||j===5?7:3)
   const hue=miko?0xfffdfb:woman?[0xfff4f0,0xe6f8ff,0xffccd7,0xf5f6ff,0xbfdde1,0xe6b4cb][j]:kid?[0xe4a642,0x5bbdb0,0xd75d41,0xf1bd53,0x879cb1,0x76a8a7][j]:[0xbec9e0,0x9e9d92,0xbbd4c9,0xc7a5b4,0xefedf1,0x7f8ab0][j]
   const obi=miko?0xfeefee:[0xb33442,0xb17737,0x564572,0xdd9152,0xda7886,0xf1c57c][j]
   const face=kid?3:miko?0:woman?2:1
   const serial=Number(p.id.slice(1)),site=p.id[0]==='u'
   const slot=identity.get(p.id)
   const portraitId=slot%16,sheet=slot>>4
   const mature=!kid&&portraitId%8>=5&&sheet!==1
   const skintone=[0xfff8f5,0xfff9f9,0xfffcff,0xfff5ef,0xf1e4df,0xffeeeb][j]
   const points=[],ids=[],weights=[],paint=[],tex=[],lips=[],normals=[]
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
       if(slot===64&&tile===-1)tex.push(s,t)
       else if(tile===-1)tex.push(((portraitId&1)+s)*.5,(((portraitId>>2)&1)+t)*.5)
       else tex.push(((pick&1)+s)*.5,((pick>>1)+t)*.5)
       const mat=tile===-1?60+sheet*4+((portraitId>>1)&1)+((portraitId>>2)&2):tile===-2?32:tile===-3?33:tile>=8?77:tile>=4?35:31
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
       return [x+off,y,z+depth*sin(pi*u),t>=2?.29+.129*u:u,1-v]
     },false)
   }
   const scalp=1.55,HP=y=>scalp+(y-scalp)*head
   // Orthographic skin UVs on a profiled skull. Taper the jaw, raise the
   // nose bridge, round both cheeks, inset eye sockets and crown the lips.
   const shape=[[1.427,.018,.023,.040],[1.44,.045,.052,.017],[1.47,.064,.076,.004],[1.503,.074,.084,0],[1.545,.079,.086,-.003],[1.586,.080,.089,-.006],[1.626,.068,.075,-.009],[1.657,.039,.048,-.009],[1.67,.003,.004,-.009]]
   const profile=y=>{let i=1;while(i<shape.length-1&&y>shape[i][0])i++
     let a=shape[i-1],b=shape[i],f=clamp((y-a[0])/(b[0]-a[0]));return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)]}
   const sq=n=>n*n,bell=(x,y)=>Math.exp(-sq(x)-sq(y))
   const row=portraitId>>2,grid=[
       [[.47,.649,.794,.956],[.468,.65,.784,.947],[.455,.645,.782,.968],[.456,.645,.784,.967]],
       [[.436,.635,.782,.978],[.441,.652,.794,.978],[.408,.609,.759,.978],[.414,.616,.772,.978]],
       [[.468,.68,.81,.979],[.468,.683,.822,.979],[.411,.627,.775,.98],[.447,.65,.796,.98]],
       [[.476,.64,.75,.914],[.458,.622,.737,.904],[.436,.585,.7,.895],kid?[.484,.631,.745,.912]:[.442,.594,.713,.902]],
       [[.46,.634,.771,.956]]
     ]
   const [eye,nose,mouth,chin]=grid[sheet][row]
   const hw=sheet===4?4.20:sheet===2?4.56:sheet===1?4.53:sheet===3?(kid?3.43:3.64):4.32
   patch(2,[12,26,62][lod],[10,19,46][lod],-1,skintone,(u,v)=>{
     const a=(u-.5)*tau,y=1.427+.243*v,[w,d,z]=profile(y),x=sin(a)*w*(kid?1.05:woman?.99:1.034)
     const front=Math.max(0,cos(a)),ax=abs(x)
     let sculpt=.019*bell(x/.012,(y-1.503)/.015)+.011*bell(x/.009,(y-1.53)/.028)
         +.005*bell((ax-.012)/.005,(y-1.5)/.008)-.006*bell((ax-.031)/.017,(y-1.542)/.010)
         +.004*bell((ax-.037)/.021,(y-1.521)/.016)+.004*bell(x/.022,(y-1.475)/.006)
         +.004*bell((ax-.034)/.024,(y-1.56)/.008)+.003*bell(x/.022,(y-1.447)/.010)
     // Align the irises, tip of nose, vermilion border and chin independently.
     const U=(sheet===4?.508:sheet===2?.514:sheet===1?.518:.511)+x*hw*(.67+.33*smooth(-.13,.42,cos(a)))
     const V=y>1.542?eye-(y-1.542)*(sheet===3?3.62:4.18):y>1.503?mix(nose,eye,(y-1.503)/.039):
       y>1.474?mix(mouth,nose,(y-1.474)/.029):mix(chin,mouth,(y-1.427)/.047)
     const jaw=(woman?-.056:.026)+.041*sin(slot*2.19)
     const cheek=(woman?-.032:.005)+.02*cos(slot*.92)
     const jawline=mix(jaw,cheek,smooth(1.435,1.533,y))
     const temples=1+jawline*(1-smooth(1.57,1.64,y))
     return [x*head*temples,HP(y),(z+d*cos(a)+sculpt*front*(kid?.74:.855+.064*sin(slot*3)))*head,U,cos(a)<0?.59:clamp(V,.022,.979)]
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
   const hair=mature?0xfff6f1:woman?0xeaddd8:0xe4d6c5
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
     const parting=miko?-.28:.208*sin(3*j+serial*.49)-.05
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
         return [head*(.092+r)*sin(a)*cos(tilt),HP(1.551+(.132+r)*sin(tilt)),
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
     if(mid){
       const side=slot%3===1?-1:1
       const flowers=miko?5:kid?2:3
       for(let n=0;n<flowers;n++){
         const xf=(.083+.004*sin(n))*side,yf=1.588-.019*n,zf=.025+.023*sin(n*3.78)
         const r=(n+1)%2?.017:.013
         for(let i=0;i<5;i++){
           const a=tau*i/5+.68*n,c=cos(a),b=sin(a)
           oval(2,0,n%2?0xfff5db:miko?0xc52c3f:obi,xf+side*r*b*.73,yf+r*c*.86,zf-r*b*.57,
             r*.51,r*.61,r*.36,8,5,-a*side)
         }
         oval(2,0,gold,xf+side*.004,yf,zf+.006,.005,.005,.005,7)
       }
       if(fine&&miko)for(let k=0;k<2;k++)for(let i=0;i<6+k*2;i++){
         const h=.0035+.0015*(i%2)
         oval(2,0,i%3===1?gold:0xffe8db,side*(.091+.007*k+.001*sin(i*1.4)),1.505-.009*i,.021-.006*k,h,.006,h,6,4)
       }
     }
     if(!mid)for(let a=0;a<5;a++){
       let q=a*tau/5
       oval(2,0,miko?white:obi,.088+.006*sin(q),1.551+.0165*cos(q),-.034+.017*sin(q),.01,.013,.013,6,4)
     }
     if(!mid)oval(2,0,gold,.098,1.55,-.034,.01,.011,.011,6)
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
   panel(1,jacket,hue,[[.79,.162*width,.112,0,-.004,0,1],[.89,.151*width,.114,0,-.003,0,.84],[.995,.138*width,.102,0,.002,0,.46],[1.084,.146*width,.111],[1.153,.156*width,.117,0,.007],[1.228,.167*width,.122,0,.004],[1.297,.18*width,.099],[1.324,.171*width,.089],[1.346,.15*width,.074],[1.361,.123,.062],[1.371,.092,.057],[1.378,.048,.039]],fine?36:mid?22:12,.004,woman||!kid)
   if(woman||!kid){
     for(const s of [-1,1]){
       // Raise one lapel over the other; continue the inner fold under the obi.
       let raw=[[.041*s,1.396,-.041],[.064*s,1.394,-.004],[.071*s,1.372,.059],
         [.072*s,1.342,.083],[.053*s,1.301,.107],[.026*s,1.262,.129],
         [-.012*s,1.213,.143],[-.067*s,1.155,.133],[-.09*s,1.091,.102],[-.1*s,1.053,.089]]
       raw=raw.map(([x,y,z],i)=>[x,y,z+(s<0?.008:0)*smooth(2,5,i)])
       band(1,0,border,raw,.054)
       band(1,miko?11:jacket,miko?white:hue,raw.map(([x,y,z])=>[x+s*.008,y,z+.0045]),.052,.003)
       if(fine)band(1,0,miko?0xf3e4d7:border,raw.map(([x,y,z])=>[x+s*.029,y,z+.008]),.002,.0005)
     }

   }else panel(1,0,white,[[1.36,.087,.08],[1.384,.085,.08],[1.399,.069,.066]],K)
   // The wrap, obi knot, apron and skirt are independent layers. The hem follows
   // the two shins with progressively weaker influence towards the waist.
   if(woman){
     const rim=miko?.298:.198,da=miko?.201:.159,fold=miko?.027:.008
     const tile=miko?9:cloth,base=miko?0xffe5f0:hue
     patch(0,miko?[14,32,64][lod]:K,mid?9:5,tile,base,(u,f)=>{
       let a=tau*(u-.5),g=1-f,bias=miko?-.016*sin(3*a)*g:.008*sin(4*a+f)
       let dr=g*(fold*(.71*cos(12*a+.17*f)+.35*sin(20*a+.15*f)) + bias)
       let x=sin(a)*(.144+(rim-.144)*g+.012*sin(f*pi)+dr)
       let z=cos(a)*(.109+(da-.109)*g+dr)
       return [x,.089+.903*f+.007*sin(8*a)*g,z,miko?1-abs(1-2*u):u,1-f,undefined,x>0?10:11,g*g*(miko?.48:.61)]
     })
     panel(0,miko?9:0,obi,[[.896,.159,.126],[.919,.162,.127],[.98,.161,.124],[1.034,.158,.122],[1.069,.162,.125]],K)
     if(mid){
       for(const h of [.919,.987,1.052])panel(0,0,h===.987?gold:obi,[[h,.163,.13],[h+.009,.163,.13]],K)
       oval(0,0,gold,0,.99,.13,.022,.015,.01,9)
     }
     const zb=miko?.142:-.142
     for(let s of [-1,1]){
       oval(0,miko?9:0,obi,s*(miko?.042:.075),.992,zb,miko?.043:.079,miko?.023:.075,miko?.022:.039,R,5,s*.26)
       if(mid)band(0,miko?9:0,obi,[[s*.064,.812,zb],[s*.056,.88,zb*1.11],[s*.011,.984,zb*1.14]],miko?.026:.077)
     }
     oval(0,miko?1:0,obi,0,.99,zb*1.11,.031,.039,.025,R)
   }
   if(vendor){
     const waist=woman?1.045:.974
     patch(0,K,5,3,0xbfc6bc,(u,v)=>{
       let a=(u-.5)*2.55
       return [sin(a)*(.188-.024*v),.54+v*(waist-.54),cos(a)*(.165-.03*v),u,1-v]
     },false)
     panel(0,0,0xeee1cb,[[waist-.038,.17,.143],[waist-.01,.171,.142],[waist+.009,.166,.135],[waist+.014,.156,.125]],K)
     if(mid)band(0,0,0xf1ebe5,[[-.029,.642,.189],[-.029,.648,.189]],.153)
   }
   for(const s of [1,-1]){
     const i=s>0?0:1,arm=4+i,leg=6+i,shin=8+i,foot=10+i,hand=12+i
     const ax=s*.237*width
     const hx=ax+s*.018
     // One continuously woven shell per sleeve, including the part suspended
     // under the wrist. Local x is across the arm, y is gravity, z the radial axis.
     const spans=[9,16,32][lod],sides=[10,18,36][lod],first=14+40*i
     function sleeve(tile,dye,from,to,steps,trim=0,inset=0){
       const start=points.length/6
       patch(first+from,sides,steps,tile,dye,(u,v,row)=>{
         const ring=from+row,f=ring/spans,a=tau*(u-.5)
         const elbow=smooth(.22,.74,f)
         const cuffs=smooth(.77,1,f)
         const rise=smooth(0,.22,f)
         const radius=(.02+.044*rise-.007*cuffs)*(woman?.94:1.04)
         const tuck=(.0036*sin(a*6+f*3.2+j)+.0024*sin(a*9-f*4)+.0018*cos(a*4+f*9))*(.21+.79*rise)
         const q=radius+trim+tuck
         const x=q*sin(a)
         const below=.5+.5*cos(a)
         const spread=(woman?.235:.103)*smooth(.3,.79,f)*(.87+.13*cos(7*f+j))
         const drop=spread*Math.pow(below,1.64)+.011*elbow*sin(a*3+f*3)
         const back=(q+.018*rise+.008*cos(f*3))*cos(a)
         const tail=trim<0?.75:1
         const tint=trim<0?0xa7a1a5:dye
         const shade=clamp(1-.16*smooth(.15,.95,below)*elbow-.08*sq(sin(4*a+f*4))+.05*tuck/.006,.69,1)
         const shaded=(((tint>>16)*shade|0)<<16)|((((tint>>8)&255)*shade|0)<<8)|((tint&255)*shade|0)
         return [x,drop*tail,back,u,inset?inset+.15*v:f,shaded,first+ring,1]
       })
       normals.push([start,sides,steps])
     }
     const silk=miko?10:jacket
     sleeve(silk,hue,0,spans,spans)
     if(mid){
       const cuffCount=fine?3:2
       sleeve(miko?11:jacket,miko?white:hue,spans-cuffCount,spans,cuffCount,.002,.31)
       sleeve(miko?9:0,miko?0xffe7de:border,spans-1,spans,1,-.003,.46)
       // Stitch the weighted rim back to an opening just beyond the wrist.
       const start=points.length/6
       patch(first+spans,sides,3,miko?9:0,miko?0xddbab3:border,(u,v)=>{
         const a=tau*(u-.5),q=mix(woman?.059:.063,.029,v)
         const drop=(woman?.21:.092)*(1-v)*Math.pow(.5+.5*cos(a),1.64)
         return [q*sin(a),drop,(q+.012)*cos(a)]
       })
       normals.push([start,sides,3])
     }
     if(!mid){
       panel(hand,-2,skintone,[[.687,.011,.021,hx,.096],[.71,.018,.033,hx,.093],[.746,.019,.034,hx,.09],[.767,.017,.029,hx,.085],[.811,.019,.027,hx,.073]],mid?9:5)
     }else
     // Bind-space millimetres. A shared wrist grows into four webbed
     // metacarpals and an opposed thumb, all on the same skin surface.
     {
       const start=points.length/6,first=ids.length
       const broad=kid?1.025:woman?1:1.105
       const stain=(r,g,b)=>((skintone>>16)*r/255<<16)|(((skintone>>8)&255)*g/255<<8)|((skintone&255)*b/255|0)
       const jointTone=stain(254,239,235),crease=stain(230,202,198)
       const nail=stain(255,230,230),rim=stain(255,252,245)
       function skin(x,y,z,color=skintone){
         const id=points.length/6
         points.push(hx+.001*s*x*broad,y*.001,.095+(z-95)*.001*broad,0,0,0)
         // Identical cheek crop and material to patch(...,-2,...).
         tex.push(((face&1)+.3+.044*clamp((z-43)/110))*.5,
              ((face>>1)+.565+.051*clamp((817-y)/197))*.5)
         paint.push((32<<24)|((color&255)<<16)|(color&65280)|(color>>16&255))
         weights.push(hand,hand,0)
         return id
       }
       const tri=(a,b,c)=>{if(s>0)ids.push(a,b,c);else ids.push(a,c,b)}
       function join(a,b,cut=0){
         for(let k=0;k<a.length;k++){
           if(cut&&k>=a.length/2-cut&&k<a.length/2+cut)continue
           const h=(k+1)%a.length
           tri(a[k],a[h],b[h]);tri(a[k],b[h],b[k])
         }
       }
       function cap(a,tip,reverse=false){
         for(let k=0;k<a.length;k++){
           const next=a[(k+1)%a.length]
           if(reverse)tri(next,a[k],tip);else tri(a[k],next,tip)
         }
       }
       const n=fine?8:mid?3:2,side=4*n,cut=fine?5:mid?2:1
       const edges=[57.5,73.5,92,111.5,130.5],drop=[10,4,1,1,4],cup=[-7,-2,1,1,0]
       const rows=[[814,73,26,18],[791,77,25,16.6],[775,82,29,16],
         [762,86,33.5,15.9],[747,90,36,15.7],[734,92,37,14],
         [721,94,37.5,12.8],[705,94,37,10.6]]
       const rings=rows.map(([y,z,w,d],r)=>{
         const handLine=[]
         for(let k=0;k<side*2;k++){
           if((r===3||r===4)&&Math.abs(k-side)<cut){handLine.push(-1);continue}
           const finger=Math.min(k,2*side-k)/n
           const lane=Math.min(3,Math.floor(finger)),u=finger-lane
           const t=finger*.25,back=k<=side?1:-1
           const end=smooth(2,7,r),knuckle=smooth(5,7,r)
           const interp=values=>mix(values[lane],values[lane+1],u)
           const edgeShape=Math.sqrt(Math.max(0,4*t*(1-t)))
           const thick=mix(edgeShape,edgeShape**.54,end)
           const tendon=sin(u*pi)**2
           const relief=back>0?1.15*tendon*end:
             (4.5*bell((t-.77)/.17,(y-753)/23)+2.8*bell((t-.21)/.17,(y-746)/27))
           const saddle=knuckle*(1-tendon)*(back>0?4.6:3.6)
           const x=interp(cup)*end+back*thick*(d+relief-saddle)
           handLine.push(skin(x,y+knuckle*interp(drop),
              mix(z+w*(2*t-1),interp(edges),end),r===7&&tendon>.55?jointTone:skintone))
         }
         return handLine
       })
       cap(rings[0],skin(0,815,73),true)
       for(let k=1;k<rings.length;k++)join(rings[k-1],rings[k],k>2&&k<=5?cut:0)
       const roots=rings[7]
       // The sagittal arc increases from index to little finger. Profile
       // peaks locate the two knuckles, with a crease on the palm side.
       const profile=fine?[[.085,.98],[.25,.91],[.416,.937],[.473,1],[.496,.945],
         [.54,.923],[.658,.835],[.721,.861],[.746,.805],[.79,.79],
         [.813,.784],[.887,.754],[.933,.711],[.958,.607],[.986,.367]]:
         mid?[[.11,.98],[.46,.96],[.73,.857],[.9,.744],[.973,.48]]:
         [[.22,.96],[.72,.82],[.93,.66]]
       for(let f=0;f<4;f++){
         const u0=f*n, loop=[],angles=[]
         for(const sign of [1,-1])for(let k=0;k<=n;k++){
           const j=u0+(sign>0?k:n-k)
           if(sign<0&&(j===0||j===side))continue
           const a0=f===0?0:.195,a1=f===3?0:.195
           loop.push(roots[(2*side+sign*j)%(2*side)])
           const a=mix(a0-pi*.5,pi*.5-a1,sign>0?k/n:1-k/n)
           angles.push([sign*cos(a),sin(a)])
         }
         const x0=(cup[f]+cup[f+1])*.5,y0=705+(drop[f]+drop[f+1])*.5,z0=(edges[f]+edges[f+1])*.5
         const length=[52,68,75,68][f],bend=[20,19,17,13][f],spread=[-2,-1,0,1.5][f]
         const radius=.448*(edges[f+1]-edges[f])
         let last=loop
         for(const [t,size] of profile){
           const tilt=Math.atan(bend*(.31+1.38*t)/length)
           const ring=angles.map(([a,b])=>{
             const fold=a<-.33&&(t===.496||t===.746)
             const plate=fine&&a>.77&&t>=.81&&t<.98
             const depth=radius*size*(1.015+.1*(a<0)-.09*(+fold))+(plate?.28:0)
             const tone=plate?(t>.945?rim:nail):fold?crease:t===.473||t===.721||t>.96?jointTone:skintone
             return skin(x0-bend*t*(.31+.69*t)+a*depth*cos(tilt),
               y0-length*t-a*depth*sin(tilt),z0+t*spread+b*radius*size,tone)
           })
           join(last,ring);last=ring
         }
         cap(last,skin(x0-bend,y0-length,z0+spread,jointTone))
       }
       // Traverse the open radial edge once. The thumb root is welded
       // along the entire thenar pad, with the nail rotating towards +Z.
       const rimLoop=[],az=[]
       const edge=(r,k,a)=>{rimLoop.push(rings[r][side+k]);az.push(a*pi)}
       for(let k=-cut;k<cut;k++)edge(2,k,.5+.25*k/cut)
       for(let k=0;k<3;k++)edge(2+k,cut,.75+k/6)
       for(let k=cut;k>-cut;k--)edge(5,k,1.5-.25*k/cut)
       for(let k=0;k<3;k++)edge(5-k,-cut,1.75+k/6)
       let prev=rimLoop
       const thumb=[[-3.5,751,133,11,14,.26,.22],[-9,741,138,10.6,11,.45,.80],
         [-15,731,139,9.8,10.3,.42,1.51],[-18,722,138,9.6,9.5,.39,1.72],
         [-20,717,137,9.9,9.5,.33,1.76],[-21,714,136.5,9.4,9,.30,1.79],
         [-22,710,135.6,8.9,8.5,.28,1.69],[-23,705,134.9,8.5,8,.23,1.78],
         [-24,701,134,7.7,7.5,.22,1.82],[-24.5,699,133.5,6.6,6.3,.22,1.82],
         [-25,697,133,4.1,3.9,.22,1.82]]
       for(const k of fine?[0,1,2,3,4,5,6,7,8,9,10]:mid?[0,1,3,5,7,9]:[0,2,5,9]){
         const [x,y,z,rx,ry,alpha,beta]=thumb[k]
         const ring=az.map(a=>{
           const plate=fine&&k>=6&&k<=9&&cos(a-1.12)>.76
           const u=cos(a)*(rx+(plate?.26:0)),v=sin(a)*(ry+(plate?.26:0))
           return skin(x+u*cos(alpha),y+v*cos(beta)-u*sin(alpha)*sin(beta),
             z+v*sin(beta)+u*sin(alpha)*cos(beta),plate?(k===9?rim:nail):k===4?jointTone:skintone)
         })
         join(prev,ring);prev=ring
       }
       cap(prev,skin(-25.4,695.8,132.6,jointTone))
       // Shared area-weighted normals keep the webbing and finger roots smooth.
       for(let k=first;k<ids.length;k+=3){
         const a=6*ids[k],b=6*ids[k+1],c=6*ids[k+2]
         const u=points[b]-points[a],v=points[b+1]-points[a+1],w=points[b+2]-points[a+2]
         const x=points[c]-points[a],y=points[c+1]-points[a+1],z=points[c+2]-points[a+2]
         for(const q of [a,b,c]){
           points[q+3]+=v*z-w*y
           points[q+4]+=w*x-u*z
           points[q+5]+=u*y-v*x
         }
       }
       for(let k=start*6+3;k<points.length;k+=6){
         const length=hyp(points[k],points[k+1],points[k+2])||1
         points[k]/=length;points[k+1]/=length;points[k+2]/=length
       }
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
   return {lips,normals,xyz:new Float32Array(points),idx:new Uint32Array(ids),bind:new Float32Array(weights),color:new Uint32Array(paint),uv:new Float32Array(tex),out:new Float32Array(points.length)}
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
 function pose(p,t,night,level){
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
     const present=active&&!kid?.079*(sin(4.7*t)+1):0
     const armSwing=holding?-.22+.08*v:folded?-.16:.225*s*v-.05+.041*cos(1.3*t+i+p.variant)
     m[4+i]=joint(m[1],s*.172*width,1.305,0,armSwing-g*.51-(vendor?.11:0),0,s*(holding?.196:-.051+.028*sin(t*.93+p.variant)+g*.29))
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
     const wristX=s*(.237*width+.018)
     if(folded){
       // The wrists come in from opposite sides. Keep the right hand higher
       // and slightly closer to the body so the hands overlap without fusing.
       const right=i===0
       const Y=unit([s,.25+.033*sin(t*1.61),right?.025:-.047])
       const X=unit(cross(Y,[0,1,.08*s])),Z=unit(cross(X,Y))
       const at=[s*.083,1.021+(right?.017:-.016)+.005*sin(2.3*t),right?.192:.235]
       const basis=[X,Y,Z].map(axis=>[0,1,2].map(k=>axis[0]*m[1][k]+axis[1]*m[1][k+3]+axis[2]*m[1][k+6]))
       const anchor=position(m[1],...at)
       const origin=anchor.map((v,k)=>v-basis[0][k]*wristX-basis[1][k]*.800-basis[2][k]*.075)
       m[12+i]=[...basis.flat(),...origin]
     }
     const A=m[4+i],H=m[12+i]
     const seam=position(m[1],s*.093*width,1.333,-.011)
     const cap=position(A,s*.16*width,1.294,-.012)
     const upper=position(A,s*(folded?.195:.202)*width,1.191,-.01)
     const jointPos=position(A,s*(folded?.216:.227)*width,1.051,.008)
     const end=position(H,wristX,.799,.075)
     let midArm=position(H,s*.238*width,.928,.047)
     const curl=(a,b,t)=>a.map((x,k)=>mix(x,b[k],t))
     if(folded){
       midArm=position(m[1],s*.174,1.036,.152)
     }
     const rail=[seam,cap,upper,jointPos,midArm,end]
     const sample=f=>{
       const a=clamp(f)*4.999999,i=Math.floor(a),u=a-i
       const p=rail[Math.max(0,i-1)],b=rail[i],c=rail[i+1],d=rail[Math.min(5,i+2)]
       return b.map((v,k)=>v+.5*u*(c[k]-p[k]+u*((2*p[k]-5*v+4*c[k]-d[k])+u*(3*(v-c[k])+d[k]-p[k]))))
     }
     const spans=[9,16,32][level]
     const back=unit([-m[1][6],-m[1][7],-m[1][8]])
     const grav=unit([.055*sin(t*1.12+4*i)+.1*w,-1,.045*cos(t*1.32+i)-.07*v])
     let previous=unit(m[1].slice(0,3))
     for(let k=0;k<=spans;k++){
       const f=k/spans,P=sample(f),T=unit(sub(sample(f+.035),sample(f-.035)))
       const start=unit(curl([0,-1,0],T,smooth(.05,.36,f)))
       const refr=unit(curl(back,grav,smooth(.34,.89,f)*.69))
       let tangent=unit(cross(start,refr))
       if(dot(tangent,previous)<0)tangent=mul(tangent,-1)
       tangent=unit(curl(previous,tangent,.66))
       const normal=unit(cross(tangent,start))
       const drop=unit(curl(grav,back,(folded?.23:.34)*(1-smooth(.70,1,f))))
       m[14+i*40+k]=[...mul(tangent,scale),...mul(drop,scale),...mul(normal,scale),...P]
       previous=tangent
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
   // Recompute normals on the *posed* cloth. The vertical tail and the
   // forearm move in different directions; bind-pose normals would make seams.
   for(const [start,n,m] of mesh.normals){
     for(let r=0;r<=m;r++)for(let x=0;x<=n;x++){
       const row=start+r*(n+1),q=(row+x)*6
       const a=(row+(x===n?1:x+1))*6,b=(row+(x===0?n-1:x-1))*6
       const c=q+(r===m?0:(n+1)*6),d=q-(r===0?0:(n+1)*6)
       const ax=out[a]-out[b],ay=out[a+1]-out[b+1],az=out[a+2]-out[b+2]
       const bx=out[c]-out[d],by=out[c+1]-out[d+1],bz=out[c+2]-out[d+2]
       const xx=ay*bz-az*by,yy=az*bx-ax*bz,zz=ax*by-ay*bx
       const scale=1/(Math.sqrt(xx*xx+yy*yy+zz*zz)||1)
       out[q+3]=xx*scale;out[q+4]=yy*scale;out[q+5]=zz*scale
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
     const bones=pose(p,t,night,level)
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
