// 花見・神隱之境  空間環境音。所有聲音都由 Web Audio 在首次操作後合成。
const soundscape=(()=>{
 let ac,master,air,rustle,river,spray,wind,leaf,enabled=true,next=[],noise;
 const rnd=(a,b)=>a+(b-a)*Math.random(),clamp=x=>Math.max(0,Math.min(1,x));
 function link(node,to){node.connect(to);return node}
 function gain(v,to=master){let g=link(ac.createGain(),to);g.gain.value=v;return g}
 function stereo(x,to){
   if(!ac.createStereoPanner)return to;
   let p=link(ac.createStereoPanner(),to);p.pan.value=Math.max(-.9,Math.min(.9,x));return p
 }
 function filter(type,hz,Q,to){
   let f=link(ac.createBiquadFilter(),to);f.type=type;f.frequency.value=hz;f.Q.value=Q;return f
 }
 function bed(type,hz,q,pan){
   let volume=gain(0,stereo(pan,master)),f=filter(type,hz,q,volume),s=link(ac.createBufferSource(),f);
   s.buffer=noise;s.loop=true;s.start(0,Math.random()*4);
   return {volume:volume.gain,hz:f.frequency}
 }
 function start(){
   if(!enabled)return;
   if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return}
   let Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
   try{
     ac=new Context();master=gain(0,ac.destination);
     noise=ac.createBuffer(1,Math.floor(ac.sampleRate*5),ac.sampleRate);
     let y=noise.getChannelData(0);for(let i=0;i<y.length;i++)y[i]=2*Math.random()-1;
     air=bed('lowpass',375,.54,0);rustle=bed('bandpass',2350,1.1,-.38);
     river=bed('lowpass',1370,.63,.19);spray=bed('bandpass',4470,.78,-.12);
     wind=bed('bandpass',416,1.4,.4);leaf=bed('bandpass',6040,1.7,.44);
     master.gain.setTargetAtTime(.48,ac.currentTime,.52);
     if(ac.state==='suspended')ac.resume().catch(()=>{});
   }catch(_){ac=null}
 }
 function toggle(on){enabled=!!on;if(enabled)start();
   if(ac&&master)master.gain.setTargetAtTime(enabled?.48:0,ac.currentTime,.09)
 }
 function pulse(t,s,a,d,v,pan){
   let g=gain(0,stereo(pan,master));
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);
   g.gain.exponentialRampToValueAtTime(.000005,t+d);
   g.gain.setValueAtTime(0,t+d+.01);
   s.connect(g);return g
 }
 function pure(t,f,end,d,v,pan,a=.009,mid=0){
   let o=ac.createOscillator();
   o.frequency.setValueAtTime(f,t);if(mid)o.frequency.exponentialRampToValueAtTime(mid,t+d*.31);
   o.frequency.exponentialRampToValueAtTime(end,t+d*.8);
   pulse(t,o,a,d,v,pan);o.start(t);o.stop(t+d+.02)
 }
 function grain(t,hz,q,d,v,pan){
   let b=ac.createBufferSource();b.buffer=noise;
   let f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=q;b.connect(f);
   pulse(t,f,Math.min(.018,d*.13),d,v,pan);
   b.start(t,Math.random()*3,d+.015)
 }
 function chime(f=523){
   if(!enabled||!ac)return;
   let t=ac.currentTime;
   for(let [m,d,v] of [[1,1.91,.041],[1.006,1.59,.022],[2.714,.93,.012],[4.09,.62,.005]])pure(t,f*m,f*m,d,v,0,.012)
 }
 function step(x,z,run){
   if(!enabled||!ac)return;
   let t=ac.currentTime,p=rnd(-.16,.16),v=run?1.13:.84;
   let wood= Math.abs(x)<24&&z<1&&z>-38 || x>30&&x<42&&z<18&&z>-33 ||
       x< -32&&x> -45&&z<15&&z> -39|| Math.abs(x)>5.8&&Math.abs(x)<15&&z>79&&z<107;
   let stone=Math.abs(x)<3.7&&z>1||Math.abs(x+32)<2&&z< -42;
   pure(t,rnd(99,131),52,.155,.067*v,p,.004);
   if(wood){
     let f=rnd(196,229);pure(t,f,f*.91,.184,.037*v,p,.004);
     pure(t,f*2.67,f*2.31,.079,.017*v,p,.003);grain(t,890,1.4,.088,.078*v,p)
   }else{
     grain(t,stone?631:421,.8,.106,.158*v,p);
     grain(t+.045,stone?2791:rnd(1380,3020),1.38,.177,.067*v,p);
     if(!stone)grain(t+.079,4860,1.65,.146,.029*v,p)
   }
 }
 function update(x,z,h,t){
   if(!ac||!enabled||ac.state!=='running')return;
   let n=ac.currentTime;
   if(n<(next[0]||0))return;
   next[0]=n+.095;
   let dist=(a,b,r)=>1/(1+((x-a)**2+(z-b)**2)/r**2);
   let water=Math.max(dist(19,25,12),dist(0,37,9),dist(24,-65,16),dist(40,-70,13));
   let bamboo=dist(-22,-61,17);
   let day=clamp((Math.cos((h-12.3)*Math.PI/12)+.1)*2.1),night=1-day;
   let gust=.5+.27*Math.sin(t*.311)+.145*Math.sin(t*.719+1.1)+.074*Math.sin(t*1.724);
   let set=(p,y)=>p.setTargetAtTime(y,n,.24);
   set(air.volume,.107+.235*gust);set(air.hz,228+gust*259);
   set(wind.volume,.034+gust*.068);set(wind.hz,282+gust*173);
   set(rustle.volume,(.012+.041*gust)*(1+bamboo*.47));set(rustle.hz,1571+gust*1023);
   set(leaf.volume,.005+.011*gust*(1+bamboo));set(leaf.hz,5500+720*Math.sin(t*1.41));
   set(river.volume,water*(.211+.022*Math.sin(t*.879)));
   set(spray.volume,water*(.044+.007*Math.sin(t*2.93)));
   if(day>.1&&n>=(next[1]||0)){
      let f=rnd(1260,2090),p=rnd(-.81,.81),v=rnd(.021,.048)*day;
      let pattern=Math.random()<.52?[[0,1,1.45,.36,1.3],[.31,1.25,.83,.47,1.56]]:
       [[0,.81,1.17,.27,1.16],[.23,1,1.32,.18,1.37],[.36,1,1.28,.17,1.36],[.51,1.17,.75,.36,1.31]];
      for(let [u,a,b,d,m] of pattern){
        pure(n+u,f*a,f*b,d,v,p,.039,f*m);
        pure(n+u,2*f*a,2*f*b,d*.93,v*.116,p,.037,2*f*m)
      }
      next[1]=n+rnd(2.32,7.65)
   }
   if(night>.1&&n>=(next[2]||0)){
     let f=rnd(3630,4540),p=rnd(-.83,.83);
     for(let j=0;j<3;j++)for(let i=0;i<4;i++)
       pure(n+j*.272+i*.031,f,f*1.029,.032,.012*night,p,.008);
     next[2]=n+rnd(1.31,3.59)
   }
   if(bamboo>.18&&n>=(next[3]||0)){
      let p=rnd(-.55,.55),f=rnd(335,447);
      for(let i=0;i<2;i++){
        let u=n+.132*i,r=f*(1-i*.14);
        pure(u,r,r*.954,.228,.061*bamboo,p,.003);
        pure(u,r*2.31,r*2.27,.104,.029*bamboo,p,.002);
        grain(u,1673,1.19,.051,.093*bamboo,p)
      }
      next[3]=n+rnd(3.26,8.44)
   }
   if(water>.28&&n>=(next[4]||0)){
      let f=rnd(380,931);
      pure(n,f,f*rnd(1.35,1.88),.136,.014*water,rnd(-.56,.56),.013);
      next[4]=n+rnd(.133,.721)
   }
 }
 let lastStrike=-1
 function taiko(person,ear){
   const strike=Math.floor(person.perform/.43)
   if(strike===lastStrike)return
   lastStrike=strike
   const d=Math.hypot(person.x-ear[0],person.z-ear[2])
   if(!enabled||!ac||d>26||ac.state!=='running')return
   const t=ac.currentTime,amount=.33*(1-d/26)**2*(strike%4===0?1:.61)
   const pan=.54*Math.tanh((person.x-ear[0])*.32)
   pure(t,164,74,.74,amount,pan,.004,85)
   pure(t,222,121,.33,amount*.42,pan,.002,131)
   grain(t,1204,.8,.086,amount*.44,pan)
 }
 return {start,toggle,update,chime,step,taiko}
})();
function audioStart(){soundscape.start()}
function audioSet(enabled){soundscape.toggle(enabled)}
function audioUpdate(x,z,hour,timeSeconds){soundscape.update(x,z,hour,timeSeconds)}
function chime(freq){soundscape.chime(freq)}
function footstep(x,z,run){soundscape.step(x,z,run)}
