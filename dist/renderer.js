function basis(eye,fwd,right,top,zoom,aspect,ortho=false){
 const row=(v,k)=>[v[0]*k,v[1]*k,v[2]*k,-dot(v,eye)*k],x=row(right,1/(zoom*aspect)),y=row(top,1/zoom);
 let a=.075,b=430,z=ortho?row(fwd,1/110):row(fwd,(a+b)/(b-a)),w=ortho?[0,0,0,1]:row(fwd,1);
 if(!ortho)z[3]-=2*a*b/(b-a);
 return new Float32Array([0,1,2,3].flatMap(i=>[x[i],y[i],z[i],w[i]]))
}
function cameraAt(p,yaw,pitch,fov=62,mirror=false){
 let f=[-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],r=[cos(yaw),0,-sin(yaw)],u=cross(r,f);
 if(mirror){p=[p[0],.16-p[1],p[2]];f[1]*=-1;u=mul(cross(r,f),1)}
 let zoom=Math.tan(fov*pi/360);return {eye:p,rightDir:r,topDir:u,forward:f,zoom,aspect:canvas.width/canvas.height,viewProj:basis(p,f,r,u,zoom,canvas.width/canvas.height)}
}
function daylight(hour){
 let h=(hour-6)/24*tau,s=sin(h),day=smooth(-.22,.21,s),evening=1-smooth(0,.51,abs(s));
 let sun=unit([cos(h)*.96,Math.max(.105,abs(s)), .56+.15*sin(h)]);
 const cm=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
 return {sun,day,evening,skyTint:cm(cm([.038,.067,.174],[.247,.47,.655],day),[.37,.31,.61],evening*.82),horizon:cm(cm([.159,.225,.36],[.838,.868,.9],day),[1,.602,.409],evening*.86)}
}
// Size, orientation and leaf tone vary independently of terrain generation.
// Stable source coordinates ensure high and low geometry stay registered.
function varyPlantChunks(m){
 const mats=new Set()
 for(const d of new Set([m.near,m.far])){
   if(!d?.u)continue
   for(let i=8;i<d.size;i+=9)mats.add(d.u[i]>>>24)
 }
 const crown=mats.has(16),low=mats.has(20)
 if(!crown&&!low)return
 for(const chunk of m.chunks.values()){
   const a=chunk.data
   for(let i=0;i<a.length;i+=9){
    const x=a[i],z=a[i+2]
    if(!(hyp(x,z-72)<20||hyp(x,z-8)<21||hyp(x+55,z-33)<22))continue
    const r=rng(Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663))
    const angle=(r()-.5)*(low?1.46:.42),c=cos(angle),s=sin(angle),a0=a[i+4],a1=a[i+5]
    a[i+4]=c*a0-s*a1;a[i+5]=c*a1+s*a0
    a[i+3]*=1+(r()-.5)*(crown?.145:.39)
    const v=.91+r()*.15
    a[i+6]*=v;a[i+7]*=v*(.97+r()*.06);a[i+8]*=v*(.94+r()*.09)
   }
 }
}
function renderer(canvas,gl,pictures=[],T){
 const film=filmPipeline(canvas,gl,T);window.hanamiFilm=film;const baseTextures=[];
 const G=gl,B=G.ARRAY_BUFFER,F=G.FRAMEBUFFER;
 function program(v,f){
  let p=G.createProgram();for(let [code,type] of [[v,G.VERTEX_SHADER],[f,G.FRAGMENT_SHADER]]){
   let s=G.createShader(type);G.shaderSource(s,code);G.compileShader(s);
   if(!G.getShaderParameter(s,G.COMPILE_STATUS))throw Error(G.getShaderInfoLog(s));G.attachShader(p,s);G.deleteShader(s)
  }
  G.linkProgram(p);if(!G.getProgramParameter(p,G.LINK_STATUS))throw Error(G.getProgramInfoLog(p));
  let loc={};for(let j=0;j<G.getProgramParameter(p,G.ACTIVE_UNIFORMS);j++){let u=G.getActiveUniform(p,j);loc[u.name]=[G.getUniformLocation(p,u.name),u.type]}
  const use=v=>{G.useProgram(p);for(let k in loc){
   let [l,t]=loc[k],a=v[k];if(a==null)continue;
   if(t===G.SAMPLER_2D||t===G.SAMPLER_3D||t===G.SAMPLER_2D_ARRAY)G.uniform1i(l,a);else if(t===G.FLOAT_MAT4)G.uniformMatrix4fv(l,false,a);
   else if(t===G.FLOAT_VEC3)G.uniform3fv(l,a);else if(t===G.FLOAT_VEC2)G.uniform2fv(l,a);else G.uniform1f(l,a)
  }}
  use.fade=(a,b,c)=>{if(loc.lodBand)G.uniform3f(loc.lodBand[0],a,b,c)}
  return use
 }
 for(let j=0;j<6;j++){
  let texture=G.createTexture();baseTextures.push(texture);G.activeTexture(G.TEXTURE0+4+j);G.bindTexture(G.TEXTURE_2D,texture);
  G.texImage2D(G.TEXTURE_2D,0,G.SRGB8_ALPHA8,G.RGBA,G.UNSIGNED_BYTE,pictures[j]);
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_S,G.CLAMP_TO_EDGE);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
  G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,G.LINEAR);G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR);
  G.generateMipmap(G.TEXTURE_2D);
  let an=G.getExtension("EXT_texture_filter_anisotropic");if(an)G.texParameterf(G.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(G.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT),touchActive()?2:8))
 }
 const bank=G.TEXTURE_2D_ARRAY,handheld=touchActive()||coarse,mapSize=handheld?512:1024;
 const af=G.getExtension("EXT_texture_filter_anisotropic");
 G.pixelStorei(G.UNPACK_COLORSPACE_CONVERSION_WEBGL,G.NONE);
 const fields=[];
 function arrayMap(slot,images,srgb,dim,rows=dim,wrapY=true){
   const target=G.createTexture();
   fields.push([slot,target]);G.activeTexture(G.TEXTURE0+slot);G.bindTexture(bank,target)
   G.texStorage3D(bank,Math.floor(Math.log2(dim))+1,srgb?G.SRGB8_ALPHA8:G.RGBA8,dim,rows,images.length)
   const cv=document.createElement('canvas');cv.width=dim;cv.height=rows
   let ctx
   images.forEach((src,i)=>{
    if(src.quadrant!==undefined){
     ctx||=cv.getContext('2d')
     const {bitmap,quadrant:q}=src,w=bitmap.width/2,h=bitmap.height/2
     ctx.clearRect(0,0,dim,rows)
     ctx.drawImage(bitmap,(q&1)*w,(q>>1)*h,w,h,0,0,dim,rows)
     src=cv
    }else if(src.width!==dim||src.height!==rows){
     ctx||=cv.getContext('2d')
     ctx.clearRect(0,0,dim,rows);ctx.drawImage(src,0,0,dim,rows);src=cv
    }
    G.texSubImage3D(bank,0,0,0,i,dim,rows,1,G.RGBA,G.UNSIGNED_BYTE,src)
   })
   G.generateMipmap(bank)
   G.texParameteri(bank,G.TEXTURE_MAG_FILTER,G.LINEAR)
   G.texParameteri(bank,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR)
   if(!wrapY)G.texParameteri(bank,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE)
   if(af)G.texParameterf(bank,af.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(G.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT),handheld?2:8))
   cv.width=1;cv.height=1
 }
 const scans=pictures.slice(6,24),tiles=pictures.slice(24,36),n=pictures[24].width
 arrayMap(11,scans.filter((_,i)=>i%3!==0).concat(pictures[46]),false,mapSize)
 const portraits=[49,51,52,53].flatMap(i=>[0,1,2,3].map(quadrant=>({bitmap:pictures[i],quadrant})))
 arrayMap(13,scans.filter((_,i)=>i%3===0).concat(pictures[45],pictures.slice(47,49),pictures[50],portraits,pictures.slice(54,57),pictures.slice(58,63)),true,mapSize)
 arrayMap(14,tiles.filter((_,i)=>i%2===0).concat(pictures.slice(41,45)),true,n)
 arrayMap(15,tiles.filter((_,i)=>i%2!==0),false,n)
 arrayMap(3,pictures.slice(36,41),true,n,n/2,false)
 const measured=G.createTexture();G.activeTexture(G.TEXTURE0+12);G.bindTexture(G.TEXTURE_2D,measured);
 G.texImage2D(G.TEXTURE_2D,0,G.RGB8,256,128,0,G.RGB,G.UNSIGNED_BYTE,readBytes(hdrField));
 G.texParameteri(G.TEXTURE_2D,G.TEXTURE_WRAP_T,G.CLAMP_TO_EDGE);
 G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,G.LINEAR_MIPMAP_LINEAR);
 G.generateMipmap(G.TEXTURE_2D);pictures.length=0;
 const irradiance=G.createTexture();
 G.activeTexture(G.TEXTURE0+10);G.bindTexture(G.TEXTURE_3D,irradiance);
 G.texImage3D(G.TEXTURE_3D,0,G.RGBA8,208,248,32,0,G.RGBA,G.UNSIGNED_BYTE,decodeLighting());
 for(let a of [G.TEXTURE_WRAP_R,G.TEXTURE_WRAP_T,G.TEXTURE_WRAP_S])G.texParameteri(G.TEXTURE_3D,a,G.CLAMP_TO_EDGE);
 for(let a of [G.TEXTURE_MIN_FILTER,G.TEXTURE_MAG_FILTER])G.texParameteri(G.TEXTURE_3D,a,G.LINEAR);
 G.activeTexture(G.TEXTURE0);
 const main=program(vertex,surfaceFS),shade=program(vertex,depthFS),sky=program(screenVS,skyFS),halos=program(glowVS,glowFS);
 let lastStill=null,lastTouch=null,historyPose,historyCount=0,sampleIndex=0;
 let target,reflection,sunlight,sunlightNear,nearVP,behind,lastQ=-1,shadowCenter,shadowTime=-1;
 function release(b){if(b){G.deleteTexture(b.color);G.deleteTexture(b.depth);G.deleteFramebuffer(b.fbo)}}
 function framebuffer(w,h,onlyDepth=false,mips=false){
  let fbo=G.createFramebuffer();G.bindFramebuffer(F,fbo);
  function tex(depth){
   let t=G.createTexture();G.bindTexture(G.TEXTURE_2D,t);
   G.texImage2D(G.TEXTURE_2D,0,depth?G.DEPTH_COMPONENT24:film.fp16?G.RGBA16F:G.RGBA8,w,h,0,depth?G.DEPTH_COMPONENT:G.RGBA,depth?G.UNSIGNED_INT:film.fp16?G.HALF_FLOAT:G.UNSIGNED_BYTE,null);
   for(let k of [G.TEXTURE_WRAP_S,G.TEXTURE_WRAP_T])G.texParameteri(G.TEXTURE_2D,k,G.CLAMP_TO_EDGE);
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MIN_FILTER,depth?G.NEAREST:mips?G.LINEAR_MIPMAP_LINEAR:G.LINEAR);
   G.texParameteri(G.TEXTURE_2D,G.TEXTURE_MAG_FILTER,depth?G.NEAREST:G.LINEAR);
   G.framebufferTexture2D(F,depth?G.DEPTH_ATTACHMENT:G.COLOR_ATTACHMENT0,G.TEXTURE_2D,t,0);return t
  }
  let depth=tex(true),color=onlyDepth?null:tex(false);
  if(onlyDepth){G.drawBuffers([G.NONE]);G.readBuffer(G.NONE)}
  if(G.checkFramebufferStatus(F)!==G.FRAMEBUFFER_COMPLETE)throw Error('無法建立繪圖緩衝區');
  return {fbo,w,h,color,depth}
 }
 function size(){
  let handheld=touchActive(),px=innerWidth*innerHeight;
  let samples=handheld?[.86,1.26,1.65,2.24]:[.88,1.14,1.52,2.5];
  let dpr=Math.min(Math.max(devicePixelRatio,handheld?1:[.84,1,1.14,1.85][quality]),samples[quality],Math.sqrt((handheld?[.46,.78,1.38,2.1]:[.78,1.44,3.2,11.5])[quality]*1e6/px))*(handheld?mobileScale:1);
  let w=shot4K?3840:Math.max(2,Math.round(innerWidth*dpr)),h=shot4K?2160:Math.max(2,Math.round(innerHeight*dpr));
  if(w===canvas.width&&h===canvas.height&&lastQ===quality&&lastStill===shot4K&&lastTouch===handheld)return;
  lastStill=shot4K;lastTouch=handheld;
  lastQ=quality;canvas.width=w;canvas.height=h;
  historyCount=0;historyPose=null;
  [reflection,sunlight,sunlightNear,behind].forEach(release);
  target=film.resize(w,h,quality===3&&!handheld&&!shot4K);
  behind=null;G.activeTexture(G.TEXTURE0);
  let scale=(handheld?[.21,.30,.36,.47]:[.25,.33,.48,.69])[quality];reflection=framebuffer(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)));
  let n=Math.min(G.getParameter(G.MAX_TEXTURE_SIZE),(handheld?[640,960,1536,2048]:[896,1536,2560,4096])[quality]);
  sunlight=framebuffer(n,n,true);sunlightNear=framebuffer(n,n,true);shadowTime=-1;lastReflect=-100
 }
 function send(data,buf,stream=false){buf=buf||G.createBuffer();G.bindBuffer(B,buf);G.bufferData(B,data,stream?G.STREAM_DRAW:G.STATIC_DRAW);return buf}
 // Pack unit normals as signed normalized bytes and texture coordinates in binary16.
 // Positions retain their original precision so floor and door seams remain coincident.
 // Actual bounding boxes for packed meshes, expanded by wind displacement.
 function bounds(d){
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(let i=0;i<d.size;i+=9){
    const a=d.a[i],b=d.a[i+1],c=d.a[i+2];
    x=Math.min(x,a);y=Math.min(y,b);z=Math.min(z,c);
    X=Math.max(X,a);Y=Math.max(Y,b);Z=Math.max(Z,c)
  }
  return {x:(x+X)/2,y:(y+Y)/2,z:(z+Z)/2,w:(X-x)/2,h:(Y-y)/2,d:(Z-z)/2}
 }
 function chunkBounds(m,data){
  let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
  for(const {box:b} of new Set([m.near,m.far])){
    if(!b)continue;
    for(let j=0;j<data.length;j+=9){
      let s=data[j+3],a=data[j+4]*s,c=data[j+5]*s;
      let i=data[j]+b.x*a+b.z*c,k=data[j+2]-b.x*c+b.z*a,l=data[j+1]+s*b.y;
      let w=abs(a)*b.w+abs(c)*b.d,d=abs(a)*b.d+abs(c)*b.w,h=abs(s)*b.h;
      x=Math.min(x,i-w);y=Math.min(y,l-h);z=Math.min(z,k-d);
      X=Math.max(X,i+w);Y=Math.max(Y,l+h);Z=Math.max(Z,k+d)
    }
  }
  if(!Number.isFinite(X))return null;
  return {x:(x+X)/2,y:(y+Y)/2,z:(z+Z)/2,w:(X-x)/2,h:(Y-y)/2,d:(Z-z)/2}
 }
 function testFrustum(matrix){
  const planes=[];
  for(let j=0;j<3;j++)for(const s of [-1,1]){
   const a=matrix[3]+s*matrix[j],b=matrix[7]+s*matrix[4+j],c=matrix[11]+s*matrix[8+j];
   planes.push([a,b,c,matrix[15]+s*matrix[12+j],abs(a),abs(b),abs(c)])
  }
  return box=>{
   if(!box)return true;
   for(let p of planes){
    if(p[0]*box.x+p[1]*box.y+p[2]*box.z+p[3]+p[4]*(box.w+.28)+p[5]*(box.h+.12)+p[6]*(box.d+.28)<0)return false
   }
   return true
  }
 }
 function compact(d){
  if(!d||d.compact||!d.a)return;
  if(d.size)d.box=bounds(d);
  const n=d.size/9,source=d.u,words=new Uint32Array(n*6);
  const half=(v)=>{
   let a=v>>>16&32768,e=(v>>>23&255)-112;
   if(e<1)return a;
   if(e>=31)return a|31743;
   return a|((e<<10)+(((v&8388607)+4096)>>>13))
  };
  for(let i=0,j=0;i<d.size;i+=9,j+=6){
   words[j]=source[i];words[j+1]=source[i+1];words[j+2]=source[i+2];
   words[j+3]=(Math.round(d.a[i+3]*127)&255)|((Math.round(d.a[i+4]*127)&255)<<8)|((Math.round(d.a[i+5]*127)&255)<<16);
   words[j+4]=half(source[i+6])|(half(source[i+7])<<16);
   words[j+5]=source[i+8]
  }
  d.compact=true;d.a=words;d.u=null
 }
 function upload(d,stream=false){
  if(!d||(!stream&&d.buf))return;
  d.count=d.size/9;if(!stream)compact(d);
  if(d.count)d.buf=send(stream?d.a.subarray(0,d.size):d.a,d.buf,stream);
  if(!stream){d.a=null;d.u=null}
 }
 upload(wet);
 // Compact each cell as soon as geometry generation is complete.
 for(let d of cells.values())compact(d);
 let scratch=new Float32Array(65536);
 for(let m of models){varyPlantChunks(m);m.batch=[];upload(m.near);upload(m.far);for(let d of m.chunks.values()){
  d.box=chunkBounds(m,d.data);d.amount=d.data.length/9;d.data=new Float32Array(d.data)
 }}
 const moving=new MeshData(120000),baseLights=lights.length;
 let glowBuffer,draws,tris;
 function attr(n,size,offset,stride=36,byte=false,div=0){
  G.enableVertexAttribArray(n);G.vertexAttribPointer(n,size,byte?G.UNSIGNED_BYTE:G.FLOAT,byte,stride,offset);G.vertexAttribDivisor(n,div)
 }
 function mesh(d){
  G.bindBuffer(B,d.buf);
  if(d.compact){
   attr(0,3,0,24);
   G.enableVertexAttribArray(1);G.vertexAttribPointer(1,3,G.BYTE,true,24,12);G.vertexAttribDivisor(1,0);
   G.enableVertexAttribArray(2);G.vertexAttribPointer(2,2,G.HALF_FLOAT,false,24,16);G.vertexAttribDivisor(2,0);
   attr(3,4,20,24,true);return
  }
  attr(0,3,0);attr(1,3,12);attr(2,2,24);attr(3,4,32,36,true)
 }
 function defaults(){
  for(let j=4;j<=6;j++)G.disableVertexAttribArray(j);
  G.vertexAttrib4f(4,0,0,0,1);G.vertexAttrib2f(5,1,0);G.vertexAttrib3f(6,1,1,1)
 }
 function single(d){if(d&&!d.buf)upload(d);if(d&&d.count){mesh(d);G.drawArrays(G.TRIANGLES,0,d.count);draws++;tris+=d.count/3}}
 function pass(v,depth=false,mir=false){
  const [x,y,z]=v.eye,f=v.forward,r=v.rightDir,far=mir?[34,43,68,102][quality]:[76,105,151,205][quality];
  const inside=testFrustum(depth?lastVP:v.viewProj);
  let visible=(d,radius=22,range=far)=>{
   if(!inside(d.box))return false;
   let a=d.x-x,b=d.z-z;
   if(depth)return (d.x-shadowCenter[0])**2+(d.z-shadowCenter[2])**2<(radius+[24,30,39,44][quality])**2;
   let dist=a*a+b*b;
   if(dist>(range+radius)**2)return false;
   let along=a*f[0]+b*f[2],side=Math.abs(a*r[0]+b*r[2]);
   return (along> -radius-abs(f[1])*50)&&side<radius*1.75+Math.max(along+abs(f[1])*45,0)*v.aspect*v.zoom
  };
  defaults();
  const visibleCells=[];
  for(let d of cells.values()){
   if(d.ridge){if(!depth)single(d);continue}
   if(d.trim && (d.x-x)**2+(d.z-z)**2>([27,39,62,91][quality]*(depth||mir?.79:1))**2)continue;
   if(visible(d,19))visibleCells.push(d)
  }
  const squared=d=>(d.x-x)**2+(d.z-z)**2;
  visibleCells.sort((a,b)=>squared(a)-squared(b));
  for(const d of visibleCells)single(d);
  single(moving);
  for(let m of models){
   // Combine the visible subregions per model and detail level into contiguous instance draws.
   // Keep separate buffers for the main view, the mirror and the light projection.
   let passId=depth?1:mir?2:0,nearList=[],farList=[],mobile=quality<2;
   const cutoff=m.range*[.5,.66,1,1.31][quality],fade=!depth&&!mir&&m.near!==m.far&&m.far.count&&m.range>=25;
   const width=Math.min(5,cutoff*.12);
   for(let d of m.chunks.values()){
    if(!visible(d,m.range<25?9:15,Math.min(far,m.cull)))continue;
    let length=hyp(d.x-x,d.z-z);
    if(mobile&&m.range<25&&length>(quality===0?46:66))continue;
    if(length>m.cull+9||((depth||mir)&&m.range<25&&length>[19,25,39,54][quality]))continue;
    let high=length<m.range*[.5,.66,1,1.31][quality]*(depth||mir?(mobile?.34:.65):1);
    if(m.range===9.5&&((depth||mir)||mobile&&length>4.8))high=false;
    if(fade){
     if(length<cutoff+width+12.74)nearList.push(d);
     if(length>cutoff-width-12.74)farList.push(d)
    }else if(high||m.far===m.near)nearList.push(d);else if(m.far.count)farList.push(d)
   }
   const sendList=(list,model,key)=>{
    if(!list.length||!model.count)return;
    let slot=m.batch[key];
    if(!slot||slot.list.length!==list.length||list.some((x,i)=>slot.list[i]!==x)){
     let count=0;
     for(let d of list){
      if(count+d.data.length>scratch.length){let old=scratch;scratch=new Float32Array((count+d.data.length)*2);scratch.set(old)}
      scratch.set(d.data,count);count+=d.data.length
     }
     let buf=send(scratch.subarray(0,count),slot?.buf,true);
     slot=m.batch[key]={list,buf,count:count/9}
    }
    if(fade)main.fade(cutoff-width,cutoff+width,model===m.near?1:-1);
    mesh(model);G.bindBuffer(B,slot.buf);attr(4,4,0,36,false,1);attr(5,2,16,36,false,1);attr(6,3,24,36,false,1);
    G.drawArraysInstanced(G.TRIANGLES,0,model.count,slot.count);draws++;tris+=model.count*slot.count/3
   };
   sendList(nearList,m.near,2*passId);sendList(farList,m.far,2*passId+1);
   if(fade)main.fade(0,0,0)
  }
  defaults()
 }
 function bind(i,t){G.activeTexture(G.TEXTURE0+i);G.bindTexture(G.TEXTURE_2D,t)}
 function start(b){G.bindFramebuffer(F,b?b.fbo:null);G.viewport(0,0,b?b.w:canvas.width,b?b.h:canvas.height);G.depthMask(true);G.clear(G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT)}
 function scene(v,b,reflect){
  start(b);G.disable(G.DEPTH_TEST);G.depthMask(false);sky(v);G.drawArrays(G.TRIANGLES,0,3);
  G.depthMask(true);G.enable(G.DEPTH_TEST);main(v);pass(v,false,reflect)
 }
 function spots(v){
  let list=[];
  for(let a of lights){if(hyp(v.eye[0]-a.x,v.eye[2]-a.z)>94)continue;
   list.push(a.x,a.y,a.z,a.size,(a.c>>16&255)/255,(a.c>>8&255)/255,(a.c&255)/255)}
  if(!list.length)return;
  halos(v);glowBuffer=send(new Float32Array(list),glowBuffer,true);
  // Opaque views can skip water entirely. Point lights must still add radiance,
  // otherwise their black transparent borders overwrite the colour attachment.
  attr(0,4,0,28);attr(1,3,16,28);G.depthMask(false);
  G.enable(G.BLEND);G.blendEquation(G.FUNC_ADD);G.blendFunc(G.ONE,G.ONE);
  G.drawArrays(G.POINTS,0,list.length/7);G.depthMask(true);G.disable(G.BLEND)
 }
 let shadowHr=-100,lastVP,lastReflect=-100,oldAngle=0,oldPitch=0,oldPosition,oldHour=-5;
 function frame(cam,t,dt){
  size();draws=tris=0;
  G.bindVertexArray(null)
  baseTextures.forEach((tex,i)=>bind(4+i,tex))
  bind(12,measured);G.activeTexture(G.TEXTURE0+10);G.bindTexture(G.TEXTURE_3D,irradiance)
  for(const [key,tex] of fields){G.activeTexture(G.TEXTURE0+key);G.bindTexture(bank,tex)}
  G.disable(G.CULL_FACE);G.activeTexture(G.TEXTURE0);
  lights.length=baseLights;moving.size=0;live=moving;
  for(let p of doors)slide(p);for(let fn of updates)fn(t,dt);
  live=null;upload(moving,true);
  let {p,yaw,pitch,fov}=cam,v=cameraAt(p,yaw,pitch,fov),skyState=daylight(hour),{sun}=skyState;
  let angle=sin(t*.084)*1.16+.38,intensity=.68+.23*sin(t*.57)+.11*cos(t*1.02);
  const temporal=quality===3&&!touchActive()&&!shot4K;
  if(temporal){
    const pose=[p[0],p[1],p[2],yaw,pitch,fov,hour,focus,exposure,aperture,power];
    if(!historyPose||pose.some((x,i)=>abs(x-historyPose[i])>.00018))historyCount=0;
    else historyCount=Math.min(historyCount+1,6);
    historyPose=pose;
    // Jitter only at rest. Reject all history as soon as camera or lens parameters change.
    if(historyCount){
     const j=sampleIndex++%8,dx=([.5,.25,.75,.125,.625,.375,.875,.0625][j]-.5)*2/canvas.width,
     dy=([.333,.667,.111,.444,.778,.222,.556,.889][j]-.5)*2/canvas.height;
     for(let i=0;i<16;i+=4){v.viewProj[i]+=dx*v.viewProj[i+3];v.viewProj[i+1]+=dy*v.viewProj[i+3]}
    }
  }else historyCount=0;
  let base={bufferScale:film.bufferScale,skyline:3,scanColor:13,finishColor:14,finishDetail:15,lodBand:[0,0,0],temporalWeight:historyCount/(historyCount+1),...skyState,time:t,wind:[cos(angle)*intensity,sin(angle)*intensity],quality,power,exposure,focus,aperture,pixel:[1/canvas.width,1/canvas.height],shadeMap:0,mirrorTex:1,colorMap:2,depthMap:3,clipY:0};
  // Pack the six closest pairs of sandals and their lantern positions.
  const contacts=festival.visible?hanamiCrowd.people.filter(q=>q.contact).sort((a,b)=>a.contact[11]-b.contact[11]):[]
  for(let k=0;k<6;k++){
   const q=contacts[k]
   base['sole'+k]=q?[...q.contact,...(q.lantern||[0,0,0]),q.lantern?1:0]:new Float32Array(16)
  }
  let closest=lights.slice(0,baseLights).concat(lights.slice(baseLights).filter(l=>l.portable)).map(l=>[l.x,l.y,l.z]).sort((a,b)=>dot(sub(a,p),sub(a,p))-dot(sub(b,p),sub(b,p)));
  Object.assign(base,{lampA:closest[0],lampB:closest[1],lampC:closest[2],lampD:closest[3],surfaceAtlas:4,flowers:5,leafTex:6,pineTex:7,grassTex:8,wearAtlas:9,lightField:10,scanMap:11,fieldLight:12});
  for(let j=0;j<4;j++)bind(j,null);
  G.disable(G.BLEND);G.enable(G.DEPTH_TEST);G.depthFunc(G.LEQUAL);
  const outerRadius=[18,25,33,37][quality],innerRadius=[7.2,9.5,12.8,15.5][quality];
  const lightY=Math.min(p[1],21);
  if(shadowTime<0||!nearVP||shot4K||abs(shadowHr-hour)>.075||abs(t-shadowTime)>[.24,.15,.085,.035][quality]||
    hyp(p[0]-shadowCenter[0],lightY-shadowCenter[1],p[2]-shadowCenter[2])>innerRadius*.24){
   shadowTime=t;shadowHr=hour;shadowCenter=[p[0],lightY,p[2]];
   const f=mul(sun,-1),r=unit(cross(f,up)),u=cross(r,f);
   // Snap the projection in light space, independently on each map's texel grid.
   function lightMatrix(center,radius,map){
    const matrix=basis(center,f,r,u,radius,1,true);
    matrix[12]=Math.round(matrix[12]*map.w*.5)*2/map.w;
    matrix[13]=Math.round(matrix[13]*map.h*.5)*2/map.h;
    return matrix
   }
   const wide=lightMatrix(shadowCenter,outerRadius,sunlight);
   const ahead=innerRadius*.45;
   nearVP=lightMatrix([p[0]+v.forward[0]*ahead,lightY,p[2]+v.forward[2]*ahead],innerRadius,sunlightNear);
   G.enable(G.POLYGON_OFFSET_FILL);
   G.polygonOffset(1.1,2);
   // The depth pass reads lastVP when testing each caster's bounding box.
   for(const [map,projection] of [[sunlightNear,nearVP],[sunlight,wide]]){
    lastVP=projection;
    start(map);shade({...v,...base,viewProj:projection});pass(v,true)
   }
   G.disable(G.POLYGON_OFFSET_FILL);
  }
  base.sunProj=lastVP;base.nearProj=nearVP;base.nearShade=2;
  base.cascadeRadius=[innerRadius,outerRadius];
  // The post pass uses unit 2 for the scene colour, including on cached frames.
  bind(0,sunlight.depth);bind(2,sunlightNear.depth);
  let m={...base,...cameraAt(p,yaw,pitch,fov,true),clipY:1};
  const facingPond=-p[0]*v.forward[0]+(37-p[2])*v.forward[2];
  if((facingPond> -10&&hyp(p[0],p[2]-37)<83||shot4K)&&
    (t-lastReflect>=[.114,.063,.031,0][quality]||shot4K||abs(yaw-oldAngle)>.03||abs(pitch-oldPitch)>.025||abs(oldHour-hour)>.35||!oldPosition||hyp(p[0]-oldPosition[0],p[2]-oldPosition[2])>.65)){
     scene(m,reflection,true);lastReflect=t;oldAngle=yaw;oldPitch=pitch;oldPosition=p.slice();oldHour=hour
  }
  bind(1,reflection.color);v={...v,...base};
  scene(v,target,false);
  // Resolve opaque colour and depth before water to avoid texture feedback.
  if(wet&&testFrustum(v.viewProj)(wet.box)){
   if(!behind){
    G.activeTexture(G.TEXTURE0+6);behind=framebuffer(target.w,target.h)
   }
   G.bindFramebuffer(G.READ_FRAMEBUFFER,target.fbo);G.bindFramebuffer(G.DRAW_FRAMEBUFFER,behind.fbo)
   G.blitFramebuffer(0,0,target.w,target.h,0,0,target.w,target.h,G.COLOR_BUFFER_BIT|G.DEPTH_BUFFER_BIT,G.NEAREST)
   G.bindFramebuffer(F,target.fbo);bind(6,behind.color);bind(7,behind.depth)
   G.enable(G.BLEND);G.blendFunc(G.SRC_ALPHA,G.ONE_MINUS_SRC_ALPHA);G.depthMask(false);single(wet);G.depthMask(true)
   bind(6,baseTextures[2]);bind(7,baseTextures[3])
  }
  spots(v);G.disable(G.BLEND);G.disable(G.DEPTH_TEST);
  start(null);bind(2,target.color);G.generateMipmap(G.TEXTURE_2D);
  let z=dot(sun,v.forward),k=.5/Math.max(z,.02)/v.zoom;
  film.present({...v,solar:[.5+dot(sun,v.rightDir)*k/v.aspect,.5+dot(sun,v.topDir)*k,clamp(z)]},temporal);
  return {draws,tris:Math.round(tris)}
 }
 return frame
}
