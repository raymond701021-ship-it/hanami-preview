// One context. The world streams packed geometry through WebGL 2 into a Three.js
// render target. The final triangle is a Three.js pass working on linear radiance.
function filmPipeline(canvas,gl,T){
 const output=new T.WebGLRenderer({canvas,context:gl,antialias:false,alpha:false})
 output.autoClear=false
 output.outputColorSpace=T.SRGBColorSpace
 output.toneMapping=T.ACESFilmicToneMapping
 const fp16=!!gl.getExtension('EXT_color_buffer_float')
 const bufferScale=fp16?1:.32
 const scene=new T.Scene(),camera=new T.Camera(),geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 const uniforms={}
 for(const k of ['colorMap','depthMap','historyTex','temporalWeight','toneMappingExposure','bufferScale',
  'solar','pixel','day','evening','time','aspect','zoom','focus','quality','exposure','aperture',
  'gradeMode','grainStrength','vignette','handheld','focalMM'])uniforms[k]={value:0}
 const clean=s=>s.replace(/^#version 300 es\s*/,'')
 const material=new T.RawShaderMaterial({uniforms,vertexShader:clean(screenVS),fragmentShader:clean(postFS),
    glslVersion:T.GLSL3,blending:T.NoBlending,depthTest:false,depthWrite:false,side:T.DoubleSide})
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false;scene.add(mesh)
 let target,history
 const state={gradeMode:0,grainStrength:.0039,vignette:.16,handheld:false,focalMM:28}
 const presets=Object.freeze({
  '晨霧底片':{gradeMode:0,grainStrength:.0035,vignette:.13},
  '春日柔光':{gradeMode:1,grainStrength:.0028,vignette:.10},
  '黃昏暖調':{gradeMode:2,grainStrength:.0042,vignette:.16},
  '夜雨冷調':{gradeMode:3,grainStrength:.0054,vignette:.21}
 })
 function setPreset(name){Object.assign(state,presets[name]||presets['晨霧底片']);return state}
 function setLens(mm){state.focalMM=Math.max(28,Math.min(85,+mm||28));return state.focalMM}
 function handheldOffset(t){
  if(!state.handheld)return [0,0]
  return [.00034*Math.sin(t*2.17)+.00017*Math.sin(t*5.71),
   .00024*Math.sin(t*1.63+.8)+.00012*Math.sin(t*6.11)]
 }
 function detach(){
  output.resetState()
  gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.CULL_FACE)
  gl.colorMask(true,true,true,true)
 }
 function resize(w,h,temporal){
  if(target)target.dispose()
  if(history)history.dispose()
  output.setSize(w,h,false)
  const depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType)
  depthTexture.minFilter=depthTexture.magFilter=T.NearestFilter
  target=new T.WebGLRenderTarget(w,h,{
    depthTexture,depthBuffer:true,stencilBuffer:false,type:fp16?T.HalfFloatType:T.UnsignedByteType,
    format:T.RGBAFormat,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,
    colorSpace:T.LinearSRGBColorSpace,generateMipmaps:true
  })
  target.texture.generateMipmaps=true
  output.setRenderTarget(target)
  const fbo=gl.getParameter(gl.FRAMEBUFFER_BINDING)
  const color=gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME)
  if(!fbo||!color||gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
    throw Error('無法建立 HDR 畫面')
  output.setRenderTarget(null)
  history=new T.FramebufferTexture(temporal?w:1,temporal?h:1)
  // The opaque canvas supplies RGB8. copyTexSubImage2D cannot supply a
  // missing alpha channel to an RGBA8 history texture. TAA reads only RGB.
  if(temporal){
   history.format=T.RGBFormat
   history.internalFormat='RGB8'
  }
  history.minFilter=history.magFilter=T.LinearFilter
  history.generateMipmaps=false
  uniforms.colorMap.value=target.texture;uniforms.depthMap.value=target.depthTexture
  uniforms.historyTex.value=history
  detach()
  return {fbo,color,w,h}
 }
 function present(v,temporal){
  detach()
  // Sunny 16 reference at ISO 100. EV and the light calibration are in stops.
  const ev100=Math.log2(16*16*125)-Math.log2(Math.max(.001,v.exposure))
  const onApproach=Math.abs(v.eye[0])<11&&v.eye[2]>=1&&v.eye[2]<=23
  const adaptation=onApproach?Math.min(1,(v.eye[2]-1)*.45,(23-v.eye[2])*.45,(11-Math.abs(v.eye[0]))*.36):0
  output.toneMappingExposure=.89*(1+.34*(1-v.day)*adaptation)*Math.pow(2,Math.log2(32000)-ev100)
  uniforms.toneMappingExposure.value=output.toneMappingExposure
  for(const key of ['temporalWeight','solar','pixel','day','evening','time','aspect','zoom','focus','quality','exposure','aperture'])uniforms[key].value=v[key]
  uniforms.gradeMode.value=v.gradeMode??state.gradeMode
  uniforms.grainStrength.value=v.grainStrength??state.grainStrength
  uniforms.vignette.value=v.vignette??state.vignette
  uniforms.handheld.value=state.handheld?1:0
  uniforms.focalMM.value=v.focalMM??state.focalMM
  uniforms.bufferScale.value=bufferScale
  output.setRenderTarget(null);output.render(scene,camera)
  if(temporal)output.copyFramebufferToTexture(history)
  detach()
 }
 detach()
 return {resize,present,fp16,bufferScale,state,presets,setPreset,setLens,handheldOffset}
}
