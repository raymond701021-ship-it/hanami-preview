// Visitors use the same metres, collision index and walking surfaces as the player.
// Public poses contain no references to their companions or route controllers.
const hanamiCrowd=(()=>{
  const people=[],tracks=[],routes=[]
  const {sin,cos,atan2,abs,hypot,max,min,PI}=Math
  const turn=2*PI
  const clamp01=x=>min(1,max(0,x))
  const smooth=x=>{x=clamp01(x);return x*x*(3-2*x)}
  const delta=a=>atan2(sin(a),cos(a))
  const limited=(x,s)=>max(-s,min(s,x))
  const child=p=>p.role==='kid'
  const radius=p=>child(p) ? .19:.28

  // walk() contains the structure floor, but not the thin visible layer above it.
  // land.js raises path ribbons by 71 mm, the forecourt by 75.5 mm.
  function height(p,x,z){
    const floorY=walk(x,z)
    if(sites.has(p.id))return floorY+sites.get(p.id)
    if(p.role==='performer')return Math.max(floorY,ground(x,z)+.071)
    if(p.role==='vendor')return floorY
    if(p.id==='m2')return floorY+.059 // tatami surface behind the amulet counter
    const roadY=ground(x,z)+(z<17.5 ? .0755:.071)
    return max(floorY,roadY)
  }

  function add(id,role,female,variant,x,z,yaw){
    const p={id,role,female,variant,x,y:0,z,yaw,speed:0,phase:0,bow:0,gesture:0,look:0}
    const a={p,x,z,yaw,seed:people.length*2.39996}
    people.push(p)
    tracks.push(a)
    return a
  }
  // Each route follows a lane x(z) in the clear part of a real path. A pair
  // shares its direction and end stops, but has separate strides and attention.
  function route(low,high,dir,pause,stay,center){
    const r={low,high,dir,pause,stay,center,members:[]}
    routes.push(r)
    return r
  }
  function attach(r,id,role,female,variant,offset,z,pace,face){
    const xAt=z=>r.center(z)+offset
    const yaw=atan2(xAt(z+.1*r.dir)-xAt(z),.1*r.dir)
    const a=add(id,role,female,variant,xAt(z),z,face??yaw)
    Object.assign(a,{r,pace,xAt})
    r.members.push(a)
  }
  // Miko greeting the visitors on the bridge, and the miko at A10.
  const approach=route(9.3,14.16,-1,4.6,4.2,z=>.87+.92*smooth((14.16-z)/4.86))
  attach(approach,'m1','miko',true,0,0,14.16,.76,-.35)
  add('m2','miko',true,1,-36.5,9.66,-.18)

  function family(n,r,z,coat,girl,scarf,pace,spacing){
    attach(r,'g'+n,'guest',true,coat,-spacing,z,pace)
    attach(r,'k'+n,'kid',girl,scarf,spacing,z-r.dir*.46,pace+.04)
    const [adult,kid]=r.members
    adult.partner=kid.p
    kid.partner=adult.p
  }
  family(1,route(5.8,13.3,-1,0,3.4,z=>-2.06+.17*sin(.65*z)),10.8,2,true,3,.87,.49)
  family(2,route(68.9,81.1,-1,0,2.4,z=>-1.58+.13*sin(.6*z)),77.8,4,false,0,.98,.47)
  // D1 uses the actual centreline of the winding footpath in land.js.
  const cherry=z=>-55+1.7*sin((z-33)*.28)
  family(3,route(27.65,32.02,1,0,3.9,cherry),30.73,1,true,5,.77,.435)
  attach(route(91.6,106.2,-1,0,1.9,z=>-1.76+.23*sin(z*.41)),
    't1','guest',false,3,0,103.9,1.07)
  attach(route(68.1,81.25,1,0,2.6,z=>1.71+.16*sin(z*.68)),
    't2','guest',false,5,0,75.6,.95)
  attach(route(20.6,26.28,1,0,3.6,cherry),
    't3','guest',false,0,-.32,24.75,.89)
  // The six counters are fixed at |x|=5.07. Keep hands and feet behind them.
  for(let j=0;j<3;j++)for(const side of [-1,1]){
    const n=2*j+(side<0?1:2)
    add('v'+n,'vendor',side<0,n-1,side*5.83,77.42+j*15.97,-side*PI/2)
  }

  // Site-bound visitors. Keep the numbers stable for dialogue and saved names.
  // Stationary locations are inside the actual room or on the viewing deck,
  // not at the map destination just outside the door.
  const sites=new Map()
  function visitor(n,x,z,face,lift,lo,hi,line){
    const id='u'+n,female=n%2===1,variant=(Math.floor((n-1)/2)+(female?0:3))%6
    sites.set(id,lift)
    if(lo===undefined){
      add(id,'guest',female,variant,x,z,face)
    }else{
      const r=route(lo,hi,female?1:-1,(n%4)*.69,2.55+n%3,line||(()=>x))
      attach(r,id,'guest',female,variant,0,z,.69+.06*(n%5),face)
    }
  }
  visitor(1,-6.32,61.48,2.78,0.011) // A2 手水舍
  visitor(2,-1.76,-5.32,2.55,0.011) // A3 拜殿
  visitor(3,2.17,-20.48,1.07,0.059) // A4 本殿
  visitor(4,-2.29,-34.12,2.52,0.059) // A5 內陣
  visitor(5,-21.24,-19.32,2.74,0.011) // A6 神樂殿
  visitor(6,19.98,-18.31,2.85,0.059) // A7 寶物殿
  visitor(7,15.36,-2.37,-2.97,0.059) // A8 繪馬殿
  visitor(8,-40.29,-5.14,-2.53,0.059) // A9 祈禱室
  visitor(9,-36.88,-32.36,-2.25,0.059) // A11 神職居所
  visitor(10,-42.72,-16.31,2.61,0.059) // A12 客殿
  visitor(11,-13.89,-3.54,1.07,0.011) // A13 木造迴廊
  visitor(12,38.59,-27.84,-1.53,0.059) // B1 社務所
  visitor(13,34.71,-16.76,-1.82,0.011) // B2 倉庫
  visitor(14,37.42,-7.11,3.04,0.059) // B3 更衣室
  visitor(15,37.48,7.1,-1.92,0.059) // B4 休息室
  visitor(16,38.93,16.22,-0.91,0.011) // B5 廚房
  visitor(17,-1.72,35.37,-1.45,0,31.42,37.78) // C1 錦鯉觀魚池
  visitor(18,-12.85,37.57,1.82,0.036) // C2 中島茶亭
  visitor(19,-14.53,26.52,0.64,0) // C3 觀水迴廊
  visitor(20,22.49,32.78,-2.54,0) // C4 瀑布與溪流
  visitor(21,18.38,54.15,2.91,0) // C5 枯山水石庭
  visitor(22,-57.123,52.55,1.13,0.071,49.84,55.36,z=>-55+1.7*sin((z-59)*.28)-0.47) // D2 粉蝶花海
  visitor(23,-56.22,81,-1.45,0.071,77.84,83.36,z=>-55+1.7*sin((z-87)*.28)+0.47) // D3 薰衣草花田
  visitor(24,-57.17,109.45,1.68,0.071,105.84,111.36,z=>-55+1.7*sin((z-115)*.28)-0.47) // D4 波斯菊花海
  visitor(25,57.817,3.55,-1.92,0.071,0.84,6.36,z=>59+1.7*sin((z-10)*.28)+0.47) // D5 向日葵花田
  visitor(26,56.84,32,1.63,0.071,28.84,34.36,z=>59+1.7*sin((z-38)*.28)-0.47) // D6 鬱金香花園
  visitor(27,57.77,60.45,-1.75,0.071,56.84,62.36,z=>59+1.7*sin((z-66)*.28)+0.47) // D7 繡球花園
  visitor(28,56.877,87.55,1.18,0.071,84.84,90.36,z=>59+1.7*sin((z-94)*.28)-0.47) // D8 彼岸花田
  visitor(29,58.43,123.2,-1.38,0.071,119.3,126.8) // D9 紫藤花隧道
  visitor(30,-10.96,85.69,-1.26,0.059) // E2 日式茶屋
  visitor(31,-9.65,100.31,-1.79,0.059) // E3 日式料理屋
  visitor(32,7.86,82.71,1.62,0.011) // E4 紀念品店
  visitor(33,11.79,101.23,1.92,0.011) // E5 和服雨傘相機租借店
  visitor(34,56.76,-24.03,0.33,0.011) // F1 花海全景觀景台
  visitor(35,70.53,-45.33,-0.54,0.011) // F2 木造涼亭
  visitor(36,82.82,-56.37,2.68,0.071) // F3 風車丘
  visitor(37,73.77,-7.68,2.89,0.059) // F4 花海休憩小屋
  visitor(38,-34.2,-83.04,2.66,0.059) // G1 山上稻荷神社
  visitor(39,-23.518,-67.05,1.22,0.071,-71.3,-64.62,z=>-21.55+2*sin((z+61)*.23)) // G2 竹林步道
  visitor(40,4.58,-66.52,-1.28,0.071,-71.44,-63.96) // G3 紅葉谷
  visitor(41,38.35,-67.42,2.57,0.0095) // G4 露天足湯
  visitor(42,24.48,-59.55,3,0) // G5 瀑布觀景平台
  visitor(43,1.67,45.51,1.6,0) // C1 錦鯉觀魚池
  visitor(44,59.57,133.85,-2.07,0.071) // D9 紫藤花隧道
  visitor(45,77.84,-47.04,-0.41,0.071) // F3 風車丘

  // Use the real collision index only after indexWorld(). Disallow a fallback
  // on the pond, in the bath, or in a doorway / arrival position.
  function suitable(a,x,z,y){
    if(blocked(x,z,y,.36))return false
    if(abs(x)<28&&z>20&&z<51&&y<.28)return false
    if(abs(x-40)<3.1&&abs(z+70)<2.26)return false
    if(abs(y-walk(a.x,a.z))>.12||hypot(x-a.x,z-a.z)>1.6)return false
    for(const q of doors)if(hypot(q.x-x,q.z-z)<1.48)return false
    for(const q of Object.values(poi))if(hypot(q.x-x,q.z-z)<1.12)return false
    for(const q of people)if(q!==a.p&&hypot(q.x-x,q.z-z)<1.06)return false
    return true
  }

  function settle(a){
    const [x,y,z]=safeSpot(a.x,a.z)
    if(suitable(a,x,z,y))return [x,z]
    // Search in small rings around the intended anchor, keeping the same floor.
    for(let i=1;i<=52;i++){
      const radius=.22*Math.sqrt(i),angle=i*2.39996
      const X=a.x+sin(angle)*radius,Z=a.z+cos(angle)*radius
      if(suitable(a,X,Z,walk(X,Z)))return [X,Z]
    }
    // In case of a future layout edit, prefer the collision-safe point.
    return [x,z]
  }

  add('f1','performer',true,0,-1.19,113.53,0)
  add('f2','performer',false,4,1.14,113.32,0)
  function init(){
    for(const r of routes){
      r.direction=r.dir
      r.hold=r.pause
      r.delay=0
      r.visits=0
    }
    for(const a of tracks){
      const {p,yaw,seed}=a
      const [x,z]=sites.has(p.id)?settle(a):[a.x,a.z]
      if(a.r&&sites.has(p.id)&&abs(x-a.x)>.002)a.r.hold=Infinity
      Object.assign(p,{x,y:height(p,x,z),z,yaw,speed:0,phase:seed%turn,bow:0,gesture:0,look:0})
      a.talking=false
      a.greeting=-1
      a.cooldown=0
    }
  }

  function canMove(p,x,z,y){
    if(blocked(x,z,y,radius(p))||abs(p.y-y)>.25)return false
    const nearer=(o,r)=>{
      const dist=(x-o.x)**2+(z-o.z)**2
      return dist<r*r&&dist<(p.x-o.x)**2+(p.z-o.z)**2
    }
    if(!auto&&!photo&&nearer(player,.47+radius(p)))return false
    for(const q of people)if(q!==p&&nearer(q,radius(p)+radius(q)+.12))return false
    return true
  }
  function blockedByPerson(x,z){
    if(auto||photo)return false
    for(const p of people){
      if(player.y>p.y+(child(p)?1.08:1.68)||player.y+1.65<p.y)continue
      const d=(x-p.x)**2+(z-p.z)**2
      // A jump to a map marker must always allow walking out of a shared spot.
      if(d<(.28+radius(p))**2&&d<(player.x-p.x)**2+(player.z-p.z)**2)return true
    }
    return false
  }

  function progress(r,dt,t,talkingId){
    const dir=r.direction,end=dir>0?r.high:r.low
    const group=r.members
    const chatting=group.some(a=>a.p.id===talkingId||a.p.awaiting&&hypot(player.x-a.p.x,player.z-a.p.z)<3.2)
    if(chatting||r.hold>0){
      if(!chatting)r.hold=max(0,r.hold-dt)
      for(const a of group)a.p.speed=0
      return
    }
    let arrived=true,obstacle=false
    for(const a of group){
      const {p,xAt,pace,seed}=a
      const remaining=(end-p.z)*dir
      if(remaining<.004){p.speed=0;continue}
      arrived=false
      const other=a.partner
      const lag=other?(other.z-p.z)*dir:0
      // A child occasionally stops to look around, then catches up. The
      // adult slows to wait rather than forcing the two rigs into lockstep.
      const glance=child(p)?smooth((sin(t*.93+seed)-.80)*7):0
      const scale=(1+.055*sin(t*1.59+seed)+limited(lag*.38,.32))*
        (1-smooth((-lag-.47)/.57))*(1-.93*glance)
      const dx=xAt(p.z+.04*dir)-p.x
      const facing=atan2(dx,.04*dir)
      const v=min(pace*scale,Math.sqrt(3.6*remaining))*
        smooth((cos(facing-p.yaw)-.36)/.58)
      const speed=p.speed+limited(v-p.speed,dt*2.35)
      const z=p.z+dir*min(remaining,speed*dt/hypot(1,dx/.04)),x=xAt(z)
      if(z===p.z){p.speed=0;continue}
      const y=height(p,x,z)
      if(!canMove(p,x,z,y)){p.speed=0;obstacle=true;continue}
      const dist=hypot(x-p.x,z-p.z)
      p.x=x;p.y=y;p.z=z
      p.speed=dist/dt
      p.phase=(p.phase+turn*dist/(child(p) ? .8:1.03))%turn
    }
    r.delay=obstacle?r.delay+dt:0
    if(arrived||r.delay>2.3){
      r.direction=-dir
      r.hold=arrived?r.stay+.65*sin(++r.visits*2.12+group[0].seed):.82
      r.delay=0
    }
  }

  function step(dt,t,talkingId){
    if(!(dt>0))return
    for(const r of routes)progress(r,dt,t,talkingId)
    const ease=1-Math.exp(-dt*6)
    for(const a of tracks){
      const {p,r,seed}=a
      const talking=talkingId===p.id
      if(p.awaiting&&hypot(player.x-p.x,player.z-p.z)>3.2)p.awaiting=false
      const dx=player.x-p.x,dz=player.z-p.z,d=hypot(dx,dz)
      const near=!auto&&!photo&&d<3.55&&abs(player.y-p.y)<1.4
      const eye=atan2(dx,dz)
      if(p.role==='performer'){
        p.perform=(p.perform||0)+(talking?0:dt)
        if(!talking&&p.id==='f1')a.yaw=.48*sin(p.perform*1.48)
      }
      const miko=p.role==='miko',vendor=p.role==='vendor'
      const resting=!r||r.hold>0
      let face=a.yaw,look=.19*sin(t*.79+seed)+.098*sin(t*1.67+seed*2)
      if(r){
        const dir=r.direction
        const mate=a.partner
        face=atan2(a.xAt(p.z+dir*.13)-p.x,dir*.13)
        if(resting){
          if(miko)face=dir<0?-.35:PI
          else if(mate)face=(child(p)?-1:1)*1.31+.27*sin(seed+t*.7)
          else if(sites.has(p.id))face=a.yaw+.16*sin(.76*t+seed)
          else face=p.x<0?-1.35:1.35
        }else if(mate&&dir*(p.z-mate.z)>.79){
          look=limited(delta(atan2(mate.x-p.x,mate.z-p.z)-face),.66)
          if(p.speed<.1)face+=look*.56
        }
        if(mate&&mate.id===talkingId)face=atan2(mate.x-p.x,mate.z-p.z)
      }
      if(talking||p.awaiting){face=eye;look=0}
      else if(near){
        if(resting&&p.role!=='performer')face+=limited(delta(eye-face),vendor ? .52:.75)
        look=limited(delta(eye-face),.66)
      }
      const spin=delta(face-p.yaw)
      p.yaw=delta(p.yaw+limited(spin*ease,dt*(child(p)?3.9:2.85)))
      p.look+=( (talking?limited(delta(eye-p.yaw),.57):look)-p.look )*ease

      // Timed gestures stay independent from walking cadence. A fresh greeting
      // happens once on contact, with a cooldown before another unsolicited bow.
      const greet=(talking&&!a.talking)||(resting&&t>=a.cooldown&&
        ((near&&abs(spin)<.78)||(miko&&p.id==='m1'&&t>.95)||(vendor&&t>3+seed%7)))
      if(greet){
        a.greeting=t
        a.cooldown=t+(vendor?8.8:12.5)+2.1*sin(seed+t)
      }
      a.talking=talking
      const u=t-a.greeting
      const pulse=a.greeting<0?0:smooth(u/.45)*(1-smooth((u-.91)/.76))
      p.bow+=(pulse*(miko?1:vendor?.68:child(p)?.47:.76)-p.bow)*ease
      const hand=talking?0:vendor?1:child(p) ? .72:sites.has(p.id) ? .6:0
      p.gesture+=(pulse*hand*(.83+.17*sin(u*11+seed))-p.gesture)*ease
    }
  }
  return {people,step,init,blockedByPerson}
})()
