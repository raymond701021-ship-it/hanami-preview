"use strict";
// v2 fallback crowd.  The old procedural mesh/face generator is intentionally
// archived in legacy/ by the parent agent.  This renderer only places a
// photographed full-body atlas as a softly-lit billboard and keeps the
// existing route, collision and dialogue systems intact.
const festival=(()=>{
  let enabled=false, portraitEnabled=false;
  const tau=Math.PI*2;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const norm=(x,y)=>Math.hypot(x,y)||1;
  const roleTile=p=>{
    if(p.role==='miko')return 0;
    if(p.role==='kid')return 3;
    if(p.female)return 1;
    return 2;
  };
  const roleSize=p=>{
    if(p.role==='kid')return [0.46,1.27];
    if(p.role==='miko')return [0.62,1.82];
    if(p.role==='vendor')return [0.61,1.70];
    return [p.female?0.60:0.64,p.female?1.72:1.77];
  };
  function viewDistance(p){
    const e=worldEye||[player.x,viewHeight,player.z];
    return Math.hypot(p.x-e[0],p.y-e[1],p.z-e[2]);
  }
  const tints=[0xffffff,0xeef2ff,0xfff0e6,0xf0fff0,0xfff8f0,0xf6eeff];
  function appearance(id){
    let hash=2166136261;
    for(const letter of id)hash=Math.imul(hash^letter.charCodeAt(0),16777619)>>>0;
    return {
      flip:(hash&1)===1,
      color:tints[(hash>>>1)%tints.length],
      scale:.96+.08*((hash>>>8)%1001)/1000
    };
  }
  const looks=new Map(hanamiCrowd.people.map(p=>[p.id,appearance(p.id)]));
  function billboard(p,t){
    const e=worldEye||[player.x,viewHeight,player.z];
    const dx=e[0]-p.x,dz=e[2]-p.z,n=norm(dx,dz);
    // right points across the camera-facing plane.  The atlas is transparent
    // around the photographed person, so no generated body geometry is needed.
    const rx=dz/n,rz=-dx/n;
    const {flip,color,scale}=looks.get(p.id);
    const [w,baseHeight]=roleSize(p);
    const h=baseHeight*scale;
    const breathing=1+.012*Math.sin(t*2.2+p.phase);
    const bottom=p.y+.012,top=bottom+h*breathing;
    const cx=p.x,cz=p.z;
    const A=[cx-rx*w*.5,bottom,cz-rz*w*.5];
    const B=[cx+rx*w*.5,bottom,cz+rz*w*.5];
    const C=[cx+rx*w*.5,top,cz+rz*w*.5];
    const D=[cx-rx*w*.5,top,cz-rz*w*.5];
    const tile=roleTile(p),uc=(tile&1)*.5+.25,v0=(tile>>1)*.5;
    const half=.25*(w/h)*(646/608);
    const left=flip?uc+half:uc-half;
    const right=flip?uc-half:uc+half;
    // A camera-facing normal gives the billboard a plausible key-light
    // response while the renderer's dynamic pass keeps both sides visible.
    const N=[dx/n,0,dz/n];
    live.v(A,N,left,v0+.5,color,45);
    live.v(B,N,right,v0+.5,color,45);
    live.v(C,N,right,v0,color,45);
    live.v(A,N,left,v0+.5,color,45);
    live.v(C,N,right,v0,color,45);
    live.v(D,N,left,v0,color,45);
  }
  function lantern(p,t,d){
    const night=hour>=18||hour<5.5;
    p.lantern=null;
    if(!night||d>27||p.role==='kid')return;
    const s=p.yaw, side=p.female?-1:1;
    const lx=p.x+Math.sin(s)*.20+Math.cos(s)*.21*side;
    const lz=p.z+Math.cos(s)*.20-Math.sin(s)*.21*side;
    const ly=p.y+1.04+.025*Math.sin(t*3.1+p.phase);
    p.lantern=[lx,ly,lz];
    // A small paper lantern prop remains geometric, but the person itself is
    // a photographed texture.  Its warm point is included in the existing
    // portable-light list for night reflections and contact light.
    if(typeof ell==='function')ell(lx,ly,lz,.105,.17,.105,0xffd4a1,4);
    if(typeof rod==='function')rod(lx,ly+.08,lz,lx,ly+.23,lz,.012,0x3b2722,1,.01,7);
    lights.push({x:lx,y:ly+.02,z:lz,size:.72,c:[1.0,.46,.16],portable:true});
  }
  function draw(t){
    if(!enabled||!live)return;
    const maxCount=quality>=3?6:quality>=1?6:4;
    const people=hanamiCrowd.people.slice().filter(p=>p&&isFinite(p.x)&&isFinite(p.z));
    people.sort((a,b)=>viewDistance(a)-viewDistance(b));
    let count=0;
    for(const p of people){
      const d=viewDistance(p);
      const limit=quality===0?33:quality===1?44:quality===2?58:72;
      if(d>limit||count++>=maxCount)continue;
      billboard(p,t);
      // Approximate feet for the renderer's existing contact-shadow slots.
      p.contact=[p.x-.10,p.y+.012,p.z,1,p.x+.10,p.y+.012,p.z,1,
        Math.sin(p.yaw),Math.cos(p.yaw),clamp(1-d/20),d];
      lantern(p,t,d);
    }
    for(const p of people.slice(count))p.contact=null,p.lantern=null;
  }
  function init(){
    hanamiCrowd.init();
    enabled=portraitEnabled=new URLSearchParams(location.search).get('people')==='1';
    const check=$('showPeople');
    if(check){
      check.checked=enabled;
      check.onchange=()=>{enabled=portraitEnabled=check.checked};
    }
    dynamic(draw);
  }
  function advance(dt,t){
    if(enabled){
      hanamiCrowd.step(dt,t,hanamiChat.id);
      const performer=hanamiCrowd.people.find(p=>p.id==='f2');
      if(performer&&hanamiChat.id!==performer.id&&typeof soundscape!=='undefined'&&soundscape.taiko)
        soundscape.taiko(performer,worldEye);
    }
    // Conversation no longer moves the camera into an artificial close-up.
    // The player remains at least the normal interaction distance from the
    // photographed billboard and the 2D portrait is shown in the chat sheet.
    if(!hanamiChat.id)return control(dt);
    return {p:[player.x,viewHeight,player.z],yaw:player.yaw,pitch:player.pitch,fov};
  }
  return {init,advance,get visible(){return enabled}};
})();
