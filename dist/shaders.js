// All atmospheric effects and materials are evaluated in the renderer. No network resources.
const shaderHead=`#version 300 es
precision highp float;
precision highp int;
uniform float time,day,evening,power,aspect,zoom,quality,clipY,exposure,aperture,focus;
uniform vec3 eye,sun,skyTint,horizon,forward,rightDir,topDir;
uniform vec2 pixel,wind;
uniform mat4 viewProj,sunProj;
uniform float bufferScale;
uniform vec3 lodBand;
uniform highp sampler2D shadeMap,mirrorTex,colorMap,depthMap,surfaceAtlas,flowers,leafTex,pineTex,grassTex,wearAtlas;
uniform vec3 lampA,lampB,lampC,lampD;

vec3 fromSRGB(vec3 c){return mix(c/12.92,pow(max((c+.055)/1.055,vec3(0.)),vec3(2.4)),step(.04045,c));}
vec3 toSRGB(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));}
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vnoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .52*vnoise(p)+.26*vnoise(p*2.08)+.14*vnoise(p*4.27)+.08*vnoise(p*8.8);}
vec3 fogColor(vec3 r){return fromSRGB(horizon)+vec3(.28,.14,.04)*pow(max(dot(sun,r),0.),6.)*(.25+day);}
`;
const vertex=shaderHead+`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec4 rgba;
layout(location=4) in vec4 offsetSize;
layout(location=5) in vec2 rotation;
layout(location=6) in vec3 tint;
out vec3 P,N,C;
out vec2 U;
flat out int M;
flat out float lodKeep;
void main(){
 mat2 R=mat2(rotation.x,-rotation.y,rotation.y,rotation.x);
 P=pos*offsetSize.w;P.xz=R*P.xz;P+=offsetSize.xyz;
 N=normal;N.xz=R*N.xz;
 U=uv;M=int(rgba.a*255.+.5);C=rgba.rgb*tint;
 if(M==7||M==8||M==22||M==16||M==17||M==19||M==20||M==26||M==27){
  float s=sin(dot(P.xz,vec2(.45,.39))+time*1.94)+.36*sin(time*3.26+P.x*.92);
  float bend=M==26?U.x:(M==20||M==27)?U.y*U.y:clamp(pos.y*.95,0.,1.);
  if(M==16||M==17||M==19||M==26)s=.92*sin(dot(offsetSize.xz,vec2(.21,.33))+time*.76+pos.y*.41)+.23*s;
  float a=M==26?.021:M==27?.017:(M==16||M==17||M==19||M==20)?.084:.057;
  P.xz+=wind*(s*a*bend);P.y+=.012*cos(P.x+P.z+time*2.26)*bend;
 }
 if(M==21)P.z+=wind.x*.036*U.y*U.y*sin(P.x*4.+time*2.4);
 lodKeep=lodBand.z==0.?1.:1.-smoothstep(lodBand.x,lodBand.y,distance(offsetSize.xz,eye.xz));
 gl_Position=viewProj*vec4(P,1.);
}`;
const surfaces=shaderHead+`
in vec3 P,N,C;
in vec2 U;
flat in int M;
flat in float lodKeep;
out vec4 frag;
vec3 atlas(vec2 p,vec2 corner){
 vec2 u=corner*.5+.006+.486*abs(fract(p*.5)*2.-1.);
 return toSRGB(textureGrad(surfaceAtlas,u,dFdx(p)*.49,dFdy(p)*.49).rgb);
}
vec3 worn(vec2 p,vec2 corner){
 vec2 u=corner*.5+.008+.483*abs(fract(p*.5)*2.-1.);
 return toSRGB(textureGrad(wearAtlas,u,dFdx(p)*.49,dFdy(p)*.49).rgb);
}
uniform highp sampler2DArray finishColor;
uniform highp sampler2DArray scanColor;
vec4 specimen(vec2 uv){
 vec2 st=clamp(vec2(uv.x,1.-uv.y),.002,.998);
 if(M==28)st=vec2(.004,.013)+st*vec2(.124,.302);
 return texture(finishColor,vec3(st,float(M-20)));
}
float spray(vec2 uv){
 if(M==45)return texture(scanColor,vec3(uv,29.)).a-.20;
 if(M>=26&&M<=28)return specimen(uv).a-(M==27?.096:M==28?.41:.36);
 if(M==16)return texture(flowers,vec2(uv.x,1.-uv.y)).a-.312;
 if(M==19)return texture(pineTex,vec2(uv.x,1.-uv.y)).a-.31;
 if(M==20)return texture(grassTex,vec2(uv.x,1.-uv.y)).a-.30;
 return texture(leafTex,vec2(uv.x,1.-uv.y)).a-.40;
}`;
const depthFS=surfaces+`void main(){if((M==16||M==17||M==19||M==20||M==45||(M>=26&&M<=28))&&spray(U)<0.) discard;frag=vec4(1.);}`;
const surfaceFS=surfaces+`
uniform highp sampler3D lightField;

// Nine real SH coefficients convolved against the cosine lobe, from Pathway Morning.
uniform highp sampler2DArray scanMap,finishDetail;
uniform sampler2D fieldLight;
vec3 skyIntegral(vec3 n){
 vec3 sky=vec3(3.135769,3.241359,3.39422)*.282095+
   vec3(1.521602,1.818419,2.144209)*.488603*n.y+
   vec3(0.460095,0.427593,0.36786)*.488603*n.z+
   vec3(-0.085133,-0.142495,-0.224551)*.488603*n.x+
   vec3(0.09785,0.046406,-0.010193)*1.092548*n.x*n.y+
   vec3(0.167378,0.162198,0.141908)*1.092548*n.y*n.z+
   vec3(-0.05262,-0.108868,-0.169996)*.315392*(3.*n.z*n.z-1.)+
   vec3(-0.053001,-0.066113,-0.084229)*1.092548*n.x*n.z+
   vec3(-0.041546,-0.097897,-0.170776)*.546274*(n.x*n.x-n.y*n.y);
 return clamp(sky,.075,2.7);
}
vec3 specEnv(vec3 r,float roughness){
 vec2 uv=vec2((atan(r.x,r.z)+3.1780005)/6.2831853,acos(clamp(r.y,-1.,1.))/3.14159265);
 vec3 L=textureLod(fieldLight,uv,roughness*roughness*6.6).rgb;L=L*L;
 return min(vec3(5.),L/max(.01*vec3(1.),1.-L));
}
// Tangent basis from differentials supports the imported glTF UV charts as well as world projections.
void pbrSample(int layer,vec2 st,float weight,float intensity,inout vec3 c,inout vec3 normal,inout float occ,inout float rough){
 vec2 gx=dFdx(st),gy=dFdy(st);
 vec3 base=toSRGB(textureGrad(scanColor,vec3(st,float(layer)),gx,gy).rgb);
 vec3 tangentN=textureGrad(scanMap,vec3(st,float(layer*2)),gx,gy).rgb*2.-1.;
 vec3 metrics=textureGrad(scanMap,vec3(st,float(layer*2+1)),gx,gy).rgb;
 vec3 u=cross(dFdy(P),normal),v=cross(normal,dFdx(P));
 vec3 T=u*gx.x+v*gy.x,B=-(u*gx.y+v*gy.y);
 float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),.00000000000000001));
 vec3 tn=normalize(normal*max(.25,tangentN.z)+(tangentN.x*T+tangentN.y*B)*inv);
 normal=normalize(mix(normal,tn,intensity));
 c=toSRGB(mix(fromSRGB(c),fromSRGB(base),weight));
 occ=mix(1.,metrics.r,.91);
 rough=clamp(metrics.g,.237,.925);
}

// Colour is decoded by SRGB8_ALPHA8. The companion texture is linear XY, roughness, AO.
// Tangents follow the actual chart of each surface, including the bends of the trunk.
void finish(int layer,vec2 st,vec3 tint,float weight,float strength,inout vec3 c,inout vec3 n,inout float occ,inout float rough){
 vec2 gx=dFdx(st),gy=dFdy(st);
 vec3 uvw=vec3(st,float(layer));
 vec3 base=textureGrad(finishColor,uvw,gx,gy).rgb*tint;
 vec4 params=textureGrad(finishDetail,uvw,gx,gy);
 vec2 tilt=params.rg*2.-1.;
 vec3 a=cross(dFdy(P),n),b=cross(n,dFdx(P));
 vec3 T=a*gx.x+b*gy.x,B=-a*gx.y-b*gy.y;
 float inv=inversesqrt(max(1.e-19,max(dot(T,T),dot(B,B))));
 n=normalize(n*sqrt(max(.13,1.-dot(tilt,tilt)))+strength*inv*(T*tilt.x+B*tilt.y));
 c=toSRGB(mix(fromSRGB(c),base,weight));
 occ*=mix(1.,params.a,.91);
 rough=clamp(mix(max(rough,0.),params.b,rough>0.?.70:1.),.25,.94);
}
vec4 probe(vec3 p){
 vec3 grid=(p.xzy+vec3(104.,102.,2.))/vec3(208.,248.,32.);
 vec4 v=texture(lightField,clamp(grid,vec3(.001),vec3(.999)));
 float edge=length(max(abs(grid-.5)-.46,vec3(0.)));
 return mix(v*vec4(1.4655,1.4655,1.4655,1.321),vec4(1.,1.,1.,0.),smoothstep(.0,.05,edge));
}
// Perturb using world space screen derivatives. Texture heights are in metres.
vec3 bump(vec3 n,vec3 p,float height,float strength){
 vec3 x=dFdx(p),y=dFdy(p),s=cross(y,n),t=cross(n,x);
 float d=dot(x,s);
 vec3 grad=sign(d)*(dFdx(height)*s+dFdy(height)*t);
 float k=length(grad);
 return normalize(n-strength*grad/max(max(k,abs(d)),.0000001));
}
uniform highp sampler2D nearShade;
uniform mat4 nearProj;
uniform vec2 cascadeRadius;
// Orthographic depth in basis() spans 220 metres. Predict receiver depth at
// each texel centre before the comparison so sloped paving stays in contact.
float lightVisibility(highp sampler2D map,vec3 q,float radius,vec2 slope,float bias){
 vec2 size=vec2(textureSize(map,0));
 vec2 st=q.xy*size-.5;
 ivec2 origin=ivec2(floor(st));
 vec2 phase=fract(st);
 float dz=(2.*radius/size.x)/220.;
 float reference=q.z-bias*dz-.0008/220.;
 // Separable tent PCF. Fractional weights avoid jumps as the camera moves.
 int width=quality<1.5?1:2;
 float result=0.;
 for(int y=1-width;y<=width;++y){
  for(int x=1-width;x<=width;++x){
   vec2 delta=vec2(x,y)-phase;
   vec2 weight=vec2(float(width))-abs(delta);
   float limit=reference+dot(slope,delta)*dz;
   float depth=texelFetch(map,origin+ivec2(x,y),0).r;
   result+=weight.x*weight.y*step(limit,depth);
  }
 }
 return result/(width==1?1.:16.);
}
float shadow(vec3 n){
 vec3 geometric=cross(dFdx(P),dFdy(P));
 float g2=dot(geometric,geometric);
 geometric=g2>1.e-19?geometric*inversesqrt(g2):n;
 vec3 lightN=(mat3(sunProj)*geometric)*vec3(cascadeRadius.yy,-110.);
 vec2 slope=lightN.xy*(sign(lightN.z)/max(abs(lightN.z),.115));
 float bias=.24+.52*(1.-min(1.,abs(lightN.z)));
 vec3 a=(nearProj*vec4(P,1.)).xyz*.5+.5;
 float edge=max(abs(a.x-.5),abs(a.y-.5));
 float blend=smoothstep(.366,.49,edge);
 if(a.z<=0.||a.z>=1.)blend=1.;
 float closeLight=1.;
 if(blend<1.)closeLight=lightVisibility(nearShade,a,cascadeRadius.x,slope,bias);
 if(blend<=0.)return closeLight;
 vec3 b=(sunProj*vec4(P,1.)).xyz*.5+.5;
 float outside=max(abs(b.x-.5),abs(b.y-.5));
 float distantLight=1.;
 if(outside<.49&&b.z>0.&&b.z<1.){
  distantLight=lightVisibility(shadeMap,b,cascadeRadius.y,slope,bias);
  distantLight=mix(distantLight,1.,smoothstep(.405,.49,outside));
 }
 return mix(closeLight,distantLight,blend);
}
uniform mat4 sole0,sole1,sole2,sole3,sole4,sole5;
float sandal(vec4 foot,vec2 f){
 vec3 v=(P-foot.xyz)*foot.w;
 vec2 q=vec2(dot(v.xz,vec2(f.y,-f.x)),dot(v.xz,f))*vec2(12.7,6.45);
 float h=max(abs(v.y)-.025,0.);
 return exp2(-dot(q,q)-26.*h);
}
float footShade(mat4 actor){
 if(actor[2].z<.001)return 1.;
 vec3 mid=(actor[0].xyz+actor[1].xyz)*.5;
 vec3 off=(P-mid)*actor[0].w;
 float r2=dot(off.xz,off.xz);
 if(r2>1.8||abs(off.y)>.33)return 1.;
 vec2 f=actor[2].xy;
 float core=max(sandal(actor[0],f),sandal(actor[1],f));
 float ambient=.32*exp2(-9.*r2-8.*abs(off.y));
 float shinShade=0.;
 if(actor[3].w>.5){
   // Project a tapered soft shadow behind the shins, away from a hand-held lamp.
   vec2 toLamp=(actor[3].xz-mid.xz)*actor[0].w;
   vec2 travel=off.xz-toLamp;
   float t=clamp(-dot(toLamp,travel)/max(.001,dot(travel,travel)),0.,1.);
   float gap=length(toLamp+travel*t);
   float cone=.12+.155*t;
   shinShade=.54*(1.-smoothstep(.02,cone,gap))*smoothstep(.12,.49,t)*
         (1.-smoothstep(.12,1.48,r2))*(1.-smoothstep(.08,.31,abs(off.y)));
 }
 return 1.-actor[2].z*min(.89,.63*core+ambient+shinShade);
}
void main(){
 if(clipY>0.&&P.y<.085)discard;
 if(lodBand.z!=0.){
  float gate=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))));
  if((gate>=lodKeep)==(lodBand.z>0.))discard;
 }
 vec3 V=eye-P;float d=max(.001,length(V));V/=d;
 vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 vec3 albedo=C;float spec=.032;float alpha=1.;
 vec2 world=P.xz+P.y*vec2(.427,.36);
 if(M==16||M==17||M==19||M==20){
  if(spray(U)<0.)discard;
  vec2 coord=vec2(U.x,1.-U.y);
  vec3 t=M==16?texture(flowers,coord).rgb:M==17?texture(leafTex,coord).rgb:M==19?texture(pineTex,coord).rgb:texture(grassTex,coord).rgb;
  t=toSRGB(t);
  float l=dot(t,vec3(.21,.67,.12));
  float clouds=vnoise(world*.72);
  n=normalize(n*.34+vec3(.86*(U.x-.5),M==20?.82:.52,.93*(U.y-.5)));
  if(M==16){
   albedo=t*mix(vec3(1.),C*vec3(1.04,1.14,1.12),.39);
   albedo*=.889+.117*clouds+.102*U.y;
   albedo=mix(albedo,C,.074);
   n=normalize(.65*n+.63*normalize(N)+vec3(.24*(U.x-.5),.08,.24*(U.y-.5)));
  }else if(M==17){
   albedo=mix(C*(.30+l*1.63),t,C.r>C.g?.10:.56);
   albedo*=.76+.28*clouds+.13*U.y;
  }else if(M==19){
   albedo=mix(C*(.32+l*1.92),t*vec3(.66,.84,.69),.57)*(.76+.26*U.y+.15*clouds);
  }else {
   albedo=mix(C*(.18+l*1.65),t*vec3(.87,.95,.85),.51)*(.46+.67*smoothstep(.02,.85,U.y));
  }
 }
 if(M>=26&&M<=28){
  vec4 sprite=specimen(U);
  if(sprite.a<(M==27?.096:M==28?.41:.36))discard;
  // Transparent texels contribute zero radiance to the mip chain.
  // Recover the covered colour, with a lower bound to avoid amplifying cutout noise.
  float coverage=max(sprite.a,M==27?.32:.52);
  albedo=toSRGB(sprite.rgb/mix(1.,coverage,M==27?.50:.68))*C;
  if(M==26){
    vec3 radial=vec3(2.*U.x-1.,.64,2.*U.y-1.);
    n=normalize(.54*n+radial*.47);
    albedo*=.949+.088*vnoise(world*1.36);
  }
  if(M==27){
    n=normalize(.41*n+vec3(.73*(U.x-.5),.74,.29*(U.y-.5)));
    // Hold the reflectance of fine blades steady as anisotropic filtering
    // mixes opaque blades and empty texels. Root occlusion follows blade height.
    float chlorophyll=dot(albedo,vec3(.235,.68,.085));
    float heightFade=smoothstep(.03,.83,U.y);
    float greenTone=.72+.49*vnoise(P.xz*1.16+P.y*.34);
    vec3 localTint=mix(vec3(.255,.325,.147),vec3(.452,.532,.267),smoothstep(.18,.76,chlorophyll));
    albedo=mix(localTint,albedo*vec3(.75,.87,.81),.31)*greenTone*(.67+.39*heightFade);
  }
 }
 if(M==21){
  // Woven damask, a blossom crest and two gilt borders.
  vec2 uv=(U-vec2(.5,.54))*vec2(1.96,1.);
  float r=length(uv),a=atan(uv.y,uv.x+.00001);
  float t=6.283185/5.,axis=mod(a+t*.5,t)-t*.5;
  vec2 s=vec2(cos(axis),sin(axis))*r;
  float flower=length((s-vec2(.115,0.))*vec2(.76,1.));
  float motif=(1.-smoothstep(.049,.068,flower))*smoothstep(.012,.032,r);
  motif*=1.-smoothstep(.155,.176,s.x)*(1.-smoothstep(.002,.017,abs(s.y)));
  motif=max(motif,1.-smoothstep(.018,.027,r));
  motif=max(motif,1.-smoothstep(.006,.018,abs(r-.224)));
  float gold=max(1.-smoothstep(.007,.013,abs(U.y-.914)),1.-smoothstep(.003,.011,abs(U.y-.954)));
  vec2 wave=fract(U*vec2(17.,8.))-.5;
  float thread=(1.-smoothstep(.018,.092,abs(length(wave)-.42)))*.061;
  albedo=mix(C+thread,vec3(.93,.836,.623),max(motif,gold));
  albedo*=.78+.205*U.y+.091*vnoise(U*vec2(140.,54.));
 }
 float damp=0.,patinaAge=0.,roughness=-1.,materialAO=1.;
 if(M==27)materialAO=.59+.39*smoothstep(.04,.75,U.y);
 if(M==8){float localVeins=vnoise(U*vec2(13.,47.));albedo*=.94+.114*localVeins;}
 if(M==22){
  float x=abs(U.x-.5),y=U.y;
  float spine=1.-smoothstep(.009,.03+min(.04,fwidth(x)),x);
  float small=abs(fract((y-x*.54-.052*sin(x*9.))*12.)-.5);
  float veins=(1.-smoothstep(.008,.092,small))*(1.-smoothstep(2.1,6.,d));
  float pix=clamp(length(fwidth(U))*70.,0.,1.);
  vec2 veinUV=U*vec2(27.,43.);
  float textureVal=.54*vnoise(veinUV)+.28*vnoise(veinUV*2.08)+.18*vnoise(veinUV*4.);
  float smallVein=(1.-smoothstep(.01,.17,abs(fract((y-.57*x+.069*sin(8.*x))*44.)-.5)))*(1.-pix);
  albedo*=.71+.29*vnoise(U*7.)+.095*spine+.13*veins+.29*textureVal-.22*x+.073*smallVein;
  albedo=mix(albedo,albedo*vec3(1.34,1.07,.73),.49*smoothstep(.58,.8,textureVal));
  n=bump(n,P,.00058*(spine+.52*veins+.32*textureVal+.12*smallVein),.69);
 }
 if(M==23||M==24){
  pbrSample(M-23,U,1.,.86,albedo,n,materialAO,roughness);
  albedo*=C*1.12;
  float moss=smoothstep(.16,.97,n.y)*smoothstep(.405,.65,fbm(world*2.14));
  albedo=mix(albedo,atlas(world*1.27,vec2(0,1)),.58*moss*(1.-C.r*.55));
 }
 if(M==1||M==12){
  vec2 p=M==1?U:U.yx;
  vec2 grain=p*vec2(.64,1.13);
  bool bark=M==12&&C.r<.405&&C.g<.33;
  vec3 raw=atlas(bark?vec2(P.x+P.z,P.y)*.73:grain,bark?vec2(1,1):vec2(0));
  float grains=raw.g;
  float variation=fbm(world*1.85);
  float bleaching=smoothstep(.52,.82,variation+.095*(grains-.38));
  float hair=vnoise(p*vec2(4.,93.));
  if(bark)albedo=mix(albedo,raw,.81);
  else{
   bool lacquer=C.r>.54&&C.r>C.g*2.03;
   albedo*=clamp(.47+grains*1.08+.17*variation+.12*hair,.55,1.27);
   albedo=mix(albedo,raw*vec3(.94,.89,.77),bleaching*(lacquer?.38:.27));
   albedo*=1.-.26*(1.-smoothstep(.06,.58,P.y));
   albedo*=.945+.083*hair;
   if(lacquer){
    vec3 age=worn(p*vec2(.56,1.74)+vec2(.3,.09),vec2(0.));
    albedo=mix(albedo,age*vec3(1.51,1.16,1.05),.47);
    grains=.51*grains+.49*age.r;
    albedo=mix(albedo,vec3(.292,.212,.145),smoothstep(.59,.88,variation+.074*hair)*.39);
   }
  }
  n=bump(n,P,grains*.0026+.0007*hair,bark?.75:.43);
  if(!bark){
   vec2 t=p*vec2(.317,.202)+vec2(.013,.162);
   bool redWood=C.r>C.g*1.96;
   vec3 before=albedo;
   pbrSample(4,t,redWood?.145:.41,.44,albedo,n,materialAO,roughness);
   albedo*=mix(vec3(.78),vec3(1.),smoothstep(.0,.33,max(before.r,before.g)));
   roughness=mix(roughness,redWood?.41:.59,.29);
  }
  spec=.035;
 }else if(M==2){
  bool paving=abs(n.y)>.91&&P.y<.81;
  vec2 b=P.xz*vec2(.91,1.62);
  b.x+=mod(floor(b.y),2.)*.5;
  float joint=0.,panel=.5;
  if(paving){
   panel=hash(floor(b));
   vec2 edge=abs(fract(b)-.5);
   float gap=min((.5-edge.x)*1.0989,(.5-edge.y)*.617);
   joint=1.-smoothstep(.002,.007+min(.009,fwidth(gap)),gap+.006*(vnoise(P.xz*71.)-.5));
  }
  vec2 rockUV=abs(n.y)>.56?P.xz*.56:vec2(P.x+P.z,P.y)*.65;
  vec3 mineral=atlas(rockUV+panel*.52,vec2(1,0));
  vec3 aged=worn(rockUV*1.68+vec2(panel*1.74,.64),vec2(1,0));
  mineral=mix(mineral,aged*1.24,paving?.418:.717);
  float stone=fbm(world*.94+mineral.r*.13),rough=vnoise(world*37.);
  float grit=dot(mineral,vec3(.23,.69,.08));
  float dirt=smoothstep(.5,.79,.66*stone+.17*rough+.26*grit);
  damp=smoothstep(.44,.75,stone+.11*(rough-.5))*(paving?.74:.30);
  albedo*=.30+mineral*1.08;
  albedo*=.774+.208*stone+.062*rough+.16*panel-.15*joint+.048*vnoise(world*120.);
  albedo*=1.-.24*damp;
  albedo=mix(albedo,vec3(.21,.235,.107),dirt*(.54*joint+(paving?.115:.43)));
  n=bump(n,P,.0039*grit-.0032*joint+.0011*rough,mix(.46,.22,smoothstep(3.,25.,d)));
  if(paving){
   vec2 local=fract(b);
   vec2 tileNo=floor(vec2(panel*5.,hash(floor(b)+14.)*5.));
   vec2 uv=(tileNo+local)*.2;
   uv.y=1.-uv.y;
   vec3 granite=albedo;
   pbrSample(2,uv,.76,.88,albedo,n,materialAO,roughness);
   albedo*=1.34+.13*panel;
   albedo=mix(albedo,granite,.13+.16*dirt);
   if(abs(P.x)<8.5&&((P.z>1.&&P.z<21.)||(P.z>67.&&P.z<82.))){
     // Fine aggregate remains legible when the slab face subtends a small angle.
     vec3 aggregate=texture(scanColor,vec3(P.xz*vec2(1.14,-1.14),5.)).rgb;
     float grainLuma=dot(aggregate,vec3(.25,.64,.11));
     albedo*=clamp(.89+grainLuma*.92,.86,1.19);
     albedo*=1.-.22*joint;
     materialAO*=1.-.36*joint;
     n=bump(n,P,.0017*grainLuma-.0027*joint,.34);
   }
   roughness=clamp(roughness*.95-.23*damp,.29,.92);
  }else{
   vec2 cut=abs(n.y)>.53?P.xz:vec2(P.x+P.z,P.y);
   pbrSample(5,cut*vec2(.86,-.86),.39,.53,albedo,n,materialAO,roughness);
  }
 }else if(M==3){
  vec2 b=mix(P.xz,P.zx,step(abs(n.z),abs(n.x)))*vec2(4.8,2.6);
  vec3 slate=worn(b*vec2(.27,.36),vec2(0,1));
  float wave=cos(6.283*b.x);
  albedo=mix(albedo,slate,.42)*(.84+vnoise(world*1.57)*.29);
  n=bump(n,P,.006*slate.g,.46);
  albedo*=.933+.025*wave-.021*step(.91,fract(b.y))+.102*hash(floor(b));
  n=normalize(n+.023*vec3(sin(6.283*b.x),0.,0.));spec=.16;
 }else if(M==4){float paper=fbm(vec2(P.x+P.z,P.y)*vec2(5.,8.));
  albedo*=.862+.14*paper+.113*vnoise(world*95.);
  albedo*=.865+.135*smoothstep(.54,1.69,P.y);}
 else if(M==6){albedo*=.94+.05*sin(301.*U.x)+.07*vnoise(U*47.);}
 else if(M==10){albedo=mix(C*vec3(.47,.83,.82),vec3(.98),.18+.65*vnoise(vec2((P.x+P.z*.54)*13.,P.y*.65+time*3.)));spec=.2;}
 else if(M==11){albedo*=.86+.18*sin(time*3.+P.x*4.);spec=.14;}
 else if(M==13){
  vec3 bronze=worn(world*2.18,vec2(1,1));
  patinaAge=smoothstep(-.03,.10,bronze.g-bronze.r);
  albedo=mix(albedo,bronze*(1.45-patinaAge*.52),.49+patinaAge*.27);
  n=bump(n,P,.0037*bronze.r,.62);spec=.58;
 }
 else if(M==14||M==15){
  vec3 gardenSoil=atlas(world*.68,vec2(0,1));
  if(M==15&&C.g>C.r*.95)albedo=mix(albedo,gardenSoil,.42);
  if(M==15){
    float footway=smoothstep(.22,.76,fbm(world*.55));
    pbrSample(3,P.xz*vec2(.38,-.38),.38+footway*.45,.7,albedo,n,materialAO,roughness);
  }
  if(M==14)albedo*=.46+.89*atlas(world*.65,vec2(1,0));
  albedo*=.815+.29*vnoise(world*1.66)+.117*vnoise(world*17.)+.05*vnoise(world*65.);
 }
 // Limit the first material pass to the entry and shrine facades.
 bool shrineFront=abs(P.x)<10.8 && ((P.z>-.3&&P.z<21.6)||(P.z>-10.6&&P.z<=-.3&&P.y>4.36));
 bool gateArea=abs(P.x)<6.86 && P.z>66.6 && P.z<81.5;
 bool hero=shrineFront||gateArea;
 float orchard=1.-smoothstep(.80,1.,max(abs(P.x+55.)/15.4,abs(P.z-33.)/13.2));
 if(M==15&&orchard>.0&&N.y>.75){
   // Two different footprints prevent the same underlying blades repeating at every patch.
   vec2 patchUV=P.xz*.89;
   vec3 turfA=texture(finishColor,vec3(patchUV,9.)).rgb;
   vec3 turfB=texture(finishColor,vec3(mat2(.62,.78,-.78,.62)*patchUV*.64,9.)).rgb;
   float clumps=smoothstep(.32,.72,fbm(P.xz*.74+.071*P.y));
   vec3 turf=mix(turfA,turfB,clumps)*vec3(.66,.84,.77);
   float roots=fbm(world*2.3);
   float cover=orchard*smoothstep(.19,.695,roots*.61+clumps*.39);
   albedo=toSRGB(mix(fromSRGB(albedo),turf,.86*cover));
   n=bump(n,P,turf.g*.0028,.42*cover);
   roughness=mix(roughness,.82,cover);
 }
 if(M==14&&orchard>0.){
   vec2 track=vec2(P.x+55.-1.7*sin((P.z-33.)*.28),P.z);
   float verge=smoothstep(.64,1.06,abs(track.x)+.165*(fbm(P.xz*11.)-.5));
   vec3 trail=albedo;
   pbrSample(3,P.xz*vec2(.66,-.66),.43*verge,.63,albedo,n,materialAO,roughness);
   albedo=mix(trail,albedo*vec3(.85,.85,.81),orchard*verge);
 }
 if(M==29){
   // The twisted rice-straw rope is composed of three independent wound strands.
   vec2 strawUV=vec2(P.x*.96+(P.z-P.y)*.51,P.y+P.z*.64)*3.61;
   vec3 braid=texture(scanColor,vec3(strawUV,6.)).rgb;
   vec4 fibre=texture(scanMap,vec3(strawUV,12.));
   albedo=toSRGB(mix(fromSRGB(C),braid*vec3(.79,.74,.67),.72));
   n=bump(n,P,.0029*braid.g+.00085*fibre.r,.52);
   materialAO=fibre.a;
   roughness=clamp(fibre.b,.54,.88);
 }
 if(M==25){
   vec2 bark=vec2(U.x,-U.y*1.31);
   float localAge=fbm(P.xz*.56+P.y*.37);
   vec3 aged=vec3(.86,.90,.95)*(.82+.4*localAge);
   finish(4,bark,aged,.94,.71,albedo,n,materialAO,roughness);
   float lichen=smoothstep(.58,.78,fbm(P.xz*4.1+P.y*2.72)+.072*n.y);
   albedo=mix(albedo,albedo*vec3(.81,1.26,.87),lichen);
 }
 if(hero){
   if(M==1||M==12){
    bool vermilion=C.r>C.g*1.96&&C.r>.51;
    vec2 chart=M==12?U:U.yx;
    if(gateArea&&M==1&&P.y>7.87){
     // Share one grain direction over the full curved beam, including the end caps.
     float t=P.x/5.964;
     chart=vec2(P.y-1.42*(.502*t*t+.041*pow(abs(t),6.)),P.x);
    }
    float filmAge=fbm(world*.79+vec2(.33,-.51)*P.y);
    if(vermilion){
     float wear=smoothstep(.56,.75,filmAge+.087*vnoise(chart*vec2(56.,4.)));
     vec3 colorant=mix(vec3(1.,1.04,.96),vec3(.61,.74,.79),wear);
     finish(1,chart*vec2(.93,-.706),colorant,.73,.67,albedo,n,materialAO,roughness);
     roughness+=.062+.12*wear;
    }else{
     vec3 stain=fromSRGB(C)*vec3(1.16,1.94,3.4);
     finish(0,chart*vec2(1.72,-.89),stain,.51,.46,albedo,n,materialAO,roughness);
     if(gateArea&&M==1&&P.y>8.55&&C.r<.38){
       vec3 oxide=worn(chart.yx*vec2(.9,2.7),vec2(1,1));
       albedo=mix(albedo*vec3(.54,.61,.69),oxide*vec3(.51,.58,.56),.35);
       roughness=.49+.14*oxide.g;
     }
    }
   }else if(M==2){
    bool horizontal=abs(N.y)>.83;
    vec2 cut=horizontal?P.xz:vec2(abs(N.x)>abs(N.z)?P.z:P.x,P.y);
    bool path=horizontal && P.y<.81;
    vec3 tint=vec3(.82,.80,.74)*(.62+.45*fbm(world*1.24));
    finish(3,cut*vec2(1.23,-1.23),tint,path?.14:.61,path?.33:.62,albedo,n,materialAO,roughness);
    if(path){
      // The lower octagons sit in the moisture retained along the paving joints.
      float dz=gateArea?min(abs(P.z-76.),abs(P.z-67.)):min(abs(P.z-7.),min(abs(P.z-14.),abs(P.z-20.)));
      vec2 localStone=abs(vec2(abs(P.x)-3.9,dz));
      float edgeDist=max(max(localStone.x,localStone.y),.707107*(localStone.x+localStone.y))-.461;
      float rootContact=1.-smoothstep(-.025,.245,edgeDist);
      materialAO*=1.-.52*rootContact;
      float weathering=(1.-smoothstep(.02,.66,edgeDist))*smoothstep(.22,.76,fbm(world*5.41));
      albedo*=mix(vec3(1.),vec3(.69,.73,.59),weathering);
    }else{
      float moss=smoothstep(.56,.83,.72*fbm(world*2.4)+.28*fbm(world*15.6)+.117*max(0.,N.y));
      albedo*=mix(vec3(1.),vec3(.55,.72,.36),moss*.76);
    }
   }else if(M==3){
    vec2 field=abs(N.z)>abs(N.x)?P.xz:P.zx;
    finish(2,field*vec2(.79,-.76),vec3(.625,.67,.74),.28,.32,albedo,n,materialAO,roughness);
   }else if(M==4||M==5||M==40){
    vec2 plane=vec2(abs(N.x)>abs(N.z)?P.z:P.x,P.y);
    finish(5,plane*vec2(2.2,-2.2),fromSRGB(C)*1.18,.66,.235,albedo,n,materialAO,roughness);
   }else if(M==13){
    vec3 copper=worn(world*4.27,vec2(1,1));
    patinaAge=mix(patinaAge,smoothstep(.0,.105,copper.g-copper.r),.31);
    roughness=.255+.45*patinaAge+.11*copper.r;
    albedo*=.87+.31*copper.g;
   }
 }
 bool skinSurface=M==30||M==32||(M>=60&&M<=76);
 bool fabricSurface=M==31||M==35||M==77;
 bool human=skinSurface||fabricSurface||M==33;
 if(human){
   float sheet=(M==33||M==35)?9.:M==31?8.:M>=60?float(M-50):7.;
   vec3 pigment=texture(scanColor,vec3(U,sheet)).rgb;
   albedo=toSRGB(pigment)*C;
   roughness=fabricSurface?.83:M==33?.625:.65;
   if(fabricSurface){
     float fiber=vnoise(U*1260.);
     albedo*=.97+.057*fiber;
     roughness+=.08*(fiber-.5);
   }
   if(M==33){
     float strand=vnoise(U*vec2(1800.,46.));
     albedo*=.92+.19*strand;
     roughness+=.065*(strand-.5);
   }
 }
 if(M==50){
   vec3 glaze=texture(scanColor,vec3(U,28.)).rgb;
   albedo=toSRGB(glaze)*C;
   int food=int(U.x*4.)+4*int(U.y*4.);
   roughness=food==4?.27:(food==8||food==9||food==10)?.265:(food==2||food==5||food==7)?.41:food==15?.39:.69;
   if(food<=7){
     float grain=vnoise(U*vec2(2900.,2960.));
     roughness+=.14*(grain-.5);
     float h=dot(glaze,vec3(.26,.63,.11))+.22*grain;
     n=normalize(n-.075*(normalize(dFdx(P)+vec3(1e-7))*dFdx(h)+normalize(dFdy(P)+vec3(1e-7))*dFdy(h)));
   }
 }
 if(M==45){
   vec4 body=texture(scanColor,vec3(U,29.));
   if(body.a<.5)discard;
   albedo=toSRGB(body.rgb)*C;
   alpha=body.a;
   roughness=.72;
   materialAO=.92;
 }
 if(M>=46&&M<=49){
   vec4 backdrop=texture(scanColor,vec3(U,float(30+M-46)));
   albedo=toSRGB(backdrop.rgb)*C;
   float feather=smoothstep(.0,.22,U.y)*smoothstep(1.,.86,U.y)*smoothstep(0.,.06,U.x)*smoothstep(1.,.94,U.x);
   if(feather<fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837)))))discard;
   roughness=.98;
   materialAO=.98;
 }
 // All quantities below are linear. Sky irradiance already includes the diffuse cosine integral.
 const float invPi = .31830988618;
 bool bloomCard = M==16 || M==26 || M==28;
 bool leaf = M==7 || M==8 || M==22 || M==17 || M==19 || M==20 || M==27 || bloomCard;
 bool redLacquer = (M==1 || M==12) && C.r>.54 && C.r>2.03*C.g;
 vec3 geomN = normalize(N);
 if(dot(geomN,V)<0.) geomN = -geomN;
 if(M==16) n = normalize(mix(n,geomN,.34));
 vec3 rho = fromSRGB(clamp(albedo,0.,1.));
 float sunlit = shadow(leaf && dot(geomN,sun)<0. ? -geomN : geomN);
 if(M==27){
   // A tuft is its own horizon near the soil. Only the upper blades receive unattenuated sun.
   sunlit*=mix(.50,1.,smoothstep(.10,.70,U.y));
 }
 vec3 sunCol = mix(vec3(.44,.59,1.),mix(vec3(1.,.923,.804),vec3(1.,.532,.247),evening),day);
 float sunEnergy = mix(.049,1.39-.37*evening,day)*power;
 vec3 sunRadiance = sunCol*(sunEnergy/invPi)*sunlit;
 float nl = dot(n,sun), front = max(0.,nl), nv = clamp(dot(n,V),.025,1.);
 float upward = .5+.5*n.y;
 vec4 gi = probe(P+geomN*(leaf?.14:.30));
 vec3 skyAccess = .18+.82*pow(clamp(gi.rgb,vec3(0.),vec3(1.12)),vec3(.76));
 float ao = clamp(materialAO,.08,1.);
 vec3 skyDiffuse = skyIntegral(n);
 vec3 ground = vec3(.142,.114,.088)*(1.-upward);
 vec3 daylightDiffuse = vec3(.067,.075,.087)+ground+skyDiffuse*vec3(.28,.284,.30);
 daylightDiffuse *= mix(vec3(1.),vec3(1.04,.82,.78),evening*.8);
 vec3 nocturnal = vec3(.029,.047,.097)*(.50+.50*upward);
 vec3 indirect = mix(nocturnal,daylightDiffuse,day)*skyAccess*ao;
 // The canopy scatters light into the shade under the branches, strongest on upward facets.
 if(M==25||M==27||orchard>0.){
   float groundBounce=orchard*(1.-smoothstep(2.1,5.8,P.y));
   vec3 transmission=vec3(.114,.119,.104)*(.52+.48*upward)*groundBounce;
   if(M==25)transmission+=vec3(.115,.106,.099)*(.68+.32*upward);
   if(M==27)transmission*=.52;
   indirect+=transmission*day*mix(.44,1.,ao)*(.98-.78*sunlit*front);
 }
 if(hero){
   // Soft, warm indirect light from flagstones below the eaves.
   float reflected=day*(.38+.62*(1.-upward))*(1.-front*sunlit);
   float facade=shrineFront?smoothstep(-.25,1.1,P.z)*(1.-smoothstep(1.9,5.7,P.z)):0.;
   indirect+=vec3(.138,.111,.086)*facade*reflected*ao;
   if(M==3)indirect+=vec3(.023,.034,.058)*(1.-day)*(.52+.48*upward);
 }
 if(human){
   // At shaded actors, gather wide-angle bounce from translucent screens
   // and pale cloth. Retain the directional component of the probes.
   float shelter=1.-smoothstep(.24,.88,dot(skyAccess,vec3(.26,.61,.13)));
   float wrap=.63+.37*dot(n,normalize(vec3(.08,.61,.82)));
   indirect+=vec3(.295,.267,.234)*day*shelter*wrap*(1.-.7*front*sunlit);
   if(skinSurface)indirect+=day*shelter*vec3(.058,.045,.036);
 }
 float lampScatter = clamp(gi.a,0.,1.5);
 vec3 lampColor = vec3(1.,.424,.134);
 indirect += lampColor*lampScatter*(.054+.54*(1.-day))*ao;
 float metal = M==13 ? mix(.91,.035,smoothstep(.04,.87,patinaAge)) : 0.;
 float rgh = roughness>0. ? roughness : M==13 ? .29+.39*patinaAge :
             M==3 ? .49 : M==25 ? .83 : M==2 ? .74 : leaf ? .68 : .67;
 if(redLacquer) rgh = clamp(rgh*.79,.31,.59);
 if(M==2) rgh = mix(rgh,.32,.58*damp);
 vec3 dnx=dFdx(n), dny=dFdy(n);
 float variance = min(.1,.12*(dot(dnx,dnx)+dot(dny,dny)));
 float a2 = clamp(rgh*rgh*rgh*rgh+variance,.0025,1.);
 vec3 f0 = mix(vec3(leaf?.026:.039),rho,metal);
 vec3 kd = (1.-metal)*(1.-f0)*rho;
 vec3 color = kd*indirect;
 if(skinSurface){
   // Broad skin scatter around the terminator, restrained under lanterns.
   color+=rho*vec3(1.,.63,.45)*(.075*day*skyAccess+.135*sunlit*day*(1.-abs(nl)));
 }
 if(M==50){
   float scattered=1.-smoothstep(.22,.87,dot(skyAccess,vec3(.26,.59,.15)));
   color+=rho*day*(.06+.155*scattered)*vec3(.94,.89,.82)*(.4+.6*upward);
 }
 if(leaf){
  // Lit and transmitted sides share energy. Thin petals keep a cool skylight in tree shade.
  float back = max(-nl,0.);
  float phase = pow(max(0.,dot(-V,sun)),5.);
  float through = bloomCard ? .58 : M==27 ? .235 : .38;
  vec3 filterColor = bloomCard ? vec3(1.,.90,.91) : vec3(.79,1.,.58);
  float wrap = max(0.,1.-abs(nl))*(bloomCard?.16:.095);
  vec3 scatter = filterColor*(through*back+phase*(.18+.56*back));
  color += kd*sunRadiance*invPi*(front*(bloomCard?.86:.94)+wrap+scatter);
  vec3 transmittedSky = skyIntegral(-n)*vec3(.242,.26,.29);
  color += rho*filterColor*day*ao*(transmittedSky*skyAccess*through+.036);
 }else if(M!=5 && M!=40 && M!=18 && M!=9){
  // GGX with height-correlated Smith visibility and a roughness-filtered sky reflection.
  vec3 hSun = normalize(sun+V);
  float nh = clamp(dot(n,hSun),0.,1.), vh = clamp(dot(V,hSun),0.,1.);
  float den = nh*nh*(a2-1.)+1.;
  float D = a2*invPi/(den*den);
  float gv = front*sqrt(nv*nv*(1.-a2)+a2);
  float gl = nv*sqrt(front*front*(1.-a2)+a2);
  float vis = .5/max(.0001,gv+gl);
  vec3 F = f0+(1.-f0)*pow(1.-vh,5.);
  color += sunRadiance*front*(rho*(1.-metal)*(1.-F)*invPi+D*vis*F);
  vec3 r = reflect(-V,n);
  vec3 env = specEnv(r,rgh);
  vec4 fit = rgh*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
  float a004 = min(fit.x*fit.x,exp2(-9.28*nv))*fit.x+fit.y;
  vec2 ab = vec2(-1.04,1.04)*a004+fit.zw;
  vec3 dfg = max(f0*ab.x+ab.y,vec3(0.));
  vec3 specAccess = skyAccess*mix(ao,1.,.27*(1.-rgh));
  color += dfg*specAccess*mix(vec3(.022,.037,.081),env*.67,day);
 }
 // Local lanterns light the actual receiving surfaces with a smooth finite range.
 if(M!=5 && M!=40 && M!=9 && M!=18){
  for(int j=0;j<4;j++){
   vec3 center = j==0?lampA:j==1?lampB:j==2?lampC:lampD;
   vec3 delta = center-P;
   float d2 = dot(delta,delta);
   if(d2>=36.)continue;
   vec3 ldir = delta*inversesqrt(max(d2,.0001));
   float fall = max(0.,1.-d2*d2/1296.);
   float attenuation = fall*fall/(.28+d2);
   float flicker = .973+.027*cos(time*4.6+center.x*3.7+center.z);
   float localNL = dot(n,ldir);
   vec3 response = kd*(max(0.,localNL)+(leaf?.36*max(-localNL,0.):0.));
   // Warm light scattered by the paper of a carried lantern and reflected off the sleeve.
   if(skinSurface)
     response += kd*vec3(.245,.29,.38)*(1.-smoothstep(.44,3.2,d2))*(1.-day)*(.84-.33*localNL);
   if(!leaf && localNL>0.){
    vec3 halfDir = normalize(V+ldir);
    float localNH = clamp(dot(n,halfDir),0.,1.);
    float la2 = min(1.,a2+.025/(.16+d2));
    float den = localNH*localNH*(la2-1.)+1.;
    float lv = localNL*sqrt(nv*nv*(1.-la2)+la2);
    float ll = nv*sqrt(localNL*localNL*(1.-la2)+la2);
    vec3 lampF = f0+(1.-f0)*pow(1.-clamp(dot(V,halfDir),0.,1.),5.);
    response += lampF*(la2*localNL*.5/(den*den*max(.0001,lv+ll)));
   }
   float localStrength=human?(skinSurface?.79:.67):1.;
   color += response*lampColor*attenuation*flicker*(.15+1.51*(1.-day)*localStrength);
  }
 }
 if(M==4) color += rho*lampColor*(1.-day)*(.047+.24*lampScatter);
 if(hero&&M==4)color+=rho*day*skyIntegral(-n)*(.061+.101*max(0.,-nl)*sunlit);
 if(M==40){
   // Paper ribs are attached to the shell as it swings, not to the world grid.
   float rib=1.-smoothstep(.012,.108,abs(fract(U.y)-.5));
   float grain=.935+.09*vnoise(U*vec2(12.,18.));
   float paper=grain*(1.-.44*rib)*(.48+.52*nv);
   color=rho*(paper*(1.42+.045*sin(4.3*time)))+lampColor*.028;
 }
 if(M==5){
  float fiber = .88+.15*vnoise(world*30.)+.039*sin(P.y*124.);
  float flicker = 1.+.042*sin(P.x*5.+time*5.)+.021*sin(time*17.);
  color = rho*fiber*flicker*(.63+.37*nv)*mix(3.45,.63,day)+lampColor*.034;
  if(hero){
   float rib=1.-smoothstep(.032,.146,abs(fract(P.y*21.)-.5));
   color*=mix(.29+.9*nv,1.,.12)*(1.-rib*.19);
   color+=rho*(indirect+.29*front*sunlit*day);
  }
 }
 color = max(color,vec3(0.));
 if(M==9){
  vec2 p=P.xz;
  float a=vnoise(p*2.7+time*vec2(.16,-.24))-.5;
  float b=vnoise(p*5.5-time*vec2(.36,.1))-.5;
  float wave=sin(length(p-vec2(19.,25.))*9.-time*3.7)*exp(-.20*distance(p,vec2(18.,25.)));
  vec3 W=normalize(vec3(.12*a,1.,.135*b+.04*wave));
  W=normalize(W+vec3(.022*sin(p.x*8.33+p.y*3.1+time*1.19),0.,.016*cos(p.y*8.2-p.x*3.3+time*.875)));
  float f=pow(1.-clamp(dot(W,V),0.,1.),3.);
  vec4 clip=viewProj*vec4(P,1.);vec2 screenUV=clip.xy/clip.w*.5+.5;
  vec3 reflected=texture(mirrorTex,clamp(vec2(screenUV.x,1.-screenUV.y)+W.xz*.21,.001,.999)).rgb/bufferScale;
  if(abs(P.y-.08)>.35)reflected=fromSRGB(horizon);
  float dz=texture(pineTex,screenUV).r;
  float column=max(0.,.075/(1.-dz*(1.-.075/430.))-clip.w);
  vec2 bendUV=clamp(screenUV+W.xz*.145*smoothstep(.0,1.3,column),.001,.999);
  float testDepth=texture(pineTex,bendUV).r;
  if(testDepth<=gl_FragCoord.z)bendUV=screenUV;
  vec3 submerged=texture(leafTex,bendUV).rgb/bufferScale;
  vec3 absorb=exp(-min(column,8.)*vec3(.71,.275,.29));
  vec3 scattering=vec3(.018,.084,.068)*(.12+.88*day)*(.5+.5*sunlit);
  color=mix(submerged*absorb+scattering*(1.-absorb),reflected,.055+.89*f);
  color+=pow(max(dot(W,normalize(V+sun)),0.),550.)*sunCol*2.64*sunlit*day;
  float impact=distance(P.xz,vec2(19.,25.));
  float foam=(1.-smoothstep(.25,2.0,impact))*(.54+.52*fbm(P.xz*6.+time*.7));
  color=mix(color,vec3(.73,.82,.84)*(.18+.82*day),foam);
  alpha=smoothstep(.0,.19,column)*.975;
 }
 if(M==18){
   float trees=fbm(vec2(P.x+P.z*.6,P.y*.42)*.45);
   color=fromSRGB(albedo)*(.055+.84*day)*(.79+trees*.34);
   color=mix(color,fromSRGB(horizon),.25*(1.-smoothstep(1.,26.,P.y)));
 }
 if(M<30&&M!=9&&M!=18&&!leaf&&n.y>.36&&d<22.){
   float occlusion=footShade(sole0)*footShade(sole1)*footShade(sole2)*footShade(sole3);
   if(quality>=1.)occlusion*=footShade(sole4)*footShade(sole5);
   color*=mix(1.,occlusion,smoothstep(.36,.82,n.y));
 }
 float density=exp(-.034*max(0.,(eye.y+P.y)*.5))*(.00178+.0033*evening);
 float extinction=1.-exp(-d*density-max(0.,d-59.)*.00293);
 if(quality>1.5&&M!=18&&M!=9&&day>.15&&d>2.){
  vec3 ray=eye-P;float shafts=0.;
  for(int j=0;j<4;j++){
   vec3 samplePos=P+ray*((float(j)+hash(gl_FragCoord.xy))*.25);
   vec3 q=(sunProj*vec4(samplePos,1.)).xyz*.5+.5;
   if(max(abs(q.x-.5),abs(q.y-.5))<.48)shafts+=step(q.z-.001,texture(shadeMap,q.xy).r);
  }
  color+=sunCol*day*power*shafts*.014*(1.-exp(-d*.063))*(.23+pow(max(0.,dot(-V,sun)),3.)+.57*evening);
 }
 if(M==18)extinction*=.79;
 else extinction=max(extinction,smoothstep(.79,1.,d/(quality<.5?87.:quality<1.5?126.:quality<2.5?166.:218.)));
 color=mix(color,fogColor(-V),sat(extinction));
 frag=vec4(color*bufferScale,alpha);
}`;
const screenVS=`#version 300 es
out vec2 coord;
void main(){coord=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(coord*2.-1.,.999999,1.);}`;
const skyFS=shaderHead+`
in vec2 coord;out vec4 frag;
uniform highp sampler2DArray skyline;

// Equirectangular upper hemisphere. Overlap the outer six percent of each
// photograph. Use the short longitude derivative across the atan seam.
vec4 skyStrip(float layer, vec2 uv) {
  vec2 dx=dFdx(uv), dy=dFdy(uv);
  dx.x=(dx.x-floor(dx.x+.5))*.94;
  dy.x=(dy.x-floor(dy.x+.5))*.94;
  vec2 p=vec2(fract(uv.x)*.94,clamp(uv.y,.002,.998));
  vec4 s=textureGrad(skyline,vec3(p,layer),dx,dy);
  if(p.x<.06){
    vec4 endCap=textureGrad(skyline,vec3(p.x+.94,p.y,layer),dx,dy);
    s=mix(endCap,s,smoothstep(0.,.06,p.x));
  }
  return s;
}

void main(){
  vec2 xy=(coord*2.-1.)*vec2(aspect,1.)*zoom;
  vec3 ray=normalize(forward+rightDir*xy.x+topDir*xy.y);
  float h=max(0.,ray.y);
  float az=atan(ray.x,-ray.z+1.e-7)*.1591549431+.5;
  float v=1.-asin(min(h,1.))*.6366197724;
  float mu=clamp(dot(ray,sun),0.,1.);
  float dusk=evening*smoothstep(.025,.69,day);
  float night=1.-day;
  float skyAz=az+time*.00022+.00073*wind.x;
  float warp=sin(6.2831853*az+time*.014)*.003+wind.y*.0014;
  vec2 movingSky=vec2(skyAz,v+warp*(1.-h));
  vec3 noon=skyStrip(0.,movingSky).rgb;
  vec3 twilight=skyStrip(1.,movingSky+vec2(.083,0.)).rgb;
  vec3 stars=skyStrip(2.,vec2(az,v)).rgb;
  vec3 air=fromSRGB(horizon);
  vec3 sky=mix(stars*1.24,noon*1.42,day);
  sky=mix(sky,twilight*(.87+.48*mu),dusk);
  // Fade the pinched zenith into the local scattered skylight.
  sky=mix(sky,fromSRGB(skyTint)*1.26,smoothstep(.959,1.,h));
  vec2 cloudUV=ray.xz/(h+.136)*1.27+time*vec2(.0031,.0013)+wind*.007;
  float veil=smoothstep(.49,.85,fbm(cloudUV)+.14*fbm(4.1*cloudUV));
  veil*=smoothstep(.015,.22,h);
  vec3 diffuseCloud=mix(vec3(.018,.026,.050),vec3(1.29,1.34,1.40),day);
  diffuseCloud=mix(diffuseCloud,vec3(.86,.436,.298),dusk);
  sky=mix(sky,diffuseCloud,veil*(.098+.068*night));
  // Star positions remain on the celestial sphere as the cloud deck moves.
  vec2 grid=ray.xz/(h+.34)*271.;
  float seed=hash(floor(grid));
  float point=1.-smoothstep(.05,.32,length(fract(grid)-.5));
  sky+=vec3(.76,.84,1.)*smoothstep(.996,1.,seed)*point*night*night*
       smoothstep(.06,.38,h)*(.57+.12*sin(time*.75+seed*411.))*(1.-veil*.75);
  sky=mix(sky,air*(.90+.26*day),.55*(1.-smoothstep(.0,.143,h)));

  // Solar radius 0.266 degrees. Use chord length to resolve the small disk
  // at narrow focal lengths and antialias its perimeter at wide angles.
  float chord=length(ray-sun);
  float penumbra=max(.00033,.6*fwidth(chord));
  float disk=1.-smoothstep(.00464-penumbra,.00464+penumbra,chord);
  vec3 solarTint=mix(vec3(1.,.898,.721),vec3(1.,.448,.17),dusk);
  float haze=.112*pow(mu,7.)+.328*pow(mu,68.)+.85*pow(mu,1240.);
  sky+=solarTint*(haze+disk*14.)*(1.-.35*veil)*day*power;
  sky+=vec3(.54,.65,1.)*(.018*pow(mu,22.)+.31*disk)*night*night;

  // The nearer cedar belt shifts more strongly than the distant ridge.
  // Project angles before sampling so looking up and reflections agree.
  vec3 r=normalize(ray+(eye-vec3(0.,1.61,37.))/1150.);
  vec3 f=normalize(ray+(eye-vec3(0.,1.61,37.))/490.);
  float uR=atan(r.x,-r.z+1.e-7)*.1591549431+.5;
  float uF=atan(f.x,-f.z+1.e-7)*.1591549431+.5;
  vec4 hills=skyStrip(3.,vec2(2.*uR+.16,.825-2.22*r.y));
  vec4 cedars=skyStrip(4.,vec2(5.*uF+.42,.79-4.53*f.y));
  vec3 light=mix(vec3(.043,.074,.157),vec3(1.01,1.04,1.12),day);
  light=mix(light,vec3(.84,.59,.52),dusk*.78);
  vec3 mist=mix(air,sky,.17)+solarTint*(day*.074*pow(mu,7.));
  vec3 mountain=mix(hills.rgb*light,mist,.36+.19*mu);
  vec3 timber=mix(cedars.rgb*light,mist,.17+.097*mu);
  float ridgeline=smoothstep(.27,.84,hills.a)*(1.-smoothstep(.168,.198,r.y));
  float woodland=smoothstep(.22,.94,cedars.a)*(1.-smoothstep(.072,.139,f.y));
  vec3 linearHDR=mix(sky,mountain,ridgeline);
  linearHDR=mix(linearHDR,timber,woodland*.84);
  frag=vec4(linearHDR*bufferScale,1.);
}
`;
const postFS=shaderHead+`
in vec2 coord;out vec4 frag;
#include <tonemapping_pars_fragment>
uniform vec3 solar;
uniform highp sampler2D historyTex;
uniform float temporalWeight;
uniform float gradeMode,grainStrength,vignette,handheld,focalMM;
float distAt(vec2 uv){float z=texture(depthMap,uv).r;return .075/(1.-z*(1.-.075/430.));}
// Depth reconstructed in camera metres, positive Z forward. Pick the shorter
// finite difference to keep silhouettes from contaminating the floor normal.
vec3 localPoint(vec2 coord,float z){return vec3((coord*2.-1.)*vec2(aspect,1.)*zoom*z,z);}
float ambientContact(vec2 uv,float z){
 if(z<.2||z>58.)return 1.;
 vec3 p=localPoint(uv,z);
 vec2 du=vec2(pixel.x,0.),dv=vec2(0.,pixel.y);
 vec3 east=localPoint(uv+du,distAt(uv+du))-p,west=p-localPoint(uv-du,distAt(uv-du));
 vec3 north=localPoint(uv+dv,distAt(uv+dv))-p,south=p-localPoint(uv-dv,distAt(uv-dv));
 vec3 dx=abs(east.z)<abs(west.z)?east:west;
 vec3 dy=abs(north.z)<abs(south.z)?north:south;
 vec3 n=-normalize(cross(dx,dy));
 float radius=clamp(.57/(z*2.*zoom*pixel.y),3.,64.);
 float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))*6.283;
 int count=quality<1.5?6:quality<2.5?13:20;
 float occlusion=0.;
 for(int i=0;i<20;i++){
  if(i>=count)break;
  float a=phase+2.399963*float(i),scale=(float(i)+.75)/float(count);
  vec2 pointUV=uv+pixel*vec2(cos(a),sin(a))*(1.14+radius*scale*scale);
  vec3 ray=localPoint(pointUV,distAt(pointUV))-p;
  float len=length(ray);
  float attenuation=1.-smoothstep(.08,.85,len);
  float incidence=(dot(n,ray)-.004-.00034*z)/max(.001,len);
  occlusion+=max(0.,incidence-.065)*attenuation;
 }
 return 1.-min(.5,1.41*occlusion/float(count))*(1.-smoothstep(27.,58.,z));
}
void main(){
 vec2 st=coord;float d=distAt(st);
 vec3 col=textureLod(colorMap,st,0.).rgb;
 if(quality>0.5){
  vec3 a=textureLod(colorMap,st+pixel*vec2(.68,0.),0.).rgb;
  vec3 b=textureLod(colorMap,st-pixel*vec2(.68,0.),0.).rgb;
  vec3 c=textureLod(colorMap,st+pixel*vec2(0.,.68),0.).rgb;
  vec3 e=textureLod(colorMap,st-pixel*vec2(0.,.68),0.).rgb;
  // Choose the lower contrast direction to preserve thin dark joinery.
  float dx=length(a-b),dy=length(c-e),edge=max(dx,dy);
  vec3 avg=(a+b+c+e)*.25;
  float w=(dx+.031)/(dx+dy+.062);
  vec3 alongEdge=mix(a+b,c+e,w)*.5;
  float isolated=smoothstep(.085,.41,length(col-avg));
  float blend=max(.37*smoothstep(.08,.42,edge),isolated*.49);
  col=mix(col,mix(alongEdge,avg,.21+.55*isolated),blend);
 }
 float blur=clamp(abs(1.-focus/d)*aperture,0.,9.);
 if(blur>.32){
  for(int i=0;i<12;i++){
   float a=float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+1.)/12.)*pixel*blur;
   col+=textureLod(colorMap,st+o,.6).rgb;
  }col/=13.;
 }
 col/=bufferScale;
 if(quality>.5){
  float visibility=ambientContact(st,d);
  col*=mix(vec3(visibility),vec3(1.),vec3(.12,.14,.17));
  vec3 g=textureLod(colorMap,st,3.6).rgb/bufferScale;
  vec3 broad=textureLod(colorMap,st,5.22).rgb/bufferScale;
  col+=max(g-1.05,0.)*.076+max(broad-1.35,0.)*.048;
 }
 if(solar.z>0.&&quality>.5){
  float rays=0.;vec2 stepUV=(solar.xy-st)*.045;
  vec2 uv=st+stepUV*hash(gl_FragCoord.xy);
  for(int k=0;k<15;k++){uv+=stepUV;rays+=step(210.,distAt(uv));}
  col+=vec3(1.,.79,.54)*rays*.004*solar.z*day*max(0.,1.-distance(st,solar.xy));
 }
 float luma=dot(col,vec3(.2126,.7152,.0722));
 if(gradeMode<.5){
   col=mix(col,vec3(luma)*vec3(.98,1.01,1.05),.075);
   col*=.985;
 }else if(gradeMode<1.5){
   col=mix(col,vec3(luma)*vec3(1.02,1.01,.98),.095);
   col=pow(max(col,vec3(0.)),vec3(.985));
 }else if(gradeMode<2.5){
   col*=vec3(1.035,.986,.925);
   col=pow(max(col,vec3(0.)),vec3(.965));
 }else{
   col*=vec3(.91,.97,1.08);
   col=pow(max(col,vec3(0.)),vec3(1.025));
 }
 float edge=dot(st-.5,st-.5);
 col*=1.-vignette*clamp(edge*1.42,0.,1.);
 col=max(vec3(0.),col);
 col=toSRGB(ACESFilmicToneMapping(col));
 col+=grainStrength*(hash(gl_FragCoord.xy+time*17.13)-.5);
 if(temporalWeight>0.){
  vec3 old=texture(historyTex,st).rgb;
  float change=length(old-col);
  float w=temporalWeight*(1.-smoothstep(.105,.45,change));
  col=mix(col,clamp(old,col-.142,col+.142),w);
 }
 frag=vec4(col,1.);
}`;
const glowVS=shaderHead+`
layout(location=0) in vec4 center;
layout(location=1) in vec3 hue;
out vec3 color;
void main(){vec4 s=viewProj*vec4(center.xyz,1.);s.z-=min(.006,.001*max(.0,s.w));gl_Position=s;
 gl_PointSize=clamp(center.w/(pixel.y*zoom*max(.2,s.w)),2.,340.);
 color=hue*(.84-.69*day)*(.94+.06*sin(time*5.+center.x))*(1.-smoothstep(32.,92.,s.w));}`;
const glowFS=shaderHead+`in vec3 color;out vec4 frag;
void main(){float l=distance(gl_PointCoord,vec2(.5));frag=vec4(fromSRGB(color)*bufferScale*exp(-9.*l)*(1.-smoothstep(.4,.5,l)),1.);}`;
