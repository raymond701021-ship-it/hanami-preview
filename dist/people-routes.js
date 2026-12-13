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
    add('v'+n,'vendor',side<0,n-1,side*5.8,77.42+j*15.97,-side*PI/2)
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
      const {p,x,z,yaw,seed}=a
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
      if(p.awaiting&&(talking||hypot(player.x-p.x,player.z-p.z)>3.2))p.awaiting=false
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
          else face=p.x<0?-1.35:1.35
        }else if(mate&&dir*(p.z-mate.z)>.79){
          look=limited(delta(atan2(mate.x-p.x,mate.z-p.z)-face),.66)
          if(p.speed<.1)face+=look*.56
        }
        if(mate&&mate.id===talkingId)face=atan2(mate.x-p.x,mate.z-p.z)
      }
      if(talking||p.awaiting)face=eye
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
      const hand=talking?0:vendor?1:child(p) ? .72:0
      p.gesture+=(pulse*hand*(.83+.17*sin(u*11+seed))-p.gesture)*ease
    }
  }
  return {people,step,init,blockedByPerson}
})()
