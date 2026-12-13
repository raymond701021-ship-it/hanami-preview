const player={x:.24,z:86.7,y:0,yaw:.012,pitch:.16,vy:0},keys=new Set;
let quality=2,hour=8.25,power=1,exposure=1.02,aperture=0,focus=12,fov=58,locked=false,photo=false,auto=false,cycle=false,sitting=false,quiet=false,active=null,tourTime=0,fly,joyX=0,joyY=0,foot=0,viewHeight=1.61,worldEye=[0,2,86],shot4K=false;
const grid=new Map,gridKey=(x,z)=>Math.floor(x/5)*1024+Math.floor(z/5);
function indexWorld(){
 grid.clear();
 for(let a of [solids,floors])for(let b of a){
  for(let i=Math.floor((b.x-b.w-.4)/5);i<=Math.floor((b.x+b.w+.4)/5);i++)
  for(let j=Math.floor((b.z-b.d-.4)/5);j<=Math.floor((b.z+b.d+.4)/5);j++){
   let id=i*1024+j,v=grid.get(id);if(!v){v={s:[],f:[]};grid.set(id,v)}
   (a===solids?v.s:v.f).push(b)
  }
 }
}
function walk(x,z){
 let y=ground(x,z),cell=grid.get(gridKey(x,z));
 if(cell)for(let b of cell.f)if(abs(x-b.x)<=b.w+.016&&abs(z-b.z)<=b.d+.016)y=Math.max(y,b.y);
 return y
}
function blocked(x,z,y,r=.29){
 if(x< -99||x>99||z< -99||z>140||(abs(x)<28&&z>=19&&z<51&&y<-.19))return true;
 let b=grid.get(gridKey(x,z));if(!b)return false;
 for(let a of b.s)if(a.on&&y+1.69>a.y&&y+.045<a.top&&abs(x-a.x)<a.w+r&&abs(z-a.z)<a.d+r)return true;
 return false
}
function safeSpot(x,z){
 for(let i=0;i<290;i++){let r=.29*Math.sqrt(i),u=x+cos(i*2.4)*r,v=z+sin(i*2.4)*r,y=walk(u,v);
 if(!blocked(u,v,y))return [u,y,v]}
 return [0,0,86]
}
function resetTo(p){
 let [x,y,z]=safeSpot(p.x,p.z);Object.assign(player,{x,y,z,yaw:p.yaw,pitch:p.id==='A1'?.24:-.045,vy:0});
 viewHeight=y+1.61;sitting=false;active=null;foot=0
}
function move(dx,dz,dt,run=false){
 let p=player,steps=Math.ceil(Math.max(.00001,hyp(dx,dz))/.105);
 function tryStep(x,z){
 let y=walk(x,z);if(y-p.y>.554||walk(p.x,p.z)-y>.84||blocked(x,z,Math.min(p.y,y)))return false;
 if(blocked(x,z,y))return false;
 if(typeof festival!=='undefined'&&festival.visible){
   if(hanamiCrowd.blockedByPerson(x,z))return false
   if(hyp(x-1.14,z-113.874)<.64&&hyp(x-1.14,z-113.874)<hyp(p.x-1.14,p.z-113.874))return false
 }
 p.x=x;p.z=z;
 if(y>p.y){p.y=y;p.vy=Math.max(0,p.vy)}
 return true
 }
 let x=p.x,z=p.z;
 // Stay grounded across low descending steps, including the threshold of the stone bridge.
 const grounded=p.vy===0&&abs(p.y-walk(x,z))<.006;
 if(dx||dz)for(let j=0;j<steps;j++){tryStep(p.x+dx/steps,p.z);tryStep(p.x,p.z+dz/steps)}
 let dist=hyp(x-p.x,z-p.z);
 let y=walk(p.x,p.z);
 if(grounded&&p.y-y<.245)p.y=y;
 p.vy-=16.6*dt;p.y+=p.vy*dt;if(p.y<=y){p.y=y;p.vy=0}
 if(dist>.0001)sitting=false;
 if(dist&&p.y<y+.1){
  let last=foot;foot+=dist*(run?3.45:4.33);
  if(Math.floor(last/pi)!==Math.floor(foot/pi)&&typeof footstep==='function')footstep(p.x,p.z,run)
 }
 let target=p.y+(sitting?1.14:1.61)+.027*sin(foot*2)*Math.min(1,dist*19);
 viewHeight=mix(viewHeight,target,1-Math.exp(-dt*19));
}
function nearest(){
 let p=player,best=2.65,out=null;
 for(let a of actions){
 let x=a.x-p.x,z=a.z-p.z,d=hyp(x,z);
 if(abs(a.y-p.y-1)>1.85||d>2.62)continue;
 let rating=d+.34*(x*sin(p.yaw)+z*cos(p.yaw));
 if(rating<best){best=rating;out=a}
 }
 if(typeof festival!=='undefined'&&festival.visible){
   const person=hanamiChat.nearest()
   if(person){
     const dx=person.x-p.x,dz=person.z-p.z,d=hyp(dx,dz)
     const facing=-(dx*sin(p.yaw)+dz*cos(p.yaw))/Math.max(.01,d)
     if(!out||d<best+.24||(facing>.975&&(!out.label.includes('紙門')||hanamiCrowd.people.some(q=>q.awaiting&&q.id===person.id))))return person
   }
 }
 return out
}
function jump(){if(!photo&&!auto&&player.y<=walk(player.x,player.z)+.005)player.vy=4.15}
const route=[
[0,2.3,90,0,5.5,70],[0,2,76,0,2.75,56],[.7,2.1,59,-3,1,39],
[.3,2.45,48,-10,1.2,37],[-.4,2.75,33,1,3,-2],[0,1.9,18,.4,3.9,-5],
[1,2.6,9,0,4.5,-6],[4,10,10,0,3,0],[15,16,17,0,3,-7],
[26,15,34,17,3,22],[14,9,45,-3,1.5,36],[0,6,45,-13,2,37],
[-17,8.8,46,-15,1,32],[-30,11,41,-51,5,36],[-44,10,49,-55,2,63],
[-55,5.1,58,-55,1.6,78],[-55,4,83,-54,2,101],[-54,6,111,-45,2,118],
[-33,16,123,4,2,86],[1,22,121,0,0,41],[37,15,130,57,2,115],
[59,6.2,137,59,1.9,122],[59,2.42,134,59,2.5,111],[59,2.45,117,59,2.3,107],
[59,4.2,104,59,2,90],[58,5.3,84,59,2,63],[60,4.6,56,55,1.6,36],
[59,6.2,28,59,3,8],[61,7,3,54,4,-20],[63,11,-26,80,10,-60],
[64,22,-54,40,12,-69],[29,26,-69,0,8,-40],[0,24,-67,-30,19,-81],
[-31,22,-60,-32,20,-83],[-36,29,-31,0,3,-6],[-23,28,0,0,1,15],
[-17,23,34,0,3,51],[-8,18,68,0,1,77],[-3,13,100,0,2,72],[0,4.2,106,0,3,72]
];
function tour(t){
 let a=t/4.8,n=route.length,j=Math.floor(a),u=a-j;
 const point=k=>route[(k+n)%n],b=point(j),p=point(j-1),q=point(j+1),s=point(j+2);
 let v=b.map((x,i)=>.5*(2*x+(-p[i]+q[i])*u+(2*p[i]-5*x+4*q[i]-s[i])*u*u+(3*x-p[i]-3*q[i]+s[i])*u**3));
 let [x,y,z,X,Y,Z]=v;
 if(x>57&&x<61&&z>106&&z<140&&j>19&&j<=23){let k=smooth(139,135,z)*smooth(106,110,z);x=mix(x,59,k);y=mix(y,ground(x,z)+1.58,k)}
 return {p:[x,y,z],yaw:Math.atan2(x-X,z-Z),pitch:Math.atan2(Y-y,hyp(x-X,z-Z)),fov:57}
}
function control(dt){
 if(auto){tourTime+=dt;return tour(tourTime)}
 let p=photo?fly:player,front=+keys.has('KeyW')-keys.has('KeyS')-joyY,side=+keys.has('KeyD')-keys.has('KeyA')+joyX;
 let run=keys.has('ShiftLeft')||keys.has('ShiftRight')||hyp(joyX,joyY)>.94;
 let speed=dt*(run?6.4:3.08)/(Math.max(1,hyp(front,side)));
 let dx=(side*cos(p.yaw)-front*sin(p.yaw))*speed,dz=(-side*sin(p.yaw)-front*cos(p.yaw))*speed;
 if(photo){
  p.x=clamp(p.x+dx,-110,110);p.z=clamp(p.z+dz,-110,150);
  p.y=clamp(p.y+speed*(+keys.has('Space')-keys.has('KeyQ')+front*sin(p.pitch)),ground(p.x,p.z)+.22,92)
 }else move(dx,dz,dt,run);
 return {p:[p.x,photo?p.y:viewHeight,p.z],yaw:p.yaw,pitch:p.pitch,fov}
}
