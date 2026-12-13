// All atmospheric effects and materials are evaluated in the renderer. No network resources.
const shaderHead=`#version 300 es
precision highp float;
precision highp int;
uniform float time,day,evening,power,aspect,zoom,quality,clipY,exposure,aperture,focus;
uniform vec3 eye,sun,skyTint,horizon,forward,rightDir,topDir;
uniform vec2 pixel,wind;
uniform mat4 viewProj,sunProj;
uniform sampler2D shadeMap,mirrorTex,colorMap,depthMap,surfaceAtlas,flowers,leafTex,pineTex,grassTex,wearAtlas;
uniform vec3 lampA,lampB,lampC,lampD;

float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float vnoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){return .52*vnoise(p)+.26*vnoise(p*2.08)+.14*vnoise(p*4.27)+.08*vnoise(p*8.8);}
vec3 fogColor(vec3 r){return horizon+vec3(.28,.14,.04)*pow(max(dot(sun,r),0.),6.)*(.25+day);}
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
void main(){
 mat2 R=mat2(rotation.x,-rotation.y,rotation.y,rotation.x);
 P=pos*offsetSize.w;P.xz=R*P.xz;P+=offsetSize.xyz;
 N=normal;N.xz=R*N.xz;
 U=uv;M=int(rgba.a*255.+.5);C=rgba.rgb*tint;
 if(M==7||M==8||M==22||M==16||M==17||M==19||M==20){
  float s=sin(dot(P.xz,vec2(.45,.39))+time*1.94)+.36*sin(time*3.26+P.x*.92);
  float bend=M==20?U.y*U.y:clamp(pos.y*.95,0.,1.);
  float a=(M==16||M==17||M==19||M==20)?.084:.057;
  P.xz+=wind*(s*a*bend);P.y+=.012*cos(P.x+P.z+time*2.26)*bend;
 }
 if(M==21)P.z+=wind.x*.036*U.y*U.y*sin(P.x*4.+time*2.4);
 gl_Position=viewProj*vec4(P,1.);
}`;
const surfaces=shaderHead+`
in vec3 P,N,C;
in vec2 U;
flat in int M;
out vec4 frag;
vec3 atlas(vec2 p,vec2 corner){
 vec2 u=corner*.5+.006+.486*abs(fract(p*.5)*2.-1.);
 return textureGrad(surfaceAtlas,u,dFdx(p)*.49,dFdy(p)*.49).rgb;
}
vec3 worn(vec2 p,vec2 corner){
 vec2 u=corner*.5+.008+.483*abs(fract(p*.5)*2.-1.);
 return textureGrad(wearAtlas,u,dFdx(p)*.49,dFdy(p)*.49).rgb;
}
float spray(vec2 uv){
 if(M==16)return texture(flowers,vec2(uv.x,1.-uv.y)).a-.312;
 if(M==19)return texture(pineTex,vec2(uv.x,1.-uv.y)).a-.31;
 if(M==20)return texture(grassTex,vec2(uv.x,1.-uv.y)).a-.30;
 return texture(leafTex,vec2(uv.x,1.-uv.y)).a-.40;
}`;
const depthFS=surfaces+`void main(){if((M==16||M==17||M==19||M==20)&&spray(U)<0.) discard;frag=vec4(1.);}`;
const surfaceFS=surfaces+`
uniform highp sampler3D lightField;

// Nine real SH coefficients convolved against the cosine lobe, from Pathway Morning.
uniform highp sampler2DArray scanMap;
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
 vec3 base=textureGrad(scanMap,vec3(st,float(layer*3)),gx,gy).rgb;
 vec3 tangentN=textureGrad(scanMap,vec3(st,float(layer*3+1)),gx,gy).rgb*2.-1.;
 vec3 metrics=textureGrad(scanMap,vec3(st,float(layer*3+2)),gx,gy).rgb;
 vec3 u=cross(dFdy(P),normal),v=cross(normal,dFdx(P));
 vec3 T=u*gx.x+v*gy.x,B=-(u*gx.y+v*gy.y);
 float inv=inversesqrt(max(max(dot(T,T),dot(B,B)),.00000000000000001));
 vec3 tn=normalize(normal*max(.25,tangentN.z)+(tangentN.x*T+tangentN.y*B)*inv);
 normal=normalize(mix(normal,tn,intensity));
 c=mix(c,base,weight);
 occ=mix(1.,metrics.r,.91);
 rough=clamp(metrics.g,.237,.925);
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
float shadow(vec3 n){
 vec3 q=(sunProj*vec4(P+.022*n,1.)).xyz*.5+.5;
 float f=max(abs(q.x-.5),abs(q.y-.5));
 if(f>.5||q.z>1.||q.z<0.)return 1.;
 float amount=0.;vec2 s=1./vec2(textureSize(shadeMap,0));
 float z=q.z-.00016-.00024*(1.-abs(dot(n,sun)));
 if(quality<.5)amount=step(z,texture(shadeMap,q.xy).x);
 else {
  int count=quality<1.5?4:quality<2.5?9:14;
  float rot=6.283*hash(gl_FragCoord.xy);
  for(int j=0;j<14;j++){
   if(j>=count)break;
   float a=float(j)*2.39996+rot;
   vec2 o=vec2(cos(a),sin(a))*sqrt((float(j)+.5)/float(count));
   amount+=step(z,texture(shadeMap,q.xy+o*s*(quality<1.5?1.18:2.04)).x);
  }
  amount/=float(count);
 }
 return mix(amount,1.,smoothstep(.42,.5,f));
}
void main(){
 if(clipY>0.&&P.y<.085)discard;
 vec3 V=eye-P;float d=max(.001,length(V));V/=d;
 vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 vec3 albedo=C;float spec=.032;float alpha=1.;
 vec2 world=P.xz+P.y*vec2(.427,.36);
 if(M==16||M==17||M==19||M==20){
  if(spray(U)<0.)discard;
  vec2 coord=vec2(U.x,1.-U.y);
  vec3 t=M==16?texture(flowers,coord).rgb:M==17?texture(leafTex,coord).rgb:M==19?texture(pineTex,coord).rgb:texture(grassTex,coord).rgb;
  float l=dot(t,vec3(.21,.67,.12));
  float clouds=vnoise(world*.72);
  n=normalize(n*.34+vec3(.86*(U.x-.5),M==20?.82:.52,.93*(U.y-.5)));
  if(M==16){
   albedo=t*mix(vec3(1.),C*vec3(1.04,1.14,1.12),.39);
   albedo*=.889+.117*clouds+.102*U.y;
   albedo=mix(albedo,C,.074);
   n=normalize(vec3(n.x*.56,.77,n.z*.56)+.14*vec3(vnoise(P.xy*6.)-.5,.4,vnoise(P.yz*5.8)-.5));
  }else if(M==17){
   albedo=mix(C*(.30+l*1.63),t,C.r>C.g?.10:.56);
   albedo*=.76+.28*clouds+.13*U.y;
  }else if(M==19){
   albedo=mix(C*(.32+l*1.92),t*vec3(.66,.84,.69),.57)*(.76+.26*U.y+.15*clouds);
  }else {
   albedo=mix(C*(.18+l*1.65),t*vec3(.87,.95,.85),.51)*(.46+.67*smoothstep(.02,.85,U.y));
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
 // Linear radiance. Keep skylight, sun, transmitted light and local emitters independent.
 bool leaf=M==7||M==8||M==22||M==16||M==17||M==19||M==20;
 float lightV=max(dot(n,sun),0.);
 if(leaf)lightV=.15+.85*abs(dot(n,sun));
 float sunlit=shadow(n);
 float hemi=.5+.5*n.y;
 vec4 gi=probe(P+n*(leaf?.23:.59));
 vec3 skyEnergy=clamp(gi.rgb,0.,1.18);
 vec3 bounce=mix(vec3(.027,.044,.103),vec3(.214,.277,.372),day)*mix(.49,1.23,hemi);
 bounce+=vec3(.147,.104,.064)*(1.-hemi)*day;
 vec3 sunCol=mix(vec3(.38,.57,1.),mix(vec3(1.,.805,.574),vec3(1.,.43,.19),evening),day);
 vec3 ambient=vec3(.16,.144,.129)+.9*pow(max(skyEnergy,vec3(0.)),vec3(.84));
 if(leaf)ambient+=.08;
 float lampScatter=min(1.5,gi.a);
 vec3 lampColor=vec3(1.,.402,.106);
 vec3 envLight=skyIntegral(n);
 bounce=mix(bounce,vec3(.218,.232,.247)*envLight,.64*day);
 vec3 indirect=bounce*ambient*materialAO+lampColor*(.18+.53*(1.-day))*lampScatter;
 vec3 direct=sunCol*(.047+1.26*day)*lightV*sunlit*power;
 vec3 rho=pow(max(vec3(.0),albedo),vec3(2.16));
 vec3 color=rho*(indirect+direct);
 if(!leaf&&M!=5&&M!=18&&M!=9){
  float rgh=M==13?.284+.29*patinaAge:M==3?.36:M==1?.48:M==12?.54:M==2?.65-.273*damp:.78;
  vec3 H=normalize(sun+V);
  float NV=max(dot(n,V),.024),NL=max(dot(n,sun),.001),NH=clamp(dot(n,H),.0,1.);
  float VH=clamp(dot(V,H),0.,1.);
  if(roughness>0.)rgh=roughness;
  float a2=rgh*rgh*rgh*rgh;
  float denom=NH*NH*(a2-1.)+1.;
  float D=a2/(3.14159265*denom*denom);
  float k=(rgh+1.)*(rgh+1.)*.125;
  float G=(NV/(NV*(1.-k)+k))*(NL/(NL*(1.-k)+k));
  float metal=M==13?.78-.53*patinaAge:0.;
  vec3 baseF=mix(vec3(.031),rho,metal);
  vec3 F=baseF+(1.-baseF)*pow(1.-VH,5.);
  vec3 specular=D*G*F/(4.*NV*NL);
  vec3 pathLight=sunCol*sunlit*power*(.087+2.9*day);
  color+=min(vec3(1.4),specular)*NL*pathLight*.83;
  float skyF=pow(1.-NV,5.);
  vec3 reflection=mix(horizon,skyTint,max(0.,reflect(-V,n).y));
  vec3 env=specEnv(reflect(-V,n),rgh);
  vec3 coat=mix(baseF,vec3(1.),skyF);
  color+=coat*skyEnergy*materialAO*mix(reflection*reflection,env,.75*day)*(.084+.42*metal+.28*damp)*(1.-.56*rgh);
 }
 if(P.z>0.&&P.z<109.&&abs(P.x)<12.){
  float base=1.-smoothstep(.0,.69,P.y);
  float ao=1.-smoothstep(.25,.93,length(vec2(abs(P.x)-3.4,P.z-72.)));
  color*=1.-base*(.17*ao+.072*(1.-abs(n.y)));
 }
 if(leaf){
  float transmission=.25*pow(max(dot(-V,sun),0.),5.)+.035;
  color+=rho*day*transmission*sunCol*(.63+.37*sunlit);
  color+=rho*sunCol*sunlit*day*pow(max(0.,dot(-V,normalize(sun+n*.29))),3.)*(M==8?.46:.22);
  if(M==16)color*=.87+.15*vnoise(P.xz*3.+P.y*.68)+.11*vnoise(world*13.);
 }
 vec4 distances=vec4(distance(lampA,P),distance(lampB,P),distance(lampC,P),distance(lampD,P));
 float lampLight=dot(max(1./(1.+distances*distances)-.04,vec4(0.)),vec4(1.));
 color+=rho*lampColor*lampLight*(.51+1.2*(1.-day))*(.971+.029*cos(time*4.6+P.x));
 if(M==4)color+=vec3(.191,.056,.014)*(1.-day)+vec3(.026,.021,.016)*day;
 if(M==5){
  float k=.86+.15*vnoise(world*30.)+.048*sin(P.y*124.);
  k*=.46+.54*max(0.,dot(n,V));
  color=rho*k*(2.74-2.24*day+.082*sin(P.x*5.+time*5.)+.062*sin(time*17.))+vec3(.088,.039,.014);
 }
 // Film shoulder with a low-luminance linear toe. Preserve subtle variation in white blossoms.
 color=max(color,vec3(0.));
 color*=mix(1.075,.93,smoothstep(.18,.86,day));
 color=pow((color*(1.63*color+.255))/(color*(1.56*color+.783)+.225),vec3(.466));
 if(M==9){
  vec2 p=P.xz;
  float a=vnoise(p*2.7+time*vec2(.16,-.24))-.5;
  float b=vnoise(p*5.5-time*vec2(.36,.1))-.5;
  float wave=sin(length(p-vec2(19.,25.))*9.-time*3.7)*exp(-.20*distance(p,vec2(18.,25.)));
  vec3 W=normalize(vec3(.12*a,1.,.135*b+.04*wave));
  W=normalize(W+vec3(.022*sin(p.x*8.33+p.y*3.1+time*1.19),0.,.016*cos(p.y*8.2-p.x*3.3+time*.875)));
  float f=pow(1.-clamp(dot(W,V),0.,1.),3.);
  vec4 clip=viewProj*vec4(P,1.);vec2 screenUV=clip.xy/clip.w*.5+.5;
  vec3 reflected=texture(mirrorTex,clamp(vec2(screenUV.x,1.-screenUV.y)+W.xz*.37,.001,.999)).rgb;
  if(abs(P.y-.08)>.35)reflected=horizon;
  color=mix(vec3(.044,.237,.214)*(.33+.62*day)*(.67+.33*sunlit),reflected,.43+.53*f);
  color+=pow(max(dot(W,normalize(V+sun)),0.),470.)*sunCol*.84+wave*.035;
  alpha=.69+.284*f;
 }
 if(M==18){
   float trees=fbm(vec2(P.x+P.z*.6,P.y*.42)*.45);
   color=albedo*(.28+.68*day)*(.79+trees*.34);
   color=mix(color,horizon,.25*(1.-smoothstep(1.,26.,P.y)));
 }
 float extinction=1.-exp(-d*(.00287+.0026*evening)-max(0.,d-43.)*.0044);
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
 frag=vec4(color,alpha);
}`;
const screenVS=`#version 300 es
out vec2 coord;
void main(){coord=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(coord*2.-1.,.999999,1.);}`;
const skyFS=shaderHead+`
in vec2 coord;out vec4 frag;
void main(){
 vec2 st=coord*2.-1.;
 vec3 D=normalize(forward+zoom*(st.x*aspect*rightDir+st.y*topDir));
 float u=max(D.y,0.),s=max(0.,dot(D,sun));
 vec3 c=mix(horizon,skyTint,pow(smoothstep(0.,.92,u),.53));
 if(u>0.){
 vec2 uv=D.xz/(u+.11)*1.45+time*vec2(.012,.004);
 float m=fbm(uv)+.125*fbm(uv*4.)+.051*fbm(uv*15.);
 float cloud=smoothstep(.545,.8,m)*smoothstep(0.,.17,u);
 c=mix(c,mix(vec3(.22,.23,.39),vec3(.79,.82,.84)+.24*smoothstep(.5,.77,m),day)+vec3(.16,.02,.01)*evening,cloud*.88);
 vec2 p=D.xz/(D.y+.28)*366.;
 c+=smoothstep(.993,1.,hash(floor(p)))*(1.-day)*(1.-smoothstep(.07,.34,length(fract(p)-.5)))*.98;
 }
 c+=mix(vec3(.56,.7,1.),vec3(1.,.72,.36),day)*(.22*pow(s,10.)+.50*pow(s,96.)+smoothstep(.9994,.99965,s));
 frag=vec4(c,1.);
}`;
const postFS=shaderHead+`
in vec2 coord;out vec4 frag;
uniform vec3 solar;
uniform sampler2D historyTex;
uniform float temporalWeight;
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
  float edge=max(length(a-b),length(c-e));
  col=mix(col,(a+b+c+e)*.25,.36*smoothstep(.08,.42,edge));
 }
 float blur=clamp(abs(1.-focus/d)*aperture,0.,9.);
 if(blur>.32){
  for(int i=0;i<12;i++){
   float a=float(i)*2.4;vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+1.)/12.)*pixel*blur;
   col+=textureLod(colorMap,st+o,.6).rgb;
  }col/=13.;
 }
 if(quality>.5){
  float visibility=ambientContact(st,d);
  col*=mix(vec3(visibility),vec3(1.),vec3(.02,.045,.086));
  vec3 g=textureLod(colorMap,st,3.6).rgb;
  vec3 broad=textureLod(colorMap,st,5.22).rgb;
  col+=max(g-.77,0.)*.131+max(broad-.76,0.)*.092;
 }
 if(solar.z>0.&&quality>.5){
  float rays=0.;vec2 stepUV=(solar.xy-st)*.045;
  vec2 uv=st+stepUV*hash(gl_FragCoord.xy);
  for(int k=0;k<15;k++){uv+=stepUV;rays+=step(210.,distAt(uv));}
  col+=vec3(1.,.79,.54)*rays*.004*solar.z*day*max(0.,1.-distance(st,solar.xy));
 }
 col*=exposure;
 col=max(col,vec3(0.));col=col*(1.047-.071*col);
 col=mix(col,smoothstep(vec3(0.),vec3(1.),col),.113);
 col=mix(vec3(dot(col,vec3(.24,.66,.1))),col,.863);
 col*=1.-.24*dot(st-.5,st-.5);
 col+=.007*(hash(gl_FragCoord.xy)-.5);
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
void main(){float l=distance(gl_PointCoord,vec2(.5));frag=vec4(color*exp(-9.*l)*(1.-smoothstep(.4,.5,l)),1.);}`;
