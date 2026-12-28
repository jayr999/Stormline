// Stormline shaders. Every surface is procedural: no image files are loaded.
const GLSL = {};

// ---------- shared by every surface ----------
GLSL.common = (/Windows/.test(navigator.userAgent) ? '#define SHTAP(p) textureGrad(uShadow,p,vec2(0.),vec2(0.))\n' : '#define SHTAP(p) textureLod(uShadow,p,0.)\n') + `
precision highp float; precision highp sampler2DShadow;
vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&2139095040u;return b.x==2139095040u||b.y==2139095040u||b.z==2139095040u?vec3(0.):c;}
float pw(float a,float b){return pow(max(a,float(1e-7)),b);}
vec2 pw(vec2 a,vec2 b){return pow(max(a,vec2(1e-7)),b);}
vec3 pw(vec3 a,vec3 b){return pow(max(a,vec3(1e-7)),b);}
vec4 pw(vec4 a,vec4 b){return pow(max(a,vec4(1e-7)),b);}
#define pow pw
uniform float uCamo,uTime,uNight,uCloud,uRain,uWet,uSnow,uFlash,uReflPass,uFogD;
uniform vec3 uSunDir,uMoonDir,uKeyDir,uKeyCol,uSkyTop,uSkyHor,uGlow,uFogCol;
uniform sampler2D uNoise,uAoMap; uniform sampler2DShadow uShadow; uniform mat4 uShadowMat;
uniform float fxNoise,fxNormal,fxRough,fxAO,fxShadow,fxSSS,fxRefl,fxCaus,fxRim,fxPBR,fxSoft,fxDyn,fxPOM,fxLeaf,fxAlpha,fxScan,fxInt,fxInv,fxSlp,flk,curl;uniform vec4 uLtP[6];uniform vec3 uLtC[6];uniform sampler2D uCurl;uniform vec3 uEye,uCubePos;
uniform sampler2D uShadowC;uniform samplerCube uCube;uniform float uQ;uniform vec4 uFire[2],uMz,uCh72[6];uniform float uHz72,uSd72;uniform vec4 uDr73;bool dr73(vec3 p){float w=abs(uDr73.w);if(w<.04)return false;vec3 d=p-uDr73.xyz;return uDr73.w>0.?abs(d.x)<.5&&abs(d.z)<w&&d.y<2.7&&d.y>-.1:abs(d.z)<.5&&abs(d.x)<w&&d.y<2.7&&d.y>-.1;}
// how much of a flickering fire's light people in between block
float fsh72(vec3 p,vec3 L){float s=1.;for(int i=0;i<6;i++){vec4 c=uCh72[i];if(c.w<=0.)break;vec2 b=L.xz-p.xz,q=c.xz-p.xz;if(dot(q,q)<.2*c.w*c.w*.33)continue;float t=clamp(dot(q,b)/max(dot(b,b),1e-3),0.,1.);if(t<=0.||t>=.985)continue;float d=length(q-b*t),y=mix(p.y,L.y,t),r=.13*c.w,f=.05+.34*t;s*=1.-.88*smoothstep(r+f,r-f*.35,d)*smoothstep(c.y-.12,c.y+.1,y)*smoothstep(c.y+c.w+f*.6,c.y+c.w-f,y);}return s;}
uniform vec3 uMzD,uIn0,uIn1,uInC;
float sat(float x){return clamp(x,0.,1.);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 ns(vec2 p){return mix(vec4(.5),texture2D(uNoise,p),fxNoise);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
// Light spreads over a sphere, so it fades with the square of distance; the window brings it to exactly zero at its reach
float isq(float r2,float R){if(fxInv<.5)return sat(1.-sqrt(r2)/R)*.055;float w=r2/(R*R);w=sat(1.-w*w);return w*w/(r2+.5);}
vec2 crl(vec2 p){return (texture2D(uCurl,p).rg*2.-1.)*curl;}
uniform float uLmN;uniform uvec4 uLmp[9];float lmOn(vec2 id){if(uLmN<.5)return 1.;vec2 p=id*2.+1.,c=floor(p/32.)+12.;if(min(c.x,c.y)<0.||max(c.x,c.y)>23.)return 1.;int k=(int(c.y)*24+int(c.x))*2+(abs(abs(mod(p.x,64.)-32.)-9.)<2.?1:0);uvec4 v=uLmp[k>>7];int q=(k>>5)&3;uint w=q==0?v.x:q==1?v.y:q==2?v.z:v.w;return (w>>uint(k&31)&1u)==1u?0.:1.;}
float fk(vec2 id){return lmOn(id)*(flk<.5||hash(id+.37)<.93?1.:mix(.12,1.,smoothstep(.36,.5,texture2D(uNoise,vec2(uTime*.045,hash(id))).r*.6+texture2D(uNoise,vec2(uTime*.17,hash(id)+.5)).g*.4)));}
// What lies on a surface depends on how it leans: dust and moss settle on top, rain streaks and grime run down the sides
void slope(vec3 wp,vec3 G,float k,inout vec3 alb,inout float ro){if(fxSlp<.5||uReflPass>.5)return;k*=1.-smoothstep(110.,170.,distance(wp,cameraPosition));if(k<=0.)return;vec4 b=ns(wp.xz*.23+wp.y*.05);
  if(G.y>.2){vec4 a=ns(wp.xz*.043);float up=smoothstep(.45,.8,G.y+(b.g-.5)*.35)*k,ms=up*smoothstep(.5,.66,a.r*.7+b.r*.3)*exp(-max(wp.y,0.)*.012);
  alb=mix(alb,alb*.62+vec3(.115,.1,.078),up*(.3+.45*b.r));ro=mix(ro,.95,up*.6);alb=mix(alb,vec3(.055,.095,.022)*(.6+b.r),ms*.8);}
  if(abs(G.y)<.55){float dn=(1.-smoothstep(.2,.55,abs(G.y)))*k,q=dot(wp.xz,vec2(abs(G.z),abs(G.x)))+dot(wp.xz,vec2(.13));float st=ns(vec2(q*.21,wp.y*.013)).a;
  alb*=1.-dn*(.3*smoothstep(.5,.78,st*.65+b.g*.35)+.34*exp(-max(wp.y,0.)*1.1)*(.5+b.g));ro=mix(ro,.9,dn*.3*smoothstep(.5,.8,st));}}
// Sky colour in a direction (cheap version used in reflections and ambient)
vec3 skyBase(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uSkyHor,uSkyTop,1.-exp(-h*3.2));
  float s=max(dot(d,uSunDir),0.);
  c+=uGlow*(pow(s,6.)*.35*exp(-h*2.)+pow(s,60.)*.5);
  return mix(c,uFogCol*.6,sat(-d.y*3.))+uFlash*vec3(.5,.6,.9)*.5;
}
float unpk(vec4 c){return dot(c.rgb,vec3(1.,1./255.,1./65025.));}
// Contact-hardening soft shadow: find how far away the blocker is, then widen the filter to match.
// The filter follows the slope of the receiving plane, so wide penumbras don't self-shadow.
float shadow(vec3 wp,vec3 n){
  if(fxShadow<.5||uReflPass>.5)return 1.;
  if(dot(n,uKeyDir)<-.03)return 0.; // turned away from the light: nothing to look up
  vec4 q=uShadowMat*vec4(wp+n*.3,1.);vec3 p=q.xyz*.5+.5;
  float e=max(abs(q.x),abs(q.y));if(e>.99||p.z>1.)return 1.;
  float a=ign(gl_FragCoord.xy)*6.283,s=0.,R=.0016;
  vec3 ln=(mat3(uShadowMat)*n)*vec3(22500.,22500.,301950.);vec2 gr=clamp(-ln.xy/min(ln.z,-1e-3),-2.5,2.5);
  if(fxSoft>.5){float bd=0.,bn=0.;for(int i=0;i<6;i++){float r=sqrt((float(i)+.5)/6.)*.0052,t=a+float(i)*2.39996;vec2 o=r*vec2(cos(t),sin(t));
      float d=unpk(textureLod(uShadowC,p.xy+o,0.));if(d<p.z+dot(gr,o)-.0009){bd+=d;bn++;}}
    if(bn<.5)R=.0006;else R=clamp((p.z-bd/bn)*1099.*.00016,.0005,.0056);}
  // four wide taps settle most of the picture; only the soft edge between light and shade gets the full filter
  {float s4=0.;for(int i=0;i<4;i++){float r=sqrt((float(i)+.7)/4.)*R*1.08,t=a+float(i)*1.5708;vec2 o=r*vec2(cos(t),sin(t));s4+=SHTAP(vec3(p.xy+o,p.z+dot(gr,o)-.00028));}if(s4<.004)return smoothstep(.85,.99,e);if(s4>3.996)return 1.;}
  float K=uQ>15.?16.:10.;for(int i=0;i<16;i++){if(float(i)>=K)break;float r=sqrt((float(i)+.5)/K)*R,t=a+float(i)*2.39996;vec2 o=r*vec2(cos(t),sin(t));
    s+=SHTAP(vec3(p.xy+o,p.z+dot(gr,o)-.00028));}
  return mix(s/K,1.,smoothstep(.85,.99,e));
}
// Water caustics: two drifting cellular layers, keep only where both are bright
// Callers check fxCaus, never this function: testing fxCaus<.5 in here, inside light()'s fxCaus>.5 branch, sends Direct3D's shader compiler (fxc) into endless recursion and kills the browser's graphics process.
float caustic(vec2 p,float l){
  vec2 w=(textureLod(uNoise,p*.02+uTime*.006,max(l-1.,0.)).rg-.5)*.7;
  float a=textureLod(uNoise,p*.045+w*.12+uTime*vec2(.008,.005),l).b;
  float b=textureLod(uNoise,p*.058-w*.10-uTime*vec2(.006,.009)+.37,l).b;
  return pow(1.-min(a,b),7.)*1.1+pow(1.-max(a,b),5.)*2.6;
}
// Street lamps sit on a regular grid, so the nearest one can be found with a mod()
vec3 lampPos(vec3 p){
  vec2 b=vec2(floor(p.x/64.)*64.+32.,floor(p.z/64.)*64.+32.);
  vec2 c=floor(p.xz/32.);vec2 s=mod(c.yx,2.)*2.-1.;
  vec3 A=vec3(b.x+s.x*9.,7.,c.y*32.+16.),B=vec3(c.x*32.+16.,7.,b.y+s.y*9.);
  vec3 da=A-p,db=B-p;return dot(da,da)<dot(db,db)?da:db;
}
vec3 lamps(vec3 p,vec3 n){
  if(uNight<.01||p.y>16.||max(abs(p.x),abs(p.z))>362.)return vec3(0.);
  vec3 d=lampPos(p);float r=dot(d,d);
  return vec3(1.,.62,.28)*uNight*(fxInv>.5?31.:16.)*fk(floor((p.xz+d.xz)*.5))*max(dot(n,d)/sqrt(r)*.7+.3,0.)*isq(r,20.);
}
float ggx(vec3 N,vec3 H,float r){float a=r*r;a*=a;float d=max(dot(N,H),0.);d=d*d*(a-1.)+1.;return a/(3.1416*d*d);}
// Sky plus a soft procedural skyline, for polished metal and ceramic
vec3 cityEnv(vec3 d){vec3 c=skyBase(d);if(d.y>.5)return c;float az=atan(d.z,d.x)*7.,i=floor(az),k=hash(vec2(i,3.))*.42+.04;
  float e=smoothstep(.03,-.03,d.y-k);vec3 t=mix(uFogCol*.35,uSkyHor*.3,hash(vec2(i,1.)))+uNight*vec3(.3,.2,.1)*step(.6,hash(floor(vec2(az*4.,d.y*30.))));
  if(d.y<0.)t=mix(t,uFogCol*.22,sat(-d.y*6.));return mix(c,t,e);}
// Live reflections: a cube map of the real city, re-rendered one face per frame around the player
// envL has no on/off check of its own, for callers that have already checked (see caustic)
vec3 envL(vec3 R,float rough,vec3 wp){
  vec3 o=wp-uCubePos;float l2=dot(o,o),b=dot(o,R);if(l2<8100.)R=o+R*(-b+sqrt(b*b-l2+10000.));
  return min(textureLod(uCube,R,rough*5.5).rgb,vec3(9.));}
vec3 envr(vec3 R,float rough,vec3 wp){vec3 r=vec3(0.);if(fxDyn<.5||uReflPass>.5)r=cityEnv(R);else r=envL(R,rough,wp);return r;}
// One lighting model for everything: sun/moon + sky ambient + specular + SSS + rim
vec3 light(vec3 wp,vec3 N,vec3 G,vec3 V,vec3 alb,float rough,float metal,float ao,float sss,float rim){
  rough=mix(.75,rough,fxRough);ao=mix(1.,ao,fxAO);
  vec3 L=uKeyDir,H=normalize(L+V);
  float nl=dot(N,L),sh=shadow(wp,G),nv=max(dot(N,V),0.001);
  sh*=mix(1.,smoothstep(.25,.6,ns((wp.xz+wp.y*L.xz)*.0016+uTime*.002).r+.12),.45*fxShadow);
  vec3 F0=mix(vec3(.04),alb,metal),F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.);
  float w=.45*sss*fxSSS;vec3 dif=alb*(1.-metal),c;
  vec3 amb=mix(uFogCol*.32,uSkyTop*.55+uSkyHor*.38,N.y*.5+.5);
  float inn=step(uIn0.x,wp.x)*step(wp.x,uIn1.x)*step(uIn0.y,wp.y)*step(wp.y,uIn1.y)*step(uIn0.z,wp.z)*step(wp.z,uIn1.z);if(inn>.5)amb=uInC*(.62+.38*N.y)*(.65+.35*(1.-uNight)); // under office lights
  if(fxPBR>.5){ // metal/rough Cook-Torrance: GGX lobe, Smith shadowing, Schlick Fresnel, energy shared between lobes
    float a=max(rough*rough,.004),n1=max(nl,0.);
    float vis=.5/max(mix(2.*n1*nv,n1+nv,a),.02);
    c=dif*(1.-F)*uKeyCol*max((nl+w)/(1.+w),0.)*mix(sh,1.,w*.3);
    c+=uKeyCol*min(ggx(N,H,max(rough,.07))*vis*F*3.1416*n1,vec3(14.))*sh;
    // image-based part: split-sum fit, sky blurred by roughness, multi-bounce energy put back
    vec4 r4=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;
    vec2 ab=vec2(-1.04,1.04)*a4+r4.zw;vec3 Es=F0*ab.x+ab.y;Es*=1.+F0*(1./max(ab.x+ab.y,.2)-1.);if(sss>0.)Es*=sss>.9?.07:.22;
    vec3 R=reflect(-V,N);float so=mix(1.,sat(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao),.8);
    c+=(dif*(1.-Es)*amb+Es*mix(envr(R,rough,wp)*(1.-.9*inn),amb*1.15,sat(rough*1.25))*so)*mix(1.,ao,.999);
  }else{c=dif*uKeyCol*max((nl+w)/(1.+w),0.)*mix(sh,1.,w*.3)+uKeyCol*vec3(.12)*pow(max(dot(N,H),0.),24.)*sh+dif*amb*ao;}
  c+=dif*lamps(wp,N)*ao;
  if(uMz.w>.01){vec3 d=uMz.xyz-wp;float r=dot(d,d),q=sqrt(r)+.01,cn=smoothstep(.68,.93,dot(-d,uMzD)/q);c+=(dif+.05)*vec3(1.,.74,.4)*uMz.w*(cn*1.5+.16)*(max(dot(N,d)/q,0.)*.85+.15)*34./(9.+r)*ao;} // muzzle spotlight
  for(int i=0;i<2;i++)if(uFire[i].w>.01){vec3 d=uFire[i].xyz-wp;float r=dot(d,d);c+=(dif+.04)*vec3(1.,.42,.12)*uFire[i].w*(max(dot(N,d)/sqrt(r+.01),0.)*.8+.2)*30.*min(isq(r,26.),.2)*(r<676.?fsh72(wp,uFire[i].xyz):1.);}
  for(int i=0;i<6;i++){if(uLtP[i].w<=0.)break;vec3 d=uLtP[i].xyz-wp;float r=dot(d,d),R=uLtP[i].w;if(r>R*R)continue;c+=(dif+.03)*uLtC[i]*(max(dot(N,d)/sqrt(r+.01),0.)*.85+.15)*min(isq(r,R),.45)*ao;}
  c+=dif*uFlash*vec3(.7,.8,1.2)*(.5+.5*N.y);
  if(sss>0.){ // light that enters the far side and leaks out toward the eye
    vec3 T=normalize(L+N*.35);float t=pow(sat(dot(V,-T)),3.)*1.5+.12*sat(-nl);
    c+=pow(alb,vec3(.7))*uKeyCol*t*sss*fxSSS*mix(sh,1.,.35)*vec3(1.15,1.,.7);
  }
  if(fxCaus>.5&&uReflPass<.5&&wp.y<13.&&N.y<.75&&uKeyDir.y>.14){
    float park=step(.5,texture2D(uAoMap,wp.xz/800.+.5).g);vec2 l=abs(mod(wp.xz+32.,64.)-32.);
    float wd=min(abs(wp.z-128.)-24.,mix(99.,max(l.x,l.y)-14.,park)),ne=smoothstep(12.,0.,wd)*exp(-max(wp.y,0.)*.16);
    if(ne>.02)c+=dif*uKeyCol*caustic(vec2(wp.x+wp.z,wp.y*1.25)*1.3,clamp(log2(distance(cameraPosition,wp)*.07+1e-3),0.,6.))*ne*(.35+.3*max(-N.y,0.))*uKeyDir.y*(1.-uCloud*.6);}
  float f=pow(1.-nv,3.5)*rim*fxRim;
  c+=f*(uSkyHor*.9+uKeyCol*.35*sat(dot(-V,L)*.6+.5))*mix(.4,1.,ao);
  return c;
}
vec3 finish(vec3 c,vec3 wp){ // the mirror pass has no fog pass, so it gets a cheap one
  if(uReflPass>.5){c=min(c,vec3(9.));float d=distance(wp,cameraPosition);c=mix(uFogCol,c,exp(-d*uFogD*.8));}
  #ifdef VIEWMODEL
  if(uCamo>.01){vec3 n=normalize(cross(dFdx(wp),dFdy(wp))),v=normalize(cameraPosition-wp);if(dot(n,v)<0.)n=-n;float f=1.-max(dot(n,v),0.);vec3 g=envr(refract(-v,n,.93),.12,wp)*.9+vec3(.25,.6,1.)*pow(f,2.5)*(.5+.3*sin(uTime*2.+wp.y*9.));c=mix(c,g,uCamo*.93);}
  #endif
  return ok(c);
}
uniform sampler2D uHeight;
// Parallax occlusion mapping: walk the view ray through a height field until it goes under the surface
vec2 pom(sampler2D t,vec4 ch,vec2 uv,vec3 v,float dep,float dist,out float h){
  float n=mix(uQ,5.,sat(dist/28.));vec2 d=-v.xy/max(v.z,.22)*dep/n;float st=1./n,z=1.,ph=0.,pz=1.;h=dot(textureLod(t,uv,0.),ch);
  for(int i=0;i<24;i++){if(h>=z||float(i)>=n)break;ph=h;pz=z;z-=st;uv+=d;h=dot(textureLod(t,uv,0.),ch);}
  float w=(h-z)/max((h-z)+(pz-ph),1e-4);return uv-d*clamp(w,0.,1.);}
float pomShade(sampler2D t,vec4 ch,vec2 uv,vec3 l,float dep,float h){if(l.z<.02)return 1.;float s=1.;vec2 d=l.xy/max(l.z,.2)*dep*.2;for(int i=1;i<6;i++){float k=float(i);s=min(s,1.-sat((dot(textureLod(t,uv+d*k,0.),ch)-h-k*.2*(1.-h))*5.));}return s;}
// Tangent-space normal from a baked map (rg = slope)
vec3 bump(vec3 N,vec3 T,vec3 B,vec2 s,float k){return normalize(N+(T*s.x+B*s.y)*k*fxNormal);}

uniform vec4 uCut62,uCuD62;void cut62(vec3 p){if(uCut62.w<.5)return;vec2 h=p.xz-uCut62.xz;float d=length(h),a=p.y-uCut62.y,R=uCuD62.z,k=1.-smoothstep(R*.8,R,d);if(k<=0.||a<.3)return;
  float up=step(uCuD62.w,a),wl=uCut62.w>1.5?1.:smoothstep(-.6,.5,dot(h,uCuD62.xy)+.2);float o=max(up,wl*step(.34,a))*k;if(o>.02&&o>fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*.96+.03)discard;}

uniform vec4 uCh64[16],uCg64[16],uCb64;uniform int uCn64;
vec2 chr64(vec3 p){vec2 o=vec2(0.);if(uCn64<1)return o;vec3 q=p-uCb64.xyz;if(dot(q,q)>uCb64.w)return o;for(int i=0;i<16;i++){if(i>=uCn64)break;vec3 d=(p-uCh64[i].xyz)/uCg64[i].yzw;float k=1.-smoothstep(.75,1.05,max(max(abs(d.x),abs(d.y)),abs(d.z)));if(k<=0.)continue;float a=abs(uCh64[i].w),h=uCg64[i].x;a*=mix(1.,1.7,1.-smoothstep(-1.,1.,d.y))*k;o.x=max(o.x,a);o.y=max(o.y,h*k);}return o;}
void burn64(vec3 p,vec3 l,inout vec3 alb,inout float ro,out vec3 em){em=vec3(0.);vec2 h=chr64(p);if(h.x<.005)return;vec4 n=texture2D(uNoise,l.xz*.31+l.y*.23),m=texture2D(uNoise,l.zy*1.7+l.x*.9);
  float a=smoothstep(n.r*.8-.12,n.r*.8+.16,h.x),cr=smoothstep(.06,.0,abs(m.g-.5));alb=mix(alb*mix(vec3(1.),vec3(.55,.4,.28),min(1.,h.x*3.)),vec3(.013,.011,.01)*(.6+m.r),a);alb=mix(alb,vec3(.2,.195,.19),smoothstep(.8,1.15,h.x+m.b*.5-.3)*.55);ro=mix(ro,.95,a);
  float ed=a*(1.-a)*4.;em=vec3(2.6,.55,.07)*h.y*(ed*.9+cr*a*1.3)*(.55+.45*sin(uTime*3.+n.g*40.));}
`;

// ---------- procedural bakes (run once at start) ----------
GLSL.quadVS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
GLSL.noiseLib = `
precision highp float;varying vec2 vUv;
vec2 h2(vec2 p,float s){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+s*17.3;return fract(sin(p)*43758.5453);}
float gn(vec2 p,float P,float s){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  #define G(o) dot(h2(mod(i+o,P),s)*2.-1.,f-o)
  return mix(mix(G(vec2(0,0)),G(vec2(1,0)),u.x),mix(G(vec2(0,1)),G(vec2(1,1)),u.x),u.y);}
float fbm(vec2 p,float P,float s,int o){float a=.5,r=0.;for(int i=0;i<8;i++){if(i>=o)break;r+=a*gn(p*P,P,s);P*=2.;a*=.5;}return r;}
vec2 wor(vec2 p,float P,float s){p*=P;vec2 i=floor(p),f=fract(p);float a=9.,b=9.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y);vec2 r=o+h2(mod(i+o,P),s)-f;float d=length(r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return vec2(a,b);}
`;
GLSL.noiseFS = GLSL.noiseLib + `void main(){
  vec2 w=wor(vUv+.03*vec2(fbm(vUv,4.,3.,3),fbm(vUv,4.,4.,3)),9.,5.);
  gl_FragColor=vec4(sat4(fbm(vUv,4.,1.,6)),sat4(fbm(vUv,5.,2.,6)),clamp((w.y-w.x)*1.25,0.,1.),sat4(fbm(vUv,24.,7.,3)));}`
  .replace('void main', 'float sat4(float x){return clamp(x*1.15+.5,0.,1.);}\nvoid main');
// rg = surface slope (normal map), b = roughness map, a = baked ambient occlusion
GLSL.detailFS = GLSL.noiseLib + `uniform float uKind;
float H(vec2 p){p=fract(p);
  float n=fbm(p,6.,1.,6),f=fbm(p,48.,2.,3);
  if(uKind<.5){vec2 q=abs(fract(p*2.)-.5);float s=smoothstep(.488,.478,max(q.x,q.y));
    float pit=smoothstep(.16,.05,wor(p,22.,3.).x)*step(.62,h2(floor(p*22.),4.).x);return s*.5+n*.22+f*.1-pit*.07;}
  if(uKind<1.5){vec2 q=p*vec2(8.,16.);q.x+=.5*mod(floor(q.y),2.);vec2 g=fract(q);
    vec2 e=smoothstep(vec2(0.),vec2(.07,.13),g)*smoothstep(vec2(0.),vec2(.07,.13),1.-g);
    return e.x*e.y*(.55+.18*h2(mod(floor(q),vec2(8.,16.)),1.).x)+n*.12+f*.12;}
  if(uKind<2.5){vec2 w=wor(p,56.,4.);return .5-w.x*.45+n*.25+f*.2;}
  vec2 q=p*4.;vec2 g=abs(fract(q)-.5);float s=smoothstep(.495,.47,max(g.x,g.y));
  return s*(.5+.1*h2(mod(floor(q),4.),2.).x)+n*.12+f*.12;}
void main(){float e=1./512.;float h=H(vUv);
  vec2 s=vec2(H(vUv-vec2(e,0))-H(vUv+vec2(e,0)),H(vUv-vec2(0,e))-H(vUv+vec2(0,e)));
  float o=0.;for(int i=0;i<12;i++){float a=float(i)*2.4,r=(float(i)+1.)*.0014;o+=max(H(vUv+r*vec2(cos(a),sin(a)))-h,0.);}
  float r=uKind<.5?.78:uKind<1.5?.88:uKind<2.5?.9:.72;
  r+=fbm(vUv,8.,9.,5)*.55-h*.12+.04;
  gl_FragColor=vec4(clamp(s*2.2+.5,0.,1.),clamp(r,.05,1.),clamp(1.-o*.42,0.,1.));}`;

GLSL.heightFS = GLSL.detailFS.replace('uniform float uKind;','').replace('float H(vec2 p){','float H(vec2 p,float uKind){').replace(/void main\(\)\{[\s\S]*$/, 'void main(){gl_FragColor=vec4(clamp(H(vUv,1.)*1.25,0.,1.),clamp(H(vUv,3.)*1.45,0.,1.),0.,1.);}');
// Leaf sprigs: r = thickness (veins are thick), g = tone, a = cut-out mask. Left half broadleaf, right half needles.
GLSL.leafFS = GLSL.noiseLib + `void main(){vec2 u=vec2(vUv.x*2.,vUv.y);float al=0.,th=.3,tn=.5;float tw;
  if(u.x<1.){vec2 p=u;tw=smoothstep(.012,.006,abs(p.x-.5+.02*sin(p.y*7.)))*step(p.y,.84);al=tw;th=mix(th,1.,tw);
    for(int i=0;i<12;i++){float k=float(i),sd=mod(k,2.)*2.-1.;vec2 b=vec2(.5,.06+k*.066);float a=i==11?1.57:1.57-sd*(1.05-k*.035);vec2 d=vec2(cos(a),sin(a)),q=p-b;
      float x=dot(q,d)/(.40-.011*k),y=dot(q,vec2(-d.y,d.x))/(.40-.011*k);if(x>0.&&x<1.){float w=.24*sin(3.14*pow(x,.72))*(1.+.05*sin(x*60.));float m=smoothstep(w,w-.035,abs(y));
        if(m>.3){al=max(al,m);float v=smoothstep(.03,.0,abs(y))+.55*smoothstep(.16,.03,abs(fract(x*6.-abs(y)*3.5)-.5)*1.-.0)*.6;th=clamp(.22+v,0.,1.);tn=.35+.5*h2(vec2(k,3.),1.).x+.18*(1.-x);}}}}
  else{vec2 p=u-vec2(1.,0.);tw=smoothstep(.016,.008,abs(p.x-.5))*step(p.y,.93);al=tw;th=mix(.4,1.,tw);
    for(int i=0;i<44;i++){float k=float(i),sd=mod(k,2.)*2.-1.;vec2 b=vec2(.5,.03+k*.0205),d=normalize(vec2(sd,.75+.2*h2(vec2(k,1.),2.).x)),q=p-b;float x=dot(q,d),L=.38-.004*k*.9;float y=dot(q,vec2(-d.y,d.x));
      float m=step(0.,x)*step(x,L)*smoothstep(.0125,.007,abs(y)+.006*x/L);if(m>.3){al=max(al,m);tn=.4+.4*h2(vec2(k,5.),3.).x;th=.45;}}}
  gl_FragColor=vec4(th,tn,0.,al);}`;
// Chain-link fence: height in rgb, holes in alpha
GLSL.chainFS = GLSL.noiseLib + `void main(){vec2 p=vUv*8.;float a=p.x+p.y,b=p.x-p.y;float wa=abs(fract(a*.5+.03*sin(b*3.1416))-.5)*2.,wb=abs(fract(b*.5+.03*sin(a*3.1416))-.5)*2.;
  float d=min(wa,wb);gl_FragColor=vec4(vec3(1.-d*7.),smoothstep(.17,.08,d));}`;
// River flow map: velocity = curl of a stream function, so water swirls without ever piling up
GLSL.flowFS = GLSL.noiseLib + `float psi(vec2 u){float ed=smoothstep(0.,.18,u.y)*smoothstep(1.,.82,u.y);vec2 w=vec2(u.x*704.,u.y*48.);
  float c=abs(mod(w.x,64.)-0.);c=min(c,64.-c);float eddy=1.+1.8*exp(-pow((c-13.)/9.,2.));return u.y*48.*.75+fbm(vec2(u.x*2.,u.y*.14),22.,3.,3)*30.*ed*eddy;}
void main(){vec2 e=vec2(1./704.,1./48.)*.5;vec2 v=vec2(psi(vUv+vec2(0.,e.y))-psi(vUv-vec2(0.,e.y)),-(psi(vUv+vec2(e.x,0.))-psi(vUv-vec2(e.x,0.))));
  gl_FragColor=vec4(clamp(v*.2+.5,0.,1.),0.,1.);}`;
// ---------- interactive ripples: a real wave equation on a grid ----------
GLSL.ripFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform float uPx,uKeep;uniform vec4 uDrop[8];
void main(){vec2 c=texture2D(uSrc,vUv).rg;float l=texture2D(uSrc,vUv-vec2(uPx,0.)).r,r=texture2D(uSrc,vUv+vec2(uPx,0.)).r,d=texture2D(uSrc,vUv-vec2(0.,uPx)).r,u=texture2D(uSrc,vUv+vec2(0.,uPx)).r;
  float n=(c.r*2.-c.g+(l+r+u+d-4.*c.r)*.26)*.9935;float v=n*uKeep,p=c.r*uKeep;
  for(int i=0;i<8;i++){float k=uDrop[i].w;if(k!=0.){float q=length(vUv-uDrop[i].xy)/uDrop[i].z;v+=k*(1.-q*q)*exp(-q*q*1.6);}}
  gl_FragColor=vec4(clamp(v,-1.2,1.2),clamp(p,-1.2,1.2),0.,1.);}`;

// ---------- sky ----------
GLSL.skyVS = `varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position*1500.,1.);}`;
GLSL.skyFS = GLSL.common + `varying vec3 vD;
void main(){vec3 d=normalize(vD),c=skyBase(d);
  float sd=dot(d,uSunDir),md=dot(d,uMoonDir),clear=1.-uCloud*.85;
  c+=vec3(1.,.82,.55)*smoothstep(.99955,.9998,sd)*30.*clear*step(-.02,d.y);
  float moon=smoothstep(.9994,.99955,md);
  c+=moon*vec3(.9,.95,1.)*(1.2+ns(d.xy*9.).r)*uNight*clear*1.6+pow(max(md,0.),300.)*vec3(.3,.4,.6)*uNight*.5*clear;
  if(uNight>.01&&d.y>0.){vec3 q=d*170.;vec3 i=floor(q);float h=hash(i.xy+i.z*37.);
    float s=smoothstep(.5,.0,length(fract(q)-.5))*step(.985,h);
    c+=s*uNight*clear*vec3(.8,.9,1.)*(.6+.6*sin(uTime*2.+h*900.))*1.4*(1.-moon);}
  if(d.y>.0){
    vec2 p=d.xz/(d.y+.13)*.055+uTime*vec2(.0011,.0006);
    #define CL(q) (ns(q).r*.62+ns((q)*2.7+.3).g*.27+ns((q)*8.+.7).a*.11)
    float n=CL(p),cov=mix(.66,.24,uCloud);
    float a=smoothstep(cov,cov+.24,n);
    float l=sat((n-CL(p+uKeyDir.xz*.012))*5.+.5);
    vec3 dark=mix(uSkyHor*.55,uFogCol*.42,uCloud),lit=uSkyHor*.75+uKeyCol*.22*(1.-uCloud*.7);
    vec3 cc=mix(dark,lit,l)+uGlow*pow(max(sd,0.),10.)*.6+uFlash*vec3(.8,.9,1.4)*n*2.;
    c=mix(c,cc,a*smoothstep(0.,.14,d.y)*.95);}
  gl_FragColor=vec4(finish(c,cameraPosition),1.);}`;
GLSL.domeVS = `varying vec3 vD,vP;varying vec2 vG;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vD=vP-cameraPosition;vG=uv;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position.z=gl_Position.w*.9999995;}`;
GLSL.domeFS = GLSL.common + `varying vec3 vD,vP;varying vec2 vG;uniform vec4 uDh[4];uniform vec2 uDR;
void main(){vec3 d=normalize(vD),c=skyBase(d);
  float sd=dot(d,uSunDir),md=dot(d,uMoonDir),clear=1.-uCloud*.85;
  c+=vec3(1.,.82,.55)*smoothstep(.99955,.9998,sd)*30.*clear*step(-.02,d.y);
  float moon=smoothstep(.9994,.99955,md);
  c+=moon*vec3(.9,.95,1.)*(1.2+ns(d.xy*9.).r)*uNight*clear*1.6+pow(max(md,0.),300.)*vec3(.3,.4,.6)*uNight*.5*clear;
  if(uNight>.01&&d.y>0.){vec3 q=d*170.;vec3 i=floor(q);float h=hash(i.xy+i.z*37.);
    float s=smoothstep(.5,.0,length(fract(q)-.5))*step(.985,h);
    c+=s*uNight*clear*vec3(.8,.9,1.)*(.6+.6*sin(uTime*2.+h*900.))*1.4*(1.-moon);}
  if(d.y>.0){
    vec2 p=d.xz/(d.y+.13)*.055+uTime*vec2(.0011,.0006);
    #define CL(q) (ns(q).r*.62+ns((q)*2.7+.3).g*.27+ns((q)*8.+.7).a*.11)
    float n=CL(p),cov=mix(.66,.24,uCloud);
    float a=smoothstep(cov,cov+.24,n);
    float l=sat((n-CL(p+uKeyDir.xz*.012))*5.+.5);
    vec3 dark=mix(uSkyHor*.55,uFogCol*.42,uCloud),lit=uSkyHor*.75+uKeyCol*.22*(1.-uCloud*.7);
    vec3 cc=mix(dark,lit,l)+uGlow*pow(max(sd,0.),10.)*.6+uFlash*vec3(.8,.9,1.4)*n*2.;
    c=mix(c,cc,a*smoothstep(0.,.14,d.y)*.95);}
  if(d.y<0.){vec2 p=d.xz/(.1-d.y)*.075+uTime*.0007;float n=ns(p).r*.62+ns(p*2.7+.3).g*.38;c=mix(c,mix(uSkyHor*.55,uSkyHor*.95+uKeyCol*.12,smoothstep(.3,.75,n)),smoothstep(0.,-.05,d.y)*.92);} // a sea of cloud below
  vec3 q=vP/vec3(uDR.x,uDR.y,uDR.x),q2=q*q,N=-normalize(vec3(q2.x*q2.x*q.x*6./uDR.x,q2.y*max(q.y,0.)*4./uDR.y,q2.z*q2.z*q.z*6./uDR.x)+vec3(0.,1e-6,0.));
  float fr=pow(1.-abs(dot(d,N)),4.),ds=length(vD);vec3 rd=reflect(d,N),rf=fxDyn>.5?textureCube(uCube,rd).rgb:uSkyHor*.5;
  vec2 pn=vec2(vG.x*48.,pow(vG.y/.93,1./1.12)*9.);float h=hash(floor(pn));vec2 ed=abs(fract(pn)-.5)*2.;
  c=c*mix(vec3(.9,.965,.98),vec3(.95,.99,1.),h)*(1.-fr*.45)+rf*(.035+.045*h+fr*.38);
  c+=uKeyCol*(pow(max(dot(rd,uKeyDir),0.),900.)*3.+pow(max(dot(rd,uKeyDir),0.),40.)*.05);
  c+=vec3(.3,.75,.95)*pow(max(ed.x,ed.y),14.)*(.02+.05*uNight);
  {vec2 fw=max(fwidth(vec2(vG.x*48.,0.)),1e-5);float py=max(fwidth(pn.y),1e-5),px=max(min(fw.x,.5),1e-5),mp=max(length(fwidth(vP))*.7,1e-3); // far beams: drawn as smooth lines, never thinner than the screen can hold
    vec2 id=floor(pn+.5),a=abs(pn-id)/vec2(px,py),w=vec2(mod(id.x,4.)<.5?2.:.95,mod(id.y,3.)<.5?1.6:.85)/mp;
    vec2 k2=clamp(w*.5+.5-a,0.,1.)*sqrt(min(w,1.));k2.y*=step(.5,id.y);vec2 ce=floor(pn),cf=pn-ce;float up=mod(ce.x+ce.y,2.),dg=abs(up>.5?cf.x-cf.y:cf.x+cf.y-1.)/max(px+py,1e-5),wd=.55/mp;
    float k=max(max(k2.x,k2.y),clamp(wd*.5+.5-dg,0.,1.)*sqrt(min(wd,1.)))*step(pn.y,9.02)*smoothstep(125.,165.,ds)*step(0.,vP.y);
    vec3 st=(uSkyHor*.16+uSkyTop*.1)*vec3(.62,.68,.72)+uKeyCol*.035*max(dot(N,uKeyDir),.1)+vec3(.1,.3,.4)*.12*uNight;c=mix(c,st,k*.85);}
  for(int i=0;i<4;i++){float t=uDh[i].w;if(t<0.)continue;float r=distance(vP,uDh[i].xyz),R=t*46.;vec2 hx=vec2(vP.x+vP.z,vP.y)*.55;hx.x+=mod(floor(hx.y),2.)*.5;vec2 hf=abs(fract(hx)-.5);
    c+=vec3(.35,.85,1.)*(smoothstep(5.,0.,abs(r-R))*(.35+.65*step(.4,max(hf.x,hf.y)))+smoothstep(5.,0.,r)*(1.-t)*.6)*(1.-t)*(1.-t)*.9;}
  gl_FragColor=vec4(finish(c,cameraPosition),1.);}`;

// ---------- skyscrapers ----------
GLSL.room = `
// Interior mapping: ray-trace a furnished room behind each pane, with no extra geometry.
// The box gives walls, floor and ceiling; three flat layers at different depths hold shelves, people, desks and lamps.
vec3 room(vec2 f,vec2 id,float seed,vec3 rd,vec2 cs,float on){
  float h=hash(id+seed*71.),h2=hash(id*1.7+seed*13.),h3=hash(id*3.7+seed*5.);
  if(fxInt<.5)return mix(vec3(.05,.06,.07)*(uSkyHor+.1),mix(vec3(.9,.62,.34),vec3(.66,.78,.9),step(.62,h2))*.6,on);
  vec3 ro=vec3(f*cs,0.),bx=vec3(cs,4.+2.5*h3);rd.z=max(rd.z,.03);
  rd+=vec3(equal(rd,vec3(0.)))*1e-4;
  vec3 t3=(step(vec3(0.),rd)*bx-ro)/rd;float t=min(min(t3.x,t3.y),t3.z);vec3 p=ro+rd*t;
  vec3 wall=mix(vec3(.62,.55,.46),vec3(.36,.45,.52),h2);wall=mix(wall,vec3(.6,.3,.24),step(.86,h));
  vec3 lc=mix(vec3(1.,.7,.38),vec3(.75,.88,1.),step(.62,h2));vec3 c=wall;float em=0.;vec3 ex=vec3(0.);
  if(t==t3.y){
    if(rd.y>0.){c=vec3(.7);em=step(abs(p.x-cs.x*.5),.45)*step(abs(p.z-2.2),1.1);}
    else{vec2 pl=floor(p.xz*vec2(4.,.9));c=vec3(.26,.17,.11)*(.7+.5*hash(pl+h));vec2 rg=abs(p.xz-vec2(cs.x*.5,2.4));if(h3>.4&&rg.x<1.&&rg.y<1.3)c=mix(vec3(.42,.12,.1),vec3(.13,.2,.34),h)*(.8+.4*step(.85,max(rg.x,rg.y/1.3)));}}
  else if(t==t3.z){vec2 q=abs(p.xy-cs*vec2(.3+.4*h,.55));
    if(h3<.22){float tv=step(q.x,.62)*step(q.y,.38);float fk=.55+.45*sin(floor(uTime*3.+h*50.)*12.9);c=mix(c,vec3(.02),tv);ex=tv*vec3(.35,.6,1.)*fk*1.5*max(on,.6*uNight);}
    else{float fr=step(q.x,.6)*step(q.y,.44);vec3 art=.5+.5*cos(6.28*(h*3.+p.x*.4+vec3(0.,.33,.67)));c=mix(c,vec3(.1,.07,.05),fr);c=mix(c,art*.5,step(q.x,.53)*step(q.y,.37));}}
  else if(h>.55){vec2 q=vec2(p.z,p.y);float dr=step(abs(q.x-2.6),.45)*step(q.y,2.1);c=mix(c,c*.45,dr);}
  // back layer: bookshelves or a tall plant
  float tz=3.5/rd.z;vec3 q=ro+rd*tz;
  if(tz<t){if(h3>.45&&h3<.8&&q.y<2.35&&abs(q.x-cs.x*.72)<.75){vec2 g=vec2(q.x*9.,q.y*2.4),i=floor(g),u=fract(g);float bk=hash(i+h*9.);c=u.y<.12?vec3(.2,.12,.07):u.y<.45+.5*bk?mix(vec3(.5,.14,.1),vec3(.12,.24,.36),bk)*(.5+.8*hash(i+3.)):vec3(.05,.035,.03);p=q;em=0.;ex*=0.;}
    else if(h3>=.8){vec2 u=q.xy-vec2(cs.x*.2,0.);float lf=.42+.18*sin(u.y*9.)*sin(u.x*17.);if(u.y<.45&&abs(u.x)<.18){c=vec3(.35,.16,.09);p=q;em=0.;ex*=0.;}else if(u.y<1.9&&abs(u.x)<lf*smoothstep(1.95,.9,u.y)&&u.y>.45){c=vec3(.05,.13,.04)*(.7+.6*sin(u.x*30.+u.y*20.));p=q;em=0.;ex*=0.;}}}
  // middle layer: desks, chairs and people who shift their weight
  tz=2.1/rd.z;q=ro+rd*tz;
  if(tz<t){float px=q.x-cs.x*(.25+.5*h2)-.09*sin(uTime*.7+h*40.)*step(.45,h),desk=step(q.y,.78)*step(.7,q.y)+step(q.y,.7)*step(abs(abs(q.x-cs.x*.5)-cs.x*.36),.035);
    float mon=step(abs(q.x-cs.x*(.65-.3*h)),.3)*step(abs(q.y-1.06),.2)*step(.35,h2);
    float man=h>.45?max(step(length((vec2(px,q.y-1.62))*vec2(1.15,1.)),.135),step(abs(px),.23-.05*smoothstep(1.1,1.48,q.y))*step(q.y,1.47)*step(.0,q.y)):0.;
    if(man>.5){c=mix(vec3(.1,.11,.16),mix(vec3(.45,.13,.1),vec3(.2,.34,.4),h3),step(q.y,1.46)*step(.85,q.y));c=mix(c,vec3(.3,.18,.12),step(1.47,q.y));p=q;em=0.;ex*=0.;}
    if(desk+mon>.5){c=mix(vec3(.24,.15,.09),vec3(.02),mon);p=q;em=0.;ex=mon*vec3(.3,.55,.8)*max(on*.8,.35*uNight)*(.6+.4*step(.5,fract(q.y*13.)));}}
  // front layer: a hanging lamp
  tz=1.1/rd.z;q=ro+rd*tz;
  if(tz<t&&h2>.55){vec2 u=q.xy-vec2(cs.x*.5,cs.y-1.05);if(u.y>0.&&abs(u.x)<.015){c=vec3(.02);p=q;ex*=0.;em=0.;}else if(u.y<=.0&&u.y>-.26&&abs(u.x)<.1-u.y*.9){c=vec3(.2,.17,.12);p=q;em=0.;ex=lc*on*(1.1-u.y*3.);}}
  float dl=exp(-p.z*.55);
  vec3 r=c*(uSkyHor*.5+uSkyTop*.3)*dl*.55*(1.-uNight*.8);
  r+=on*(c*lc*(.5+.5*exp(-abs(p.z-2.2)*.4))*1.05+em*lc*3.2)+ex;
  float bl=step(.8,h2)*step(.45+.5*h,f.y);r=mix(r,vec3(.55,.52,.46)*(.55+.45*step(.35,fract(f.y*22.)))*(on*.7+.2*(1.-uNight)),bl*.85);
  return r;}
uniform float uBld,uSgn;float litOn(vec2 id,float seed){float h=hash(id*2.3+seed*31.);return uBld*step(1.-mix(.06,.5,uNight)*(.55+.9*hash(vec2(seed,id.y*.31))),h);}
`;
GLSL.bldVS = `attribute vec3 aTr;flat out vec3 vTr;attribute vec3 aPos;attribute vec3 aSize;attribute vec4 aInfo;attribute vec2 aDst;
uniform vec4 uFal[6],uFalC[6];vec3 fall9(vec3 w,float f){if(f<.5)return w;int i=int(f+.5)-1;vec4 a=uFal[i];vec3 c=vec3(uFalC[i].x,a.w,uFalC[i].y),q=w-c;float s=sin(a.y),k=cos(a.y);q.yz=vec2(q.y*k-q.z*s,q.y*s+q.z*k);s=sin(a.z);k=cos(a.z);q.xy=vec2(q.x*k-q.y*s,q.x*s+q.y*k);return c+q+vec3(0.,a.x,0.);}
varying vec3 vW;varying vec3 vL;flat out vec3 vN;flat out vec3 vS;flat out vec4 vI;flat out float vB;flat out vec2 vD9;
void main(){vTr=aTr;vN=normal;vS=aSize;vI=aInfo;vB=aPos.y;vD9=aDst;vL=position*aSize;vW=fall9(aPos+vL,aDst.y);gl_Position=(normal.y<-.5&&aPos.y<.5&&aDst.y<.5)?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`;
// ---------- what you see through a window is the floor that is really there: its walls, its lights, its furniture in its place ----------
GLSL.floor24 = `uniform highp sampler2D uRT;flat in vec3 vTr;
vec4 rt(int k,int c){return texelFetch(uRT,ivec2(k,c),0);}
vec3 rb5(float i){int k=int(mod(i+.01,5.));return k==0?vec3(.5,.08,.06):k==1?vec3(.08,.22,.4):k==2?vec3(.52,.36,.08):k==3?vec3(.1,.32,.16):vec3(.4,.12,.38);}
bool bx24(vec3 o,vec3 d,vec3 lo,vec3 hi,out float t,out vec3 n){vec3 a=(lo-o)/d,b=(hi-o)/d,m=min(a,b),M=max(a,b);t=max(max(m.x,m.y),m.z);n=step(vec3(t-1e-4),m)*-sign(d);return t>0.&&t<min(min(M.x,M.y),M.z);}
vec3 floorAt(vec3 p,vec3 d,vec3 S,float fl,float ch,vec2 mg,float seed,float on){
  bool lx=S.x>=S.z;if(!lx){p=p.zyx;d=d.zyx;S=S.zyx;}d+=vec3(equal(d,vec3(0.)))*1e-4;
  int nk=max(1,int(vTr.y+.5)),kk=int(mod(fl+vTr.z,float(nk))+.5);if(kk>=nk)kk=0;int k=(int(vTr.x+.5)>>(4*kk))&15;
  float Y=fl*ch+.1,H=ch-.26;vec3 lo=vec3(-S.x*.5+.2,Y,-S.z*.5+.2),hi=vec3(S.x*.5-.2,Y+H,S.z*.5-.2);p=clamp(p,lo+.01,hi-.01);
  vec3 wal=rt(k,0).rgb,flo=rt(k,1).rgb,alt=rt(k,2).rgb,lam=rt(k,3).rgb,amb=rt(k,4).rgb;vec4 G=rt(k,5),I=rt(k,6),C=rt(k,7);float LL=S.x-1.6,SS=S.z-1.6;
  vec3 t3=(mix(lo,hi,step(0.,d))-p)/d;float t=min(min(t3.x,t3.y),t3.z);vec3 q=p+d*t,c,ex=vec3(0.);float sky=0.;vec3 sk=uSkyHor*.8+uSkyTop*.3;
  if(t==t3.y){if(d.y>0.){c=vec3(.55,.54,.52);vec2 n=max(vec2(1.),floor(vec2(LL,SS)/5.+.5)),u=fract((q.xz/vec2(LL,SS)+.5)*n)-.5;u*=vec2(LL,SS)/n;if(abs(u.x)<.75&&abs(u.y)<.2&&abs(q.x)<LL*.5&&abs(q.z)<SS*.5)ex=lam*2.6*on;}
    else{c=flo*(.85+.3*hash(floor(q.xz*vec2(1.2,4.))));if(abs(q.z)<SS*C.a&&abs(q.x)<LL*.45)c=alt;}}
  else{float w=t==t3.x?S.z:S.x,u=(t==t3.x?q.z:q.x)+w*.5,cw=w/max(1.,floor(w/3.2+.5));vec2 f=vec2(fract(u/cw),(q.y-Y+.1)/ch),e=min(f-mg,1.-mg-f);c=wal;if(min(e.x,e.y)>0.){c=vec3(0.);sky=1.;ex=sk*(.75+.5*f.y);}}
  float tb;vec3 nb,N=t==t3.y?vec3(0.,-sign(d.y),0.):t==t3.x?vec3(-sign(d.x),0.,0.):vec3(0.,0.,-sign(d.z));
  if(min(S.x,S.z)>17.&&I.w>.5&&bx24(p,d,vec3(-2.2,Y,-1.8),vec3(2.2,Y+H,1.8),tb,nb)&&tb<t){t=tb;q=p+d*t;N=nb;c=vec3(.3,.3,.31);ex=vec3(0.);sky=0.;if(abs(nb.z)>.5&&abs(abs(q.x)-.95)<.8&&q.y<Y+2.3)c=vec3(.62,.6,.55);}
  float sl=G.x,ss=G.y;vec2 n=max(vec2(1.),floor(vec2(LL-G.z,SS-G.w)/vec2(sl,ss)));if(ss<0.){ss=max(SS+ss,1.);n.y=2.;}if(sl<0.){sl=99.;n.x=1.;}
  vec2 st=vec2(sl,ss),off=(n-1.)*.5;vec2 pc=p.xz/st+off+.5,cl=floor(pc),sg=sign(d.xz),td=(cl+max(sg,0.)-pc)*st/d.xz,dl=abs(st/d.xz);vec3 he=vec3(I.x,I.y,I.z);if(I.x<0.)he.x=LL*-I.x;if(I.z<0.)he.z=SS*-I.z;
  for(int i=0;i<9;i++){if(cl.x>=0.&&cl.y>=0.&&cl.x<n.x&&cl.y<n.y){float h=hash(cl*1.7+seed*9.+fl);vec2 o=(cl-off)*st;if(!(min(S.x,S.z)>17.&&I.w>.5&&abs(o.x)<2.6+he.x&&abs(o.y)<2.2+he.z)&&h>.1){float hh=min(he.y*(C.g>9.?1.:1.),H-.15);
      if(bx24(p,d,vec3(o.x-he.x,Y,o.y-he.z),vec3(o.x+he.x,Y+hh,o.y+he.z),tb,nb)&&tb<t){t=tb;q=p+d*t;N=nb;sky=0.;ex=vec3(0.);vec3 r=q-vec3(o.x,Y,o.y);int m=int(rt(k,8).x+.5);c=rt(k,8).yzw;vec3 rb=.12+.4*(.5+.5*cos(6.28*(h+vec3(0.,.33,.67))));
        if(m==1){if(r.y<.68&&abs(nb.y)<.5&&abs(abs(r.x)-he.x)>.12)c*=.18;}else if(m==2){vec2 g=vec2((abs(nb.z)>.5?r.x:r.z)*8.,r.y*2.),j=floor(g),u=fract(g);c=u.y<.1?c:u.y<.5+.45*hash(j+cl)?rb5(j.y+cl.x+cl.y)*(.75+.5*hash(j*1.3+cl)):vec3(.03);}
        else if(m==3){c=rb;if(nb.z>.5&&abs(r.y-1.35)<.25&&abs(r.x)<he.x*.8){c=vec3(0.);ex=(.5+.5*cos(6.28*(h*3.+vec3(0.,.33,.67))))*1.4;}}else if(m==4){c=vec3(.03);float l=step(.8,hash(floor(vec2(r.x*7.,r.y*9.))+cl));if(abs(nb.z)>.5)ex=l*mix(vec3(.1,1.,.4),vec3(.15,.6,1.),h);}
        else if(m==5){c=r.y<.45?vec3(.42,.19,.1):vec3(.05,.16,.04)*(.6+.8*hash(floor(q.xy*9.)+floor(q.z*9.)));}else if(m==6)c=mix(rb,c,.45);else if(m==7&&r.y>.45)c=vec3(.75,.72,.66);
        break;}
      if(m1(k)&&bx24(p,d,vec3(o.x-.31,Y+.85,o.y-.16),vec3(o.x+.31,Y+1.23,o.y-.12),tb,nb)&&tb<t){t=tb;q=p+d*t;N=nb;sky=0.;c=vec3(.03);ex=nb.z>.5?vec3(.25,.5,.7)*.9:vec3(0.);}}}
    if(min(td.x,td.y)>t)break;if(td.x<td.y){td.x+=dl.x;cl.x+=sg.x;}else{td.y+=dl.y;cl.y+=sg.y;}}
  float dp=length(q-p),day=(1.-uNight*.92);vec3 ed=vec3(hi.x-abs(q.x),0.,hi.z-abs(q.z));float win=exp(-min(ed.x,ed.z)*.28);
  float sh=N.y>.5?1.:N.y<-.5?.6:.72+.14*abs(N.x);vec3 r=c*(sk*day*(.12+.75*win)*sh+on*(amb*.62+lam*(.5+.4*(q.y-Y)/H))*sh)+ex*(sky>.5?day+.05:max(on,.35));return r;}`.replace('vec3 floorAt(', 'bool m1(int k){return k==0;}\nvec3 floorAt(');
GLSL.bldFS = GLSL.common + GLSL.room + GLSL.floor24 + `
varying vec3 vW;varying vec3 vL;flat in vec3 vN;flat in vec3 vS;flat in vec4 vI;flat in float vB;
uniform sampler2D uConc,uBrick;
uniform sampler2D uDmg;flat in vec2 vD9;void gone9(vec3 l,vec3 S,vec3 n){if(vD9.x<.5)return;ivec3 m=max(ivec3(1),ivec3(floor(S/vec3(3.2,4.,3.2)+.5)));ivec3 c=clamp(ivec3(floor((l+vec3(S.x*.5,0.,S.z*.5))/S*vec3(m)-n*.5)),ivec3(0),m-1);if(texelFetch(uDmg,ivec2(c.x+m.x*c.z,(int(vD9.x+.5)-1)*48+c.y),0).r<.5)discard;}
// metres to the nearest torn-out piece in this face of the wall
float torn64(vec3 l,vec3 S,vec3 n){if(vD9.x<.5)return 9.;ivec3 m=max(ivec3(1),ivec3(floor(S/vec3(3.2,4.,3.2)+.5)));vec3 cs=S/vec3(m),g=(l+vec3(S.x*.5,0.,S.z*.5))/cs-n*.5;ivec3 c=clamp(ivec3(floor(g)),ivec3(0),m-1);vec3 f=(g-vec3(c))*cs;bool X=abs(n.x)>.5;float u=X?f.z:f.x,w=X?cs.z:cs.x,o=9.;
  for(int a=-1;a<2;a++)for(int d=-1;d<2;d++){if(a==0&&d==0)continue;ivec3 q=c+(X?ivec3(0,d,a):ivec3(a,d,0));if(q.x<0||q.y<0||q.z<0||q.x>=m.x||q.y>=m.y||q.z>=m.z)continue;if(texelFetch(uDmg,ivec2(q.x+m.x*q.z,(int(vD9.x+.5)-1)*48+q.y),0).r>.5)continue;vec2 e=vec2(a<0?u:a>0?w-u:0.,d<0?f.y:d>0?cs.y-f.y:0.);o=min(o,length(e));}return o;}
void main(){if(dr73(vW))discard;cut62(vW);gone9(vL,vS,vN);
  vec3 N=vN,V=normalize(cameraPosition-vW);float seed=vI.y,st=vI.x;bool deco=st>3.5;if(deco)st=1.;
  vec3 T=abs(N.x)>.5?vec3(0,0,1):vec3(1,0,0),B=abs(N.y)>.5?vec3(0,0,1):vec3(0,1,0);
  vec2 tu=vec2(dot(vW,T),dot(vW,B));
  vec4 dc=texture2D(uConc,tu*.16),db=texture2D(uBrick,tu*.42);
  vec4 d=st>1.5&&st<2.5&&abs(N.y)<.5?db:dc;float psh=1.,vd=distance(cameraPosition,vW);
  if(st>1.5&&st<2.5&&abs(N.y)<.5&&fxPOM>.5&&vd<30.&&uReflPass<.5){vec3 tv=vec3(dot(V,T),dot(V,B),dot(V,N));float h;float dp=.034*smoothstep(30.,20.,vd);
    vec2 gx=dFdx(tu*.42),gy=dFdy(tu*.42),pu=pom(uHeight,vec4(1.,0.,0.,0.),tu*.42,tv,dp,vd,h);d=textureGrad(uBrick,pu,gx,gy);d.a*=.35+.75*h;
    psh=pomShade(uHeight,vec4(1.,0.,0.,0.),pu,vec3(dot(uKeyDir,T),dot(uKeyDir,B),dot(uKeyDir,N)),dp,h);}
  float grime=ns(tu*vec2(.021,.007)+seed).r;
  vec3 alb=st<.5?vec3(.3,.34,.38):st<1.5?mix(vec3(.4,.36,.31),vec3(.3,.31,.32),seed):st<2.5?mix(vec3(.36,.15,.1),vec3(.42,.27,.17),seed):vec3(.17,.175,.19);
  if(vI.z>.5&&!deco){int q=int(vI.z+.5);vec3 pc=q==1?vec3(.55,.22,.12):q==2?vec3(.07,.33,.33):q==3?vec3(.62,.41,.09):q==4?vec3(.64,.58,.46):q==5?vec3(.1,.27,.13):q==6?vec3(.42,.05,.045):q==7?vec3(.07,.13,.4):q==8?vec3(.66,.36,.37):q==9?vec3(.045,.045,.055):q==10?vec3(.72,.71,.68):q==11?vec3(.6,.27,.06):vec3(.33,.25,.5);alb=mix(alb,pc*(st>1.5&&st<2.5?.55+1.5*dot(d.rgb,vec3(0.,0.,1.))*.6:1.),st>1.5&&st<2.5?.72:.86);}
  if(deco)alb=mix(vec3(.5,.43,.33),vec3(.42,.40,.37),seed);
  float mv=fract(seed*17.31+vS.x*.073+vS.z*.041),mt64=0.;float jt=0.;if(!deco&&abs(N.y)<.5&&st>.5&&st<1.5){vec2 fa=fwidth(tu);float ff=1.-smoothstep(.15,.6,max(fa.x,fa.y));
    if(mv<.26){vec2 q=tu/vec2(1.15,.5);q.x+=step(.5,fract(q.y*.5))*.5;vec2 g=fract(q);jt=max(smoothstep(.03,.0,min(g.x,1.-g.x)*1.15),smoothstep(.03,.0,min(g.y,1.-g.y)*.5))*ff;alb=mix(vec3(.47,.39,.28),vec3(.38,.33,.26),hash(floor(q)));alb*=1.-.5*jt;}
    else if(mv<.4&&vS.y<34.){float q=tu.y/.17,g=fract(q);jt=smoothstep(.1,.0,g)*ff;alb=mix(vec3(.26,.14,.07),vec3(.36,.22,.12),hash(vec2(floor(q),floor(tu.x/3.+floor(q)*.37))))*(1.-.6*jt)*(.75+.5*ns(vec2(tu.x*.05,tu.y*1.3)).r);}
    else if(mv<.52&&vS.y<34.){float q=abs(fract(tu.x/.24)-.5)*2.;mt64=.75;alb=mix(vec3(.4,.42,.43),vec3(.3,.13,.06),smoothstep(.55,.7,ns(tu*vec2(.12,.03)).r));alb*=mix(1.,.55+.55*q,ff);}
    else if(mv<.64){alb=vec3(.62,.6,.55);alb*=1.-.35*smoothstep(.02,.0,abs(ns(tu*.045).r-.5))*ff;}
    else if(mv<.74){vec2 q=tu/vec2(1.6,1.6),g=fract(q);jt=smoothstep(.012,.0,min(min(g.x,1.-g.x),min(g.y,1.-g.y)))*ff;float ve=smoothstep(.05,.0,abs(ns(tu*.07+floor(q)*.37).r-.5));alb=mix(vec3(.62,.61,.58),vec3(.3,.31,.32),ve*.7)*(1.-.6*jt);}}
  alb*=.62+.7*grime;
  float ao=d.a,rough=d.b;if(mt64>0.)rough=.45;if(mv>=.64&&mv<.74&&st>.5&&st<1.5&&!deco)rough=.12;if(st>2.5||st<.5)rough*=.55;
  float street=1.-exp(-vW.y*.09);
  ao*=mix(.42,1.,street);
  ao*=mix(.6,1.,psh);alb*=mix(.55,1.,psh);
  ao*=1.-.55*texture2D(uAoMap,(vW.xz+N.xz*5.)/800.+.5).r*exp(-vW.y*.022);
  vec3 col;
  if(N.y>.5){ // roof
    vec2 e=vS.xz*.5-abs(vL.xz);float ed=min(e.x,e.y);
    alb=vec3(.2,.2,.21)*(.6+.8*grime);alb=mix(alb,vec3(.42),step(ed,.6));ao*=mix(.45,1.,smoothstep(.6,2.4,ed)+step(ed,.6));
    float pud=smoothstep(.5,.62,ns(vW.xz*.03).g)*uWet;
    N=bump(N,T,B,d.rg*2.-1.,.9*(1.-pud));rough=mix(rough,.08,pud);alb*=1.-.45*uWet;
    float sn=uSnow*smoothstep(.2,.5,ns(vW.xz*.05).r+uSnow*.35);alb=mix(alb,vec3(.86,.9,.97),sn);rough=mix(rough,.6,sn);
    col=light(vW,N,vN,V,alb,rough,0.,ao,sn*.4,.25);
  }else{
    float w=abs(N.x)>.5?vS.z:vS.x;vec2 dim=vec2(w,vS.y);
    vec2 n=max(vec2(1.),floor(dim/vec2(3.2,4.)+.5)),cs=dim/n;
    vec2 p=vec2(dot(vL,T)+w*.5,vL.y)/cs,id=floor(p),f=fract(p),aa=fwidth(p)*.75+.002;
    vec2 m=st<.5?vec2(.035,.05):st<1.5?vec2(.17,.19):st<2.5?vec2(.24,.2):vec2(.11,.1);if(deco)m=vec2(.21,.17);
    float shop=vB<.5&&id.y<.5?1.:0.;if(shop>.5)m=vec2(.05,.1);
    vec2 q=min(f-m,1.-m-f);vec2 k=smoothstep(-aa,aa,q);float win=k.x*k.y;
    float far=smoothstep(.35,1.1,max(aa.x,aa.y));
    win=mix(win,(1.-2.*m.x)*(1.-2.*m.y),far);
    if(vS.y<4.5)win=0.;
    // bevelled frame, so the surround catches light
    float ed=min(q.x,q.y);float bev=smoothstep(-.09,-.02,ed)*(1.-win)*(1.-far);
    vec2 bs=q.x<q.y?vec2(f.x<.5?1.:-1.,0.):vec2(0.,f.y<.5?1.:-1.);
    vec3 Nw=bump(N,T,B,(d.rg*2.-1.)*(1.-far*.6),.85);Nw=normalize(Nw+(T*bs.x+B*bs.y)*bev*.7*fxNormal);
    ao*=1.-bev*.5;
    float ledge=smoothstep(.06,.0,f.y)*step(1.,st)*step(st,2.5)*(1.-far);alb*=1.+ledge*.35;if(st>1.5&&st<2.5&&vS.y>4.5){float bd=(step(1.-m.y,f.y)*step(f.y,1.-m.y+.075)+step(m.y-.045,f.y)*step(f.y,m.y))*step(abs(f.x-.5),.5-m.x+.05)*(1.-far);float ks=step(abs(f.x-.5),.03)*step(1.-m.y,f.y)*step(f.y,1.-m.y+.11);alb=mix(alb,vec3(.47,.44,.37)*(.7+.5*grime),max(bd,ks)*step(.35,fract(seed*5.7)));}
    float dmt=0.;if(deco){ // bronze spandrels between the piers, stamped with chevrons
      float sp=smoothstep(-aa.x,aa.x,q.x)*(1.-smoothstep(-aa.y,aa.y,q.y));float cy=(f.y<.5?f.y:f.y-1.)*cs.y,ch=abs(fract((cy-abs(f.x-.5)*1.6)*2.4)-.5)*2.;
      vec3 br=mix(vec3(.12,.075,.035),vec3(.62,.40,.15),smoothstep(.45,.7,ch));alb=mix(alb,mix(br,vec3(.28,.18,.08),far),sp);dmt=sp*.9;rough=mix(rough,.34,sp);
      if(vB>.5)col=vec3(0.);}
    float run=ns(vec2(tu.x*.09,tu.y*.004)).a;alb*=1.-.35*uWet*smoothstep(.35,.7,run);
    rough=mix(rough,rough*.45,uWet*.7);
    float sn=uSnow*smoothstep(.10,.0,f.y-m.y+.08)*(1.-far)*step(f.y,m.y+.02);alb=mix(alb,vec3(.9),sn);
    slope(vW,vN,1.-win,alb,rough);
    col=win<.995?light(vW,Nw,vN,V,alb,rough,deco?dmt:st>2.5?.85:st<.5?.7:mt64,ao,0.,.22):vec3(0.);
    if(win>.005){
      float sid=seed+vS.x*.013+(N.x+N.z*2.)*.17;
      vec2 r2=vec2(hash(id+sid),hash(id*3.1+sid))-.5;
      vec3 Ng=normalize(N+(T*r2.x+B*r2.y)*.035*fxNormal+(T*(ns(tu*.05).r-.5)+B*(ns(tu*.05).g-.5))*.05*fxNormal);
      vec3 R=reflect(-V,Ng);float nv=max(dot(Ng,V),0.);
      float F=.05+.95*pow(1.-nv,5.);F=mix(F,1.,st<.5?.5:st>2.5?.26:.1);
      vec3 refl=skyBase(R);
      float az=atan(R.z,R.x)*9.;float sk=hash(vec2(floor(az),3.))*.42*(1.-.5*step(.5,hash(vec2(floor(az),8.))));
      float hit=smoothstep(.015,-.015,R.y-sk)*.8;
      vec3 city=mix(uFogCol*.4,uSkyHor*.3,.5)*(.4+.5*hash(vec2(floor(az),1.)));
      city+=uNight*vec3(.1,.07,.045);
      refl=mix(refl,city,hit);
      float on=litOn(id,sid);vec3 rm;on*=uBld;
      vec3 rd=vec3(dot(-V,T),-V.y,dot(V,N));
      float nr=1.;if(fxInt>.5){float fo=step(.45,hash(vec2(id.y*1.3,seed*7.)));on=mix(on,max(fo*.85,smoothstep(75.,35.,vd)),smoothstep(260.,150.,vd));}if(far<.95&&uReflPass<.5&&fxInt>.5&&vS.y>4.5)rm=floorAt(vL,-V,vS,id.y,cs.y,m,seed,on*uBld);else if(far<.95&&uReflPass<.5)rm=room(f,id,sid,rd,cs,on*uBld);else rm=vec3(.9,.66,.4)*on*.55+.03*uSkyHor;
      rm=mix(rm,vec3(.9,.66,.4)*mix(.03,.27,uNight*uBld),far*.8);
      if(shop>.5){vec3 hu=.5+.5*cos(6.28*(hash(vec2(floor(id.x/3.),sid))+vec3(0.,.33,.67)));
        rm+=uBld*hu*mix(.05,1.,uNight)*(.16+.3*f.y+1.9*smoothstep(.76,.8,f.y));}
      if(fxDyn>.5&&uReflPass<.5&&vd<130.)refl=mix(envL(R,.02,vW),refl,smoothstep(80.,130.,vd));
      vec3 tint=st<.5?vec3(.6,.82,.9):vec3(.86,.93,.92);
      float sh=shadow(vW,vN);
      vec3 H=normalize(uKeyDir+V);
      vec3 g=rm*tint*(1.-F)+refl*F+uKeyCol*min(ggx(Ng,H,.09),40.)*F*sh*.5*step(0.,dot(N,uKeyDir));
      g*=mix(1.,.55+.45*smoothstep(0.,.12,ed),fxAO*(1.-far));
      col=mix(col,g,win);
    }
    if(deco){float up=vB>.5?exp(-vL.y*.16):exp(-(vS.y-vL.y)*.3)*.35;col+=mix(alb,vec3(.4),win*.7)*vec3(1.,.66,.32)*up*uBld*uNight*(1.5+.6*cos(6.283*p.x));} // floodlit setbacks
    if(vI.w>.0){ // neon crown
      float y=vS.y-vL.y;vec3 hu=.5+.5*cos(6.28*(vI.w*1.7+vec3(0.,.33,.67)));
      float s=smoothstep(.22,.1,abs(y-1.1))+smoothstep(.22,.1,abs(y-2.1));
      col+=hu*hu*s*mix(.08,3.6,uNight*uSgn);}
    // light bounced up off the water plays over nearby walls
    }
  if(vD9.x>.5&&abs(N.y)<.5&&vd<140.){float e=torn64(vL,vS,vN);if(e<1.3){vec4 n1=ns(tu*.23+seed),n2=ns(tu*.9);float q=e+(n1.r-.5)*.75+(n2.g-.5)*.22;if(q<.78){
      vec3 L;float lr=.95,lm=0.,la=1.;vec3 ln=vN;float bk=0.;bool stl=st<.5||st>2.5;
      if(q<.3){ // the core: courses of brick, concrete round its steel, timber or steel studs
        if(st>1.5&&st<2.5){vec2 z=tu/vec2(.235,.08);z.x+=step(1.,mod(floor(z.y),2.))*.5;vec2 id2=floor(z),g2=fract(z);float mo=max(step(g2.x,.05),step(g2.y,.13));float ms=step(.62+q*1.3,hash(id2+3.));L=mix(vec3(.4,.13,.07)*(.6+.8*hash(id2)),vec3(.42,.4,.36),mo);la=mix(1.,.16,ms);L*=mix(1.,.35,ms);}
        else if(stl){float z=fract(tu.x/.6),y2=fract(tu.y/1.33);float sd=max(step(z,.14),step(y2,.05));L=mix(vec3(.6,.33,.38)*(.5+.6*n2.r),vec3(.34,.35,.37),sd);lm=sd;lr=mix(1.,.38,sd);la=mix(.45,1.,sd);vec2 bo=vec2(z-.07,fract(tu.y/.3)-.5)*vec2(.6,.3);if(length(bo)<.018){L=vec3(.6);lm=1.;lr=.25;}}
        else if(mv>=.26&&mv<.4){float z=fract(tu.x/.42),sd=max(step(z,.13),step(fract(tu.y/2.),.03));L=mix(vec3(.62,.38,.42)*(.4+.5*n2.r),vec3(.46,.3,.15)*(.7+.5*n2.g),sd);la=mix(.45,1.,sd);vec2 na=vec2(z-.065,fract(tu.y/.35)-.5)*vec2(.42,.35);if(length(na)<.012){L=vec3(.5);lm=1.;lr=.3;}}
        else{vec2 z=abs(fract(tu/vec2(.22,.22))-.5)*.22;float rb=smoothstep(.02,.012,min(z.x,z.y));L=mix(vec3(.3,.29,.27)*(.35+1.1*n2.r),vec3(.27,.1,.045),rb);lm=rb*.5;la=mix(.7,1.,rb);}
      }else if(q<.45){L=stl?vec3(.5,.51,.52):vec3(.55,.53,.49);lm=stl?.6:0.;lr=.9;vec2 na=fract(tu/vec2(.42,.33))-.5;if(length(na*vec2(.42,.33))<.011){L=vec3(.3);lm=.9;lr=.35;}la=.8;} // board and its screws
      else if(q<.58){L=vec3(.6,.57,.5)*(.75+.4*n2.b);la=.9;} // plaster
      else{L=alb*.6;bk=1.;la=smoothstep(.78,.6,q)*-.3+1.;} // paint lifting
      float w0=fwidth(q)+.004,st2=smoothstep(w0,0.,abs(q-.3))+smoothstep(w0,0.,abs(q-.45))+smoothstep(w0,0.,abs(q-.58));L*=1.-.65*min(1.,st2);
      col=light(vW,normalize(vN+(n2.rga-.5)*.5*fxNormal),vN,V,L,lr,lm,ao*la,0.,.2);if(bk>.5)col*=.95;}}}
  gl_FragColor=vec4(finish(col,vW),1.);}`;

// ---------- smashed panes: the same room, with the glass gone ----------
GLSL.holeVS = `attribute vec3 aPos;attribute vec3 aNor;attribute vec2 aDim;attribute vec4 aCell;attribute float aBorn;
varying vec2 vF;varying vec3 vW;flat out vec3 vN;flat out vec2 vD;flat out vec4 vC;flat out float vBn;
void main(){vN=aNor;vD=aDim;vC=aCell;vBn=aBorn;vF=position.xy+.5;
  vec3 T=abs(aNor.x)>.5?vec3(0,0,1):vec3(1,0,0);
  vW=aPos+(T*position.x*aDim.x+vec3(0,1,0)*position.y*aDim.y)+aNor*.04;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
GLSL.holeFS = GLSL.common + GLSL.room + `
varying vec2 vF;varying vec3 vW;flat in vec3 vN;flat in vec2 vD;flat in vec4 vC;flat in float vBn;
void main(){cut62(vW);vec2 m=vec2(vC.w,vC.w*1.05);vec2 q=min(vF-m,1.-m-vF);float ed=min(q.x,q.y);if(ed<0.)discard;
  vec2 c=vF-.5;float a=atan(c.y,c.x)*3.2+vC.z*40.;float j=mix(hash(vec2(floor(a),vC.x)),hash(vec2(floor(a)+1.,vC.x)),abs(fract(a)*2.-1.));
  float lim=.02+.17*j*j;if(ed<lim)discard;
  vec3 V=normalize(cameraPosition-vW),T=abs(vN.x)>.5?vec3(0,0,1):vec3(1,0,0);
  bool inside=dot(V,vN)<0.;if(inside&&ed-lim>.03)discard;
  vec3 r=inside?vec3(0.):room(vF,vC.xy,vC.z,vec3(dot(-V,T),-V.y,dot(V,vN)),vD,max(litOn(vC.xy,vC.z),.25));
  float e=smoothstep(.022,.0,ed-lim);
  r+=e*(skyBase(reflect(-V,inside?-vN:vN))*.9+vec3(.25,.4,.42))+vec3(1.,.6,.25)*exp(-(uTime-vBn)*3.)*.8;
  gl_FragColor=vec4(finish(r,vW),1.);}`;

// ---------- streets, paving and park ----------
GLSL.gndVS = `attribute vec3 aPos;attribute vec3 aSize;attribute float aKind;
varying vec3 vW;flat out vec3 vN;flat out float vK9;
void main(){vN=normal;vK9=aKind;vW=aPos+position*aSize;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
GLSL.reflect = `uniform sampler2D uRefl;uniform mat4 uReflMat;
vec3 mirror(vec3 wp,vec2 off){vec4 q=uReflMat*vec4(wp,1.);vec2 u=q.xy/q.w*.5+.5+off;return texture2D(uRefl,clamp(u,.002,.998)).rgb;}
// Expanding rings where raindrops land
vec2 drops(vec2 p){vec2 s=vec2(0.);for(int k=0;k<2;k++){p=p*1.3+3.7;vec2 i=floor(p),f=fract(p)-.5;float h=hash(i+float(k)*9.);
  float t=fract(uTime*1.3+h);vec2 o=(vec2(h,fract(h*57.))-.5)*.5;vec2 d=f-o;float r=length(d);
  s+=d/(r+.01)*sin((r-t*.45)*45.)*smoothstep(.1,.0,abs(r-t*.45))*(1.-t);}return s*uRain;}`;
GLSL.gndFS = GLSL.common + GLSL.reflect + `
varying vec3 vW;flat in vec3 vN;flat in float vK9;uniform sampler2D uFlr;uniform sampler2D uAsph,uPave,uCobD,uCobM;
void main(){vec3 V=normalize(cameraPosition-vW);vec2 p=vW.xz;float dist=distance(cameraPosition,vW);
  float vK=vK9,fk34=0.;vec2 fc34=(p+392.)/16.;bool in34=abs(p.x)<392.&&abs(p.y)<392.&&(vN.y>.5||fc34.x<0.);if(in34){fk34=floor(texelFetch(uFlr,ivec2(floor(fc34)),0).r*255.+.5);if(fk34>3.5&&fk34<4.5)discard;if(vK9<-.5&&fk34<.5)discard;if(fk34>.5)vK=fk34<3.5?fk34-1.:1.;}else if(vK9<-.5)discard;
  vec4 a=texture2D(uAsph,p*.23);vec2 pu=p*.17,gx=dFdx(pu),gy=dFdy(pu);float psh=1.,ph=1.;vec3 tv=vec3(V.x,V.z,V.y),tl=vec3(uKeyDir.x,uKeyDir.z,uKeyDir.y);bool near=fxPOM>.5&&dist<30.&&uReflPass<.5&&vN.y>.5;
  if(near&&vK>.5&&vK<1.5){float dp=.02*smoothstep(30.,18.,dist);pu=pom(uHeight,vec4(0.,1.,0.,0.),pu,tv,dp,dist,ph);psh=pomShade(uHeight,vec4(0.,1.,0.,0.),pu,tl,dp,ph);}
  vec4 b=textureGrad(uPave,pu,gx,gy);float n=ns(p*.013).r,n2=ns(p*.05).g;
  vec4 d=vK<.5?a:b;vec3 alb;float sss=0.,rough=d.b;
  if(vN.y<.5){ // quay and pool edge walls, lit by caustics off the water
    vec3 T=abs(vN.x)>.5?vec3(0,0,1):vec3(1,0,0);vec2 u=vec2(dot(vW,T),vW.y);vec4 w=texture2D(uPave,u*.3);
    vec3 A=vec3(.34,.33,.31)*(.6+.6*n)*mix(.45,1.,smoothstep(-.6,-.1,vW.y));
    vec3 k=light(vW,bump(vN,T,vec3(0,1,0),w.rg*2.-1.,.9),vN,V,A,w.b*.7,0.,w.a,0.,0.)+A*uKeyCol*(fxCaus<.5?.25:caustic(u*1.5,clamp(log2(distance(cameraPosition,vW)*.07+1e-3),0.,6.)))*max(uKeyDir.y,0.)*.6;
    gl_FragColor=vec4(k,1.);return;}
  vec2 r=abs(mod(p,64.)-32.);
  if(vK<.5){alb=vec3(.055,.057,.063)*(.7+.7*n2);
    vec2 aa=fwidth(p)+.02;
    bool xr=r.x<8.,zr=r.y<8.;float ln=0.,lk67=1.;
    if(xr!=zr){float al7=xr?p.y:p.x,sid=hash(vec2(floor(p.x/64.)+(xr?0.:31.),floor(p.y/64.)+(xr?0.:57.)));vec2 q=xr?p:p.yx;float ff=1.-smoothstep(.12,.45,max(aa.x,aa.y));
      if(sid<.16){vec2 z=q/vec2(.26,.17);z.x+=step(1.,mod(floor(z.y),2.))*.5;vec2 f=abs(fract(z)-.5)*2.;float h=hash(floor(z)),j=max(smoothstep(.72,1.,f.x),smoothstep(.66,1.,f.y));alb=mix(vec3(.105,.1,.095),vec3(.19,.18,.165),h)*(.75+.5*n2);alb*=1.-.6*j*ff;d.a=mix(1.,.55,j*ff);d.rg=mix(d.rg,.5+(fract(z)-.5)*.42*ff,.8);rough=.72;lk67=.35;} // setts
      else if(sid<.34){vec2 z=q/vec2(4.2,6.);vec2 f=abs(fract(z)-.5)*vec2(4.2,6.);float j=max(smoothstep(2.05,2.09,f.x),smoothstep(2.95,2.99,f.y));alb=vec3(.27,.265,.25)*(.7+.45*n2)*(.85+.3*hash(floor(z)));float ck=smoothstep(.018,.0,abs(ns(p*.09).r-.5))*step(.5,hash(floor(z)+3.));alb*=1.-.65*max(j,ck)*ff;rough=.85;} // concrete slabs
      else if(sid<.5){float m=ns(floor(p/vec2(2.7,3.4))*.37).r,pt=step(.6,m);alb*=mix(1.45,.55,pt);vec4 k4=ns(p*.16);float ck=smoothstep(.02,.0,abs(k4.r-.5))+smoothstep(.012,.0,abs(ns(p*.31).g-.5));alb*=1.-.7*min(1.,ck)*(1.-pt)*ff;lk67=.55;} // old and patched
      else if(sid<.6){vec2 z=q/vec2(.22,.11);z.x+=step(1.,mod(floor(z.y),2.))*.5;vec2 f=fract(z);float j=max(step(f.x,.06),step(f.y,.1));alb=mix(vec3(.26,.1,.065),vec3(.34,.155,.1),hash(floor(z)))*(.75+.5*n2);alb*=1.-.5*j*ff;rough=.8;}} // brick
    if(xr!=zr){float across=xr?r.x:r.y,al=xr?p.y:p.x,edge=xr?r.y:r.x,w=xr?aa.x:aa.y;
      ln=smoothstep(w,0.,across-.12)*step(.5,fract(al/8.))*step(edge,60.)*step(13.,edge);
      ln=max(ln,smoothstep(w,0.,abs(across-6.6)-.07));
      ln=max(ln,step(abs(edge-10.),1.4)*step(.5,fract(across*.62))*step(across,6.4));}
    alb=mix(alb,vec3(.62,.6,.53),ln*(.45+.55*a.a)*step(.3,n2+.1)*lk67);}
  else if(vK<1.5){alb=vec3(.23,.225,.215)*(.65+.65*n);{float bh=hash(floor(p/64.)+9.),ff=1.-smoothstep(.1,.4,max(fwidth(p.x),fwidth(p.y)));if(bh<.2){vec2 z=p/vec2(.2,.1);z.x+=step(1.,mod(floor(z.y),2.))*.5;vec2 f=fract(z);alb=mix(vec3(.27,.13,.09),vec3(.35,.2,.14),hash(floor(z)))*(.7+.5*n)*(1.-.45*max(step(f.x,.07),step(f.y,.12))*ff);}else if(bh<.36)alb*=vec3(1.12,1.02,.86);else if(bh<.5){vec2 z=floor(p/1.2);alb*=.82+.4*mod(z.x+z.y,2.);}}alb=mix(alb,vec3(.5),step(24.-.35,max(abs(mod(p.x+32.,64.)-32.),abs(mod(p.y+32.,64.)-32.))));}
  else{float path=smoothstep(.0,.6,abs(max(abs(mod(p.x+32.,64.)-32.),abs(mod(p.y+32.,64.)-32.))-16.)-1.7);if(fk34>.5)path=1.;
    vec3 g=mix(vec3(.07,.13,.035),vec3(.16,.22,.06),ns(p*.21).a)*(.6+.8*n2);
    vec3 cb=vec3(.25,.23,.2)*(.7+.5*n);
    if(fxScan>.5&&path<.99){vec2 cu=p*.42,cx=dFdx(cu),cy=dFdy(cu);ph=.8;if(near){float dp=.05*smoothstep(30.,18.,dist);cu=pom(uCobM,vec4(0.,0.,1.,0.),cu,tv,dp,dist,ph);psh=pomShade(uCobM,vec4(0.,0.,1.,0.),cu,tl,dp,ph);}
      vec3 m=textureGrad(uCobM,cu,cx,cy).rgb;cb=pow(textureGrad(uCobD,cu,cx,cy).rgb,vec3(2.2))*1.15;d=vec4(m.r,m.g,.95-.4*m.b,.3+.7*smoothstep(.1,.6,m.b));rough=mix(d.b,.95,path);}
    d=mix(d,vec4(.5,.5,.9,1.),path);alb=mix(cb,g,path);psh=mix(psh,1.,path);rough=mix(rough,.95,path);sss=path*.35;}
  if(fk34>4.5){vec2 f2=p;if(fk34<5.5){float w=ns(p*.06).r,w2=ns(p*.6).g;alb=mix(vec3(.36,.28,.17),vec3(.46,.38,.25),w)*(.82+.3*w2);d=vec4(.5+(ns(vec2(p.x*.35+w*1.4,p.y*.12)).r-.5)*.5,.5,.95,1.);rough=.95;}
    else if(fk34<6.5){float bd=floor(p.x*3.2),q=hash(vec2(bd,floor(p.y*.28+hash(vec2(bd,3.))*7.)));vec2 e=vec2(abs(fract(p.x*3.2)-.5),abs(fract(p.y*.28+hash(vec2(bd,3.))*7.)-.5));alb=mix(vec3(.2,.105,.05),vec3(.34,.2,.1),q)*(.8+.35*ns(vec2(p.x*1.4,p.y*.09)).r)*(1.-.6*max(smoothstep(.46,.5,e.x),smoothstep(.493,.5,e.y)));d=vec4(.5,.5,.6,1.);rough=.55;}
    else if(fk34<7.5){alb=vec3(.6,.64,.7)*(.88+.16*ns(p*.09).r);d=vec4(ns(p*.2).rg*.4+.3,.7,1.);rough=.7;sss=.3;}
    else if(fk34>8.5){float w=ns(p*.05).r,w2=ns(p*.7).g,st=smoothstep(.62,.7,ns(p*1.9).r);alb=mix(mix(vec3(.17,.125,.08),vec3(.25,.19,.125),w),vec3(.33,.31,.28),st*.7)*(.75+.45*w2);d=vec4(ns(p*.9).rg*.7+.15,.9,1.);rough=.96;}
    else{float q=mod(floor(p.x*.5)+floor(p.y*.5),2.);vec2 e=abs(fract(p*.5)-.5);alb=mix(vec3(.04,.045,.05),vec3(.7,.69,.66),q)*(1.-.45*smoothstep(.485,.5,max(e.x,e.y)));d=vec4(.5,.5,.2,1.);rough=.16;}}
  if(in34){vec2 u=fract(fc34),c0=floor(fc34);float kb=0.;for(int i=0;i<4;i++){vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);float dd=i==0?1.-u.x:i==1?u.x:i==2?1.-u.y:u.y;if(dd*16.<.55){float kk=floor(texelFetch(uFlr,ivec2(c0+o),0).r*255.+.5);if(kk>3.5&&kk<4.5)kb=1.;}}if(kb>.5){alb=vec3(.42,.41,.38)*(.8+.3*n2);d=vec4(.5,.5,.8,1.);rough=.8;}}
  alb*=mix(.5,1.,psh);float ao=d.a*mix(.55,1.,psh)*(1.-.72*smoothstep(.12,.75,texture2D(uAoMap,p/800.+.5).r));
  if(vK<.5){rough=mix(max(rough,.88),rough,uWet*uWet);}
  float pud=smoothstep(.56-.16*uWet,.66-.12*uWet,ns(p*.017+.2).g*.7+n2*.3)*smoothstep(0.,.35,uWet);
  if(vK>1.5)pud*=.25;
  float sn=uSnow*smoothstep(.25,.6,n2+uSnow*.42-(vK<.5?.18:0.));
  pud*=1.-sn;pud*=smoothstep(1.05,.55,ph*(1.35-uWet));
  vec3 N=bump(vec3(0,1,0),vec3(1,0,0),vec3(0,0,1),d.rg*2.-1.,.95*(1.-pud)*(1.-sn*.6));
  vec2 dr=dist<45.?drops(p*1.7)*.25:vec2(0.);N=normalize(N+vec3(dr.x,0.,dr.y)*(pud+.2)*fxNormal);
  alb*=1.-.5*uWet*(1.-sn);alb=mix(alb,vec3(.85,.89,.97),sn);
  rough=mix(mix(rough,rough*.55,uWet),.05,pud);rough=mix(rough,.62,sn);
  vec3 c=light(vW,N,vec3(0,1,0),V,alb,rough,0.,ao,max(sss,sn*.35),0.);
  if(uReflPass<.5&&fxRefl>.5){float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);
    vec2 o=N.xz*vec2(.05,.09)*(1.+3.*(1.-pud));float k=max(pud,uWet*(vK<.5?.62:.42)*(1.-sn));
    vec3 m=mirror(vW,o);if(pud<.9){float j=ign(gl_FragCoord.xy)-.5,sp=(1.-pud)*mix(.11,.05,sat(dist/60.));vec3 a=m;float w=1.;
      for(int i=1;i<5;i++){float t=(float(i)+j)*.25,g=1.-t*.75;a+=mirror(vW,o+vec2(o.x*t*.6,-t*sp))*g+mirror(vW,o+vec2(-o.x*t*.5,t*sp))*g;w+=2.*g;}m=mix(a/w,m,smoothstep(.5,.9,pud));}
    c=mix(c,m,sat(F*1.5+.06)*k);}
  gl_FragColor=vec4(c,1.);}`;

// ---------- water: reflection, refraction to a lit bed, caustics ----------
GLSL.watVS = `varying vec3 vW;uniform float swl72;uniform sampler2D uRip;uniform vec4 uRipC;uniform float uTime,uRain,uWind;
vec4 sw72(vec2 p,float t,float A){vec4 o=vec4(0.);float a=.5,k=.42;vec2 d=vec2(.8,.6);for(int i=0;i<5;i++){float w=sqrt(9.8*k)*.55,f=dot(d,p)*k+t*w+float(i)*1.7,s=sin(f),c=cos(f);o.x+=A*a*s;o.yz+=A*a*k*c*d;o.w+=a*max(s,0.);d=mat2(.54,.84,-.84,.54)*d;k*=1.63;a*=.62;}return o;}
void main(){vW=(modelMatrix*vec4(position,1.)).xyz;
  #ifdef GRID
  vec2 g=(vW.xz-uRipC.xy)/uRipC.z*.5+.5;float ed=smoothstep(0.,.03,min(min(g.x,1.-g.x),min(g.y,1.-g.y)));
  vW.y+=texture2D(uRip,g).r*.55*ed+(swl72>.5?sw72(vW.xz,uTime,(uRipC.z>20.?.17:.045)*(1.+uWind*.5)).x:sin(vW.x*.9+uTime*1.7)*sin(vW.z*.7-uTime*1.3)*.035*(1.+uWind*.4))*ed;
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
GLSL.watFS = GLSL.common + GLSL.reflect + `uniform float swl72;vec4 sw72(vec2 p,float t,float A){vec4 o=vec4(0.);float a=.5,k=.42;vec2 d=vec2(.8,.6);for(int i=0;i<5;i++){float w=sqrt(9.8*k)*.55,f=dot(d,p)*k+t*w+float(i)*1.7,s=sin(f),c=cos(f);o.x+=A*a*s;o.yz+=A*a*k*c*d;o.w+=a*max(s,0.);d=mat2(.54,.84,-.84,.54)*d;k*=1.63;a*=.62;}return o;}varying vec3 vW;uniform sampler2D uPave,uFlow,uRip;uniform vec4 uSplash[4],uRipC;uniform float fxFlow;
void main(){vec3 V=normalize(cameraPosition-vW);vec2 p=vW.xz;float dist=distance(cameraPosition,vW);
  bool sea=max(abs(p.x),abs(p.y))>360.;bool river=!sea&&abs(p.y-128.)<24.;
  bool sim=uRipC.w>.5&&max(abs(p.x-uRipC.x),abs(p.y-uRipC.y))<uRipC.z;
  #ifndef GRID
  if(sim)discard;
  #endif
  float amp=(sea?1.:river?.6:.3)*(1.+uRain*.5);
  vec2 s=(ns(p*.021+uTime*vec2(.009,.004)).rg-.5)*1.1+(ns(p*.073-uTime*vec2(.011,.016)).rg-.5)*.7+(ns(p*.31+uTime*.03).ra-.5)*.3;
  float foamF=0.;
  if(river&&fxFlow>.5){ // two copies carried along the flow map, cross-faded before either stretches too far
    vec2 fl=(texture2D(uFlow,vec2((p.x+352.)/704.,(p.y-104.)/48.)).rg-.5)*5.;float t=uTime*.32,a=fract(t),b=fract(t+.5),k=abs(a*2.-1.);
    vec2 pa=p-fl*a*5.,pb=p-fl*b*5.+17.3;s=mix((ns(pa*.045).rg-.5)*1.3+(ns(pa*.16).gr-.5)*.8,(ns(pb*.045).rg-.5)*1.3+(ns(pb*.16).gr-.5)*.8,k)*(.6+.35*length(fl));
    foamF=mix(texture2D(uNoise,pa*.07).b*ns(pa*.02).g,texture2D(uNoise,pb*.07).b*ns(pb*.02).g,k);foamF=smoothstep(.13,.02,foamF)*smoothstep(.4,2.2,length(fl))*.5;}
  s*=amp*.42/(1.+dist*.006);
  float lap=0.;if(sim){vec2 g=(p-uRipC.xy)/uRipC.z*.5+.5;float e=1./256.,h=texture2D(uRip,g).r,x=texture2D(uRip,g+vec2(e,0.)).r,y=texture2D(uRip,g+vec2(0.,e)).r,x2=texture2D(uRip,g-vec2(e,0.)).r,y2=texture2D(uRip,g-vec2(0.,e)).r;
    s-=vec2(x-x2,y-y2)*(34./uRipC.z);lap=x+y+x2+y2-4.*h;}if(dist<60.)s+=drops(p*1.1)*.2;
  if(!sim)for(int i=0;i<4;i++){float t=uTime-uSplash[i].z;if(t<4.){vec2 d=p-uSplash[i].xy;float r=length(d)+.01;s+=d/r*sin((r-t*7.)*1.7)*exp(-pow((r-t*7.)*.35,2.))*(1.-t/4.)*.6*uSplash[i].w;}}
  if(swl72>.5&&dist<220.){vec4 q=sw72(p,uTime,(sea?.34:river?.2:.06)*(1.+uRain*.4));s-=q.yz*1.5*smoothstep(220.,60.,dist);foamF=max(foamF,(sea||river)?smoothstep(1.02,1.32,q.w+(ns(p*.21+uTime*.02).r-.5)*.5)*.34*smoothstep(150.,40.,dist):0.);}
  s*=mix(.15,1.,fxNormal);
  vec3 N=normalize(vec3(s.x,1.,s.y));
  float nv=max(dot(N,V),0.02),F=.025+.975*pow(1.-nv,5.);
  float dep=sea?15.:river?4.:1.5;vec3 R=refract(-V,N,.75);
  vec2 cen=floor((p+32.)/64.)*64.,h=vec2(river?24.:14.);float tb=dep/max(-R.y,.05),t=tb;
  vec2 tw=(sign(R.xz)*h-(p-cen))/(R.xz+vec2(1e-5));if(!sea)t=min(tb,max(min(tw.x,tw.y),0.));
  vec3 q=vW+R*t;bool wall=t<tb;vec2 bu=wall?vec2(q.x+q.z,q.y*1.5):q.xz;
  vec4 tx=texture2D(uPave,bu*(river||sea?.13:.4));
  vec3 bed=sea?vec3(.22,.2,.14):river?vec3(.36,.33,.24):vec3(.3,.56,.56);bed*=(.5+.6*tx.a)*(.75+.5*ns(bu*.05).r);
  if(!sea&&!river){vec2 g=abs(fract(bu*1.6)-.5);bed*=mix(1.,.62,step(.46,max(g.x,g.y)));}
  float sh=shadow(vec3(q.x,vW.y,q.z),vec3(0,1,0));
  float ca=max((fxCaus<.5?.25:caustic(bu,clamp(log2(distance(cameraPosition,vW)*.07+1e-3),0.,6.)))-lap*9.,0.)*(1.-uCloud*.6);ca=min(ca,1.9);
  vec3 lt=uKeyCol*max(uKeyDir.y,.06)*sh*(.3+ca*1.05)+(uSkyTop+uSkyHor)*.38+uFlash;
  if(!sea&&!river)lt+=vec3(.12,.85,.95)*uNight*(.3+ca*1.1)*1.05; // pool lights at night
  if(river)lt+=lamps(vec3(q.x,0.,q.z),vec3(0,1,0))*.6;
  vec3 ab=exp(-t*(sea?vec3(.32,.12,.1):river?vec3(.3,.13,.13):vec3(.35,.07,.05)));
  vec3 scat=(sea?vec3(.015,.075,.1):vec3(.02,.09,.1))*(uKeyCol*max(uKeyDir.y,0.)*.5+uSkyTop+uSkyHor*.4);
  vec3 below=bed*lt*ab+scat*(1.-ab.g);
  vec3 rf=(fxRefl>.5&&!sea)||(fxRefl>.5&&dist<900.)?mirror(vW,N.xz*vec2(.13,.2)):skyBase(reflect(-V,N));
  vec3 c=mix(below,rf,F);
  c+=uKeyCol*min(ggx(N,normalize(uKeyDir+V),.12),30.)*F*shadow(vW,vec3(0,1,0))*.6;
  float foam=smoothstep(.62,.8,ns(p*.09+s).a+s.x*.3)*(sea?.3:.06)*uCloud;c+=foam*(uSkyHor*.6)+foamF*(uSkyHor*.55+uKeyCol*.18);
  gl_FragColor=vec4(c,1.);}`;

// ---------- trees ----------
GLSL.treeVS = `attribute float aLeaf;attribute vec2 aUv;varying vec2 vLU;varying vec3 vW;varying vec3 vNo;varying vec3 vO;varying float vLf;varying float vSd;
uniform float uTime,uWind;uniform vec2 uWindD;
void main(){vec4 w=instanceMatrix*vec4(position,1.);vLf=aLeaf;vO=position;vLU=aUv;vSd=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);
  float s=sin(uTime*1.6+w.x*.3+w.z*.2)+.5*sin(uTime*3.7+w.x);w.xz+=vec2(.8,.5)*0.;{float hy=max(position.y-.6,0.),g=.55+.45*sin(uTime*.35+(w.x+w.z)*.03);float am=uWind*g;w.xz+=uWindD*(hy*hy*.0011*am*(1.+.35*s));if(aLeaf>.5)w.xyz+=vec3(sin(uTime*2.3+w.x*2.1+w.y*1.7),cos(uTime*2.7+w.z*2.3),sin(uTime*2.1+w.z*1.9))*.011*min(am,2.);}
  vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.treeFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vO;varying float vLf;varying float vSd;varying vec2 vLU;uniform float uAut;uniform sampler2D uLeaf,uBarkD,uBarkM;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);vec3 c;vec2 h64=chr64(vW);if(vLf>.5&&h64.x>.02&&h64.x*1.25>hash(floor(vW.xz*7.)+floor(vW.y*7.)))discard;
  if(vLf>2.5){vec3 hu=.5+.5*cos(6.28*(floor(vSd*7.+vO.y*9.)*.31+vec3(0.,.33,.67)));c=hu*mix(.35,5.,uNight)*(.75+.25*sin(uTime*3.+vO.y*20.));gl_FragColor=vec4(finish(c,vW),1.);return;}
  if(vLf>1.5){ // alpha-mapped sprig, lit from the front and through the back
    vec4 lt=texture2D(uLeaf,vLU);vec2 dd=fwidth(vLU)*512.;if(fxAlpha>.5&&lt.a*(1.+.3*max(log2(max(dd.x,dd.y)),0.))<.42)discard;
    float dnv=dot(N,V);if(dnv<0.)N=normalize(N-V*dnv*1.25);float tn=lt.g+.35*(ns(vW.xz*.05).r-.5);
    vec3 alb=mix(vec3(.03,.085,.014),vec3(.115,.2,.035),tn);float au=step(.72,vSd)*uAut*(uAut>.55&&uAut<.7?.12:1.);alb=mix(alb,mix(vec3(.28,.075,.012),vec3(.5,.2,.03),tn),au*.92);if(uAut<.5)alb=mix(vec3(.018,.055,.028),vec3(.05,.11,.055),tn);
    alb*=1.-.3*lt.r;alb=mix(alb,vec3(.03,.018,.01),min(1.,h64.x*2.));float sn=uSnow*smoothstep(.1,.7,vNo.y+uSnow*.15);alb=mix(alb,vec3(.84,.88,.95),sn);float ao=mix(.4,1.,smoothstep(1.5,5.5,vO.y))*(.65+.35*tn);if(uAut>.55&&uAut<.7)ao=.85;
    c=light(vW,N,N,V,alb,.5,0.,ao,.02,.12);
    if(fxLeaf>.5){float th=1.-lt.r*.85,bk=sat(-dot(vNo,V)*sign(dot(vNo,uKeyDir))*.0+dot(-N,uKeyDir)*.75+.25),vw=.55+1.9*pow(sat(dot(-V,uKeyDir)),4.);
      vec3 tr=pow(alb,vec3(.62))*vec3(1.05,1.12,.45);c+=tr*uKeyCol*bk*vw*th*th*.42*shadow(vW,-N)*(1.-sn);}
    gl_FragColor=vec4(finish(c,vW),1.);return;}
  if(vLf>.5){vec3 an=abs(N);vec2 lq=an.y>max(an.x,an.z)?vW.xz:an.x>an.z?vW.zy:vW.xy;float a=ns(lq*.37).a,b=ns(lq.yx*.61+.3).a,k=(a+b)*.5;
    if(vLf<1.5&&k<.40+.2*(1.-smoothstep(.0,.45,abs(dot(N,V)))))discard;if(vLf>1.5&&dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.3);
    vec3 G=N;N=normalize(N+vec3(a-.5,k-.5,b-.5)*2.6*fxNormal);
    vec3 alb=mix(vec3(.035,.085,.018),vec3(.10,.17,.035),k*1.3-.2);alb=mix(alb,vec3(.42,.16,.03),step(.72,vSd)*.8*uAut);if(uAut<.5)alb*=vec3(.62,.85,.8);
    float sn=uSnow*smoothstep(.1,.6,N.y+uSnow*.2);alb=mix(alb,vec3(.84,.88,.95),sn);
    float ao=smoothstep(-1.6,2.,vO.y-3.6)*.65+.35;ao*=.5+k;
    c=light(vW,N,G,V,alb,vLf>1.5?.5:.75,0.,ao,.6,.4);
  }else{vec3 al=vec3(.09,.06,.04);float ro=.9;if(fxScan>.5){vec3 an=abs(N);vec2 q=an.x>an.z?vO.zy:vO.xy;q*=.8;vec3 T=an.x>an.z?vec3(0,0,1):vec3(1,0,0);vec3 m=texture2D(uBarkM,q).rgb;al=pow(texture2D(uBarkD,q).rgb,vec3(2.2))*.75;N=bump(N,T,vec3(0,1,0),m.rg*2.-1.,1.);ro=m.b;}
    vec3 em64;burn64(vW,vO,al,ro,em64);c=light(vW,N,normalize(vNo),V,al,ro,0.,.75,0.,.2)+em64;}
  gl_FragColor=vec4(finish(c,vW),1.);}`;
GLSL.packFS = `void main(){vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}`;
GLSL.treeDepthFS = `varying vec2 vLU;varying float vLf;uniform sampler2D uLeaf;uniform float fxAlpha;void main(){if(vLf>1.5&&vLf<2.5&&fxAlpha>.5&&texture2D(uLeaf,vLU).a<.4)discard;vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}`;

// ---------- props: launcher, hook, cars, lamps, rooftop kit ----------
GLSL.propVS = `uniform float uVmK;attribute vec3 aCol;attribute vec4 aMat;varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec4 vM;varying vec3 vO;
void main(){mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
  m=m*instanceMatrix;
  #endif
  vec4 w=m*vec4(position,1.);vW=w.xyz;vO=position;vNo=normalize(mat3(m)*normal);vC=aCol;vM=aMat;
  #ifdef USE_INSTANCING_COLOR
  if(aMat.w<-.5)vC*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;
  #ifdef VIEWMODEL
  gl_Position.xy*=uVmK;gl_Position.z=(gl_Position.z+gl_Position.w)*.05-gl_Position.w;
  #endif
}`;
GLSL.propFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec4 vM;varying vec3 vO;
#ifndef VIEWMODEL
vec3 bmp94(vec3 N,float h){vec3 px=dFdx(vW),py=dFdy(vW);float hx=clamp(dFdx(h),-.003,.003),hy=clamp(dFdy(h),-.003,.003);vec3 a=cross(py,N),b=cross(N,px);float d=dot(px,a);if(abs(d)<1e-12)return N;return normalize(abs(d)*N-sign(d)*(hx*a+hy*b)*fxNormal);}
void mat94(vec3 V,inout vec3 N,inout vec3 alb,inout float ro,inout float me){vec3 P9=vO,fx=dFdx(vO),fy=dFdy(vO),wx9=dFdx(vW),wy9=dFdy(vW);float rt=(length(wx9)+length(wy9))/max(length(fx)+length(fy),1e-7);if(rt>1.35||rt<.7){P9=vW;fx=wx9;fy=wy9;}vec3 fl=abs(cross(fx,fy));float px=max(length(fx),length(fy)),far=smoothstep(20.,11.,distance(cameraPosition,vW));if(far<=0.||px>.03||vM.z!=0.||vM.w>.3)return;
  vec2 q=fl.x>fl.y&&fl.x>fl.z?P9.zy:fl.y>fl.z?P9.xz:P9.xy;float id=dot(vC,vec3(3.1,7.7,5.3)),mx=max(vC.r,max(vC.g,vC.b)),mn=min(vC.r,min(vC.g,vC.b)),sat9=(mx-mn)/max(mx,.01),f1=smoothstep(.004,.0006,px),f2=smoothstep(.02,.003,px),h=0.;vec4 a=ns(q*.7+id),b=ns(q*3.3+id*1.7);
  if(vM.y>.5){vec4 s=ns(q*vec2(1.7,46.)+id);h+=(s.r-.5)*.00012*f1;ro+=((s.g-.5)*.22+(a.r-.5)*.16)*far;float sc=smoothstep(.69,.75,ns(q*vec2(6.,.9)+a.rg*.4).b)*smoothstep(.45,.65,b.a);alb=mix(alb,alb*1.5+.05,sc*.5*far);float ru=smoothstep(.66,.8,a.g*.55+b.r*.45)*step(.36,vM.x)*step(mx,.6);alb=mix(alb,vec3(.13,.055,.025),ru*.55*far);me*=1.-ru*.6*far;ro=mix(ro,.9,ru*.7*far);h-=ru*.0004;}
  else if(vM.x>.84&&vC.r>vC.g*1.85&&mx>.2&&mx<.62&&vC.b<.2&&vC.b>.06&&fl.y<max(fl.x,fl.z)){float rw=floor(q.y/.075),bx9=q.x/.225+.5*mod(rw,2.);vec2 e=vec2(abs(fract(bx9)-.5)*.225,abs(fract(q.y/.075)-.5)*.075),m=vec2(.1125,.0375)-e;float mo=smoothstep(.0035,.0075+px,min(m.x,m.y)),r=fract(sin(floor(bx9)*12.9+rw*78.2)*4375.5);alb*=.72+.55*r;alb=mix(alb,alb*vec3(.62,.6,.62),step(.86,r));alb*=.82+.34*b.r;alb=mix(mix(vec3(.4,.38,.35)*(.8+.3*b.g),alb,mo),alb,1.-far);h+=mo*.006*f2+(ns(q*15.).r-.5)*.0014*mo*f2;ro=.93;}
  else if(vC.r>vC.g*1.22&&vC.g>vC.b*1.12&&mx<.62&&vM.x>.42&&sat9>.3&&sat9<.88){vec2 g=vec2(q.x,q.y);if(length(vec2(fx.x,fy.x))<length(vec2(fx.y,fy.y))*.4)g=q.yx;float w=g.y*62.+a.r*9.+sin(g.x*2.3+id)*1.4,r1=.5+.5*sin(w),r2=.5+.5*sin(w*3.1+b.g*5.),kn=smoothstep(.055,.0,length((fract(vec2(g.x*.7,g.y*2.1)+id)-.5)*vec2(1.4,.5)));alb*=mix(1.,.62+.6*r1*.7+.28*r2,far*f2);alb*=1.-.5*kn*far;float po=smoothstep(.62,.74,ns(vec2(g.x*2.6,g.y*66.)).g);alb*=1.-.35*po*f1;h-=po*.0005*f1+(1.-r1)*.00022*f2;ro+=(.5-r1)*.12;float sm=smoothstep(.0035+px,.0008,abs(fract(g.y/.19+.5)-.5)*.19);if(vM.x>.7){h-=sm*.0014;alb*=1.-.5*sm*f2;}}
  else if(vM.x>.8&&sat9>.28){float w=sin(q.x*1500.),x=sin(q.y*1500.);h+=w*x*.00022*f1+(a.g-.5)*.0035;alb*=1.+w*x*.13*f1;alb*=.88+.24*b.r;}
  else if(vM.x>.7){float g1=ns(q*11.+id).r-.5,g2=ns(q*3.1+id).g-.5,pt=smoothstep(.7,.8,ns(q*23.+id).b);h+=(g1*.0009+g2*.0011)*f2-pt*.00014*f1;alb*=.88+.22*a.r;alb*=1.-.12*pt*f1;alb*=1.+g1*.12*f2;ro+=g2*.1;}
  else{h+=(ns(q*17.).r-.5)*.00035*f1;ro+=(b.g-.5)*.16;float sc=smoothstep(.72,.78,ns(q*vec2(9.,1.3)+id).a);ro=mix(ro,.7,sc*.5);alb*=.93+.14*a.r;}
  if(h!=0.)N=bmp94(N,h*far);}
#endif
#ifdef VIEWMODEL
uniform vec4 uPt95;uniform vec3 uPc95;uniform vec4 uPl;uniform vec3 uSkn,uGlv,uSlv;
// patterns: x = how much of the pattern colour, y = how much darker. u is the cloth laid flat in metres, o the place on the body
vec2 pat95(int k,vec2 u,vec3 o,float s){u/=s;vec3 q=o/s;float e=clamp(length(fwidth(u)),.0001,.02);
if(k==1)return vec2(smoothstep(-e,e,abs(fract(u.y/.07)-.5)*.07-.0175),0.);
if(k==2)return vec2(smoothstep(e+.0012,.0008,abs(fract(u.x/.021)-.5)*.021),0.);
if(k==3){vec2 a=abs(fract(u/.07)-.5)*.07-.0175;return vec2(smoothstep(-e,e,a.x)*.5+smoothstep(-e,e,a.y)*.5,0.);}
if(k==4){vec2 a=abs(fract(u/.11)-.5)*.11;vec2 b=smoothstep(.024+e,.024-e,a),l=smoothstep(.0022+e,.001,abs(a-.041));return vec2(max(max(l.x,l.y),(b.x+b.y)*.24),(b.x+b.y)*.38);}
if(k==5){vec2 a=u/.036;a.x+=step(1.,mod(a.y,2.))*.5;return vec2(smoothstep(.0095+e,.0095-e,length(fract(a)-.5)*.036),0.);}
if(k==6||k==7){vec2 a=q.xy*1.7+q.z*1.1;if(k==7)a=floor(a/.0062)*.0062;vec4 n=ns(a);vec4 m=ns(a*1.7+.3);float w=k==7?.001:.02;return vec2(smoothstep(.5,.5+w,n.r),smoothstep(.55,.55+w,m.g)*.62);}
if(k==8){vec2 a=u/.036,i=floor(a);float d=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y),p=c+.2+.6*vec2(hash(c),hash(c+7.3))-a;float l=length(p*vec2(1.,1.25));if(l<d){d=l;id=hash(c+3.1);}}d+=(ns(u*5.).r-.5)*.25;float r=smoothstep(.13,.17,d)*smoothstep(.4,.35,d)*step(.18,fract(atan(a.y-i.y-.5,a.x-i.x-.5)*.32+id));return vec2(0.,r*.9+smoothstep(.16,.12,d)*.3);}
if(k==9){float w=sin((u.y*1.1+(ns(u*.9).r-.5)*.09+abs(u.x)*.35)*150.+sin(u.x*24.)*1.3);return vec2(smoothstep(-.12,.12,w+(ns(u*2.3).g-.5)*.9),0.);}
if(k==10){float n=ns(u*vec2(1.7,.8)).r,w=abs(fract(u.y/.055+(n-.5)*.9)-.5)*2.,l=.55*smoothstep(.0,.6,abs(fract(u.x/.19+floor(u.y/.055)*.37)-.5)*2.);return vec2(0.,smoothstep(l*.62,l*.62-.12,w)*.93);}
if(k==11||k==23){float d=k==11?.028:.05;vec2 a=u/vec2(d,d*.5);float best=0.,ln=0.;for(int j=1;j>=-1;j--){float ro=floor(a.y)+float(j);vec2 c=vec2((fract(a.x+mod(ro,2.)*.5)-.5)*d,(a.y-ro)*d*.5);float l=length(c)/(d*.5);if(l<1.&&c.y>=-d*.01){best=1.-l;ln=l;}}return k==11?vec2(smoothstep(.75,.2,ln)*.8,smoothstep(.86,.98,ln)*.7):vec2(step(.5,fract(ln*2.6+.2)),0.);}
if(k==12){vec2 a=u/.034,rr=vec2(1.,1.732),h=rr*.5,p=mod(a,rr)-h,b=mod(a-h,rr)-h,c=dot(p,p)<dot(b,b)?p:b;c=abs(c);float d=.5-max(dot(c,normalize(rr)),c.x);return vec2(smoothstep(.09,.05,d),smoothstep(.0,.5,d)*.2);}
if(k==13){float z=u.y+abs(fract(u.x/.075)-.5)*.055;return vec2(smoothstep(-e,e,abs(fract(z/.05)-.5)*.05-.0125),0.);}
if(k==14||k==15||k==16){vec2 a=u/.058;a.x+=step(1.,mod(a.y,2.))*.5;vec2 id=floor(a),c=(fract(a)-.5)*.058;float t=(hash(id)-.5)*1.1;if(k!=15)c=mat2(cos(t),sin(t),-sin(t),cos(t))*c;float an=atan(c.x,c.y),l=length(c);
 if(k==14){float r=mix(.0068,.0165,pow(abs(cos(an*2.5)),2.2));return vec2(smoothstep(r+e,r-e,l),0.);}
 if(k==15){vec2 h=(c+vec2(0.,.008))/.0185;float r=length(h),f=abs(atan(h.x,h.y))/3.14159,d=(13.*f-22.*f*f+10.*f*f*f)/(6.-5.*f);return vec2(smoothstep(e*50.,-e*50.,r-d),0.);}
 float r=.0095+.0062*cos(an*5.);return vec2(smoothstep(r+e,r-e,l)*smoothstep(.0035,.0045,l),smoothstep(.0042,.0032,l)*.75);}
if(k==17){float c=u.y/.42,f=fract(c),w=ns(vec2(u.x*2.2+floor(c)*.3,u.y*.5)).r,h=.24+.62*pow(abs(sin(u.x*42.+(w-.5)*9.+u.y*7.)),1.6)*(.55+.9*w);return vec2(smoothstep(h+.02,h-.02,f),smoothstep(h*.62+.02,h*.62-.02,f)*.0+smoothstep(.0,-.06,abs(f-h)-.03)*.35);}
if(k==18){vec2 c=vec2(q.x,q.y-1.2/s);float a=atan(c.x,c.y+.0001),r=length(c);float w=sin(a*3.+r*34.+(ns(q.xy*.8).r-.5)*5.);return vec2(smoothstep(-.5,.5,w),smoothstep(.55,1.,sin(a*3.+r*34.+2.2))*.45);}
if(k==19){vec4 n=ns(u*3.1),m=ns(u*8.7+.4);float d=n.r*.75+m.g*.35;return vec2(smoothstep(.62,.635,d),0.);}
if(k==20){vec2 a=u/.03,i=floor(a),f=abs(fract(a)-.5);float h=hash(i),l=h<.45?f.x:h<.9?f.y:min(f.x,f.y),n=smoothstep(.16,.13,length(f))*step(.62,hash(i+5.));return vec2(max(smoothstep(.07,.04,l),n),0.);}
if(k==21){vec4 n=ns(q.xy*.55+q.z*.3),m=ns(q.xy*1.6+.2);vec2 c=floor(u/.008);float st=step(.965,hash(c))*smoothstep(.22,.05,length(fract(u/.008)-.5));return vec2(max(st*1.6,smoothstep(.45,.75,n.r*.6+m.g*.4)*.7),.8);}
if(k==22){float w=sin(u.y*46.+sin(u.x*52.)*2.1+(ns(u*1.1).r-.5)*7.),b=abs(sin(u.x*33.+u.y*18.));return vec2(smoothstep(.25,.33,w*(.55+.6*b))*step(.3,ns(u*.7+.3).g),0.);}
return vec2(0.);}
vec3 pmx95(vec3 alb,vec3 bs,vec3 pc,vec2 m,float hard){float sh=clamp(dot(alb,vec3(.33))/max(dot(bs,vec3(.33)),.012),.3,1.7);alb*=1.-min(m.y,.95);return mix(alb,pc*sh,min(m.x,1.)*hard);}
// skin close up, in millimetres: pores, a net of fine cracks, freckles, the odd mole, hairs
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec2 wo33(vec3 p,out vec3 id){vec3 i=floor(p),f=p-i;vec2 a=vec2(9.);id=i;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(float(x),float(y),float(z)),d=g+h33(i+g)-f;float l=dot(d,d);if(l<a.x){a.y=a.x;a.x=l;id=i+g;}else if(l<a.y)a.y=l;}return sqrt(a);}
float hr33(vec3 p,float px){vec3 q=vec3(p.xy+vec2(sin(p.z*.35+p.x*.2),cos(p.z*.3))*.7,p.z)/vec3(3.3,3.3,11.),i=floor(q),f=q-i;float o=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<1;z++){vec3 g=vec3(float(x),float(y),float(z)),h=h33(i+g+7.);if(h.z<.3)continue;vec3 d=f-g-vec3(h.xy,h.z*.4);float t=clamp(d.z/.85,0.,1.);d.xy+=(h.yx-.5)*t*t*.7;d.z-=t*.85;float l=length(d*vec3(3.3,3.3,11.)),w=.27*(1.-t*.7);o=max(o,clamp((w+px*.5-l)/max(px,.05),0.,1.)*min(1.,w*2./max(px,.05)+.25));}return o;}
#endif
void main(){
#ifndef VIEWMODEL
cut62(vW);
#endif
vec3 V=normalize(cameraPosition-vW),N=normalize(vNo),G=N;
  #ifdef CLOTH
  if(dot(N,V)<0.){N=-N;G=N;}
  #endif

  #ifdef VIEWMODEL
  vec2 q=vO.xy*3.+vO.z*2.;
  #else
  vec2 q=vO.xz*.4+vO.y*.3;
  #endif
  vec4 n=ns(q);
  #ifdef VIEWMODEL
  vec3 P=vO*560.;float px=length(fwidth(P))*.6,hh=0.,isk=step(.95,vM.w),por=0.;vec3 skT=vec3(1.);
  if(isk>.5&&px<3.5){vec3 id;float f1=1.-smoothstep(.45,1.5,px),f2=1.-smoothstep(.8,3.,px);
    vec2 w=wo33(P/1.45,id);por=(1.-smoothstep(.08,.4,w.x))*f1;hh-=por*.05;skT*=1.-por*.17;
    w=wo33((P+vec3(n.r,n.g,n.b)*1.6)/vec3(2.6,2.6,4.4),id);float ck=(1.-smoothstep(.0,.085,w.y-w.x))*f2;hh-=ck*.022;skT*=mix(vec3(1.),vec3(.8,.68,.64),ck*.13);
    w=wo33(P/vec3(9.,9.,13.),id);ck=(1.-smoothstep(.0,.045,w.y-w.x))*f2;hh-=ck*.03;skT*=mix(vec3(1.),vec3(.7,.54,.5),ck*.12);
    w=wo33(P/4.6,id);vec3 h=h33(id+3.);float fr=step(.5,h.x)*(1.-smoothstep(.35+h.y*.45,.75+h.y*.75,w.x*4.6+(n.g-.5)*.8));skT*=mix(vec3(1.),vec3(.6,.4,.3),fr*(.3+.5*h.z));
    w=wo33(P/15.,id);h=h33(id+11.);float r=1.+h.y*.9,mo=step(.58,h.x)*(1.-smoothstep(r-.35,r+.25,w.x*15.+(n.r-.5)*.7));skT=mix(skT,vec3(.27,.17,.13)*(.8+h.z*.5),mo*.92);hh+=mo*.34;
    float ha=hr33(P,px)*(1.-smoothstep(1.2,2.6,px));skT=mix(skT,vec3(.13,.08,.055),ha*.92);hh+=ha*.05;
    float bl=ns(P.xy*.012+P.z*.009).r;skT*=mix(vec3(1.06,.93,.96),vec3(.93,1.1,1.22),smoothstep(.3,.7,bl));}
  vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(hh)*.0024,hy=dFdy(hh)*.0024;
  if(isk>.5){vec3 r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 gd=sign(dt)*(hx*r1+hy*r2);N=normalize(abs(dt)*N-gd);N=dot(N,V)<.02?normalize(vNo):N;}
  else N=normalize(N+(n.rga-.5)*.22*fxNormal);
  float sss=max(vM.w,0.);vec3 vC34=vC;if(isk>.5)vC34*=uSkn;else if(distance(vC,vec3(.055,.06,.07))<.003)vC34=uGlv;else if(distance(vC,vec3(.75,.19,.03))<.02)vC34=uSlv;vec3 alb=vC34*mix(.8+.4*n.r,.95+.1*n.r,isk)*skT,plE=vec3(0.);{int p9=isk>.5?int(uPt95.z+.5):distance(vC,vec3(.055,.06,.07))<.003?int(uPt95.y+.5):distance(vC,vec3(.75,.19,.03))<.02?int(uPt95.x+.5):0;if(p9>0){vec2 m=pat95(p9,vec2(atan(vO.x,vO.y)*.055,vO.z),vO,uPt95.w);if(isk>.5)m.y*=.8;alb=pmx95(alb,vC34,uPc95,m,isk>.5?.86:1.);}}
  if(uPl.x>.5&&vM.y<.5){float am=clamp(uPl.y*1.7-smoothstep(-.09,.1,vO.z)*.7,0.,1.),k=uPl.x-1.;vec3 id;vec2 w=wo33(P/vec3(12.,12.,19.)+(n.rgb-.5)*1.3,id);float ed=w.y-w.x,ve=1.-smoothstep(.015,.11,ed),gl=1.-smoothstep(.0,.34,ed),pu=.6+.4*sin(uTime*3.1+id.x*2.+id.z);
    if(k<.5||abs(k-5.)<.5){alb*=mix(vec3(1.),vec3(.2,.13,.11),am*(.55+.45*n.g));plE=(vec3(1.9,.5,.06)*ve+vec3(.75,.1,.01)*gl)*pu*am*(1.+uPl.z*1.6);if(k>1.)plE+=vec3(.62,.05,.008)*am*(.5+.5*n.r)*(.7+uPl.z);sss*=1.-am;}
    else if(k<1.5){float f=step(.32,fract(sin(floor(uTime*17.)+id.x*3.7+id.y)*43.7));alb=mix(alb,alb*vec3(.62,.8,1.12),am*.8);plE=(vec3(.45,1.05,1.9)*ve+vec3(.05,.2,.5)*gl)*f*am*(.8+uPl.z);}
    else if(k<4.5){vec3 q=k<2.5?vec3(.9,.3,1.6):k<3.5?vec3(.3,1.4,.4):vec3(1.5,1.05,.12);alb=mix(alb,alb*.7,am*.6);plE=q*(ve+gl*.3)*pu*am*(.65+uPl.z);}
    else if(k<6.5){float fr=smoothstep(.25,.7,n.r+am*.35);alb=mix(alb,vec3(.62,.82,.95),am*fr*.85);plE=vec3(.12,.36,.55)*(ve*.9+gl*.2)*am;float gq=h33(floor(P/2.2)).x;plE+=vec3(.7,.9,1.)*step(.985,gq)*(.5+.5*sin(uTime*5.+gq*900.))*am;}
    else if(k>7.5){w=wo33(P/(k<8.5?7.5:10.),id);float sz=h33(id+5.).x,ho=step(.42,sz)*(1.-smoothstep(.2,.32,w.x)),ri=step(.42,sz)*(1.-smoothstep(.3,.5,w.x));vec3 q=k<8.5?vec3(.62,.34,.07):vec3(.86,.6,.12);alb=mix(alb,q,am*(k<8.5?.45*gl+.55*ri:.8));alb=mix(alb,k<8.5?vec3(.03,.013,.004):vec3(.2,.1,.01),ho*am);if(k<8.5)plE=vec3(.5,.26,.02)*ri*(1.-ho)*pu*am*.35;}}
  #else
  N=normalize(N+(n.rga-.5)*.22*fxNormal);
  float sss=max(vM.w,0.);vec3 alb=vC*(.8+.4*n.r);
  #endif
  #ifdef SLOPE
  float rs=1.;if(sss<=0.&&vM.z==0.)slope(vW,G,.75,alb,rs);
  #endif
  float sn=uSnow*smoothstep(.5,.8,N.y);
  #ifdef VIEWMODEL
  sn=0.;
  #endif
  alb=mix(alb,vec3(.85),sn);
  float ro34=vM.x*(.7+.6*n.g),me34=vM.y;
  #ifndef VIEWMODEL
  if(vM.w<-.5){vec4 a1=ns(vO.zy*.31+vO.x*.17),a2=ns(vec2(vO.z*.09+vO.y*1.9+vO.x*1.3,vO.z*.6));float pn=min(abs(fract(vO.z*.62)-.5),abs(fract(vO.y*1.05+.2)-.5));float ch=smoothstep(.6,.68,a1.r+smoothstep(.06,.0,pn)*.16),sc=smoothstep(.71,.76,a2.g)*smoothstep(.45,.6,a1.b);float w=clamp(ch+sc,0.,1.);alb*=.82+.3*a1.a;alb*=1.-.38*smoothstep(.012,.0,pn);alb=mix(alb,vec3(.42,.41,.38),w*.85);me34=mix(me34,1.,w);ro34=mix(ro34,.32,w);alb*=mix(.62,1.,smoothstep(-.4,.7,vO.y));}
  #endif
  vec3 em64=vec3(0.);
  #ifndef VIEWMODEL
  #ifndef CLOTH
  mat94(V,N,alb,ro34,me34);
  #endif
  burn64(vW,vO,alb,ro34,em64);
  #endif
  vec3 c=light(vW,N,G,V,alb,ro34,me34,.9,sss,.55);c+=em64;
  float e=vM.z;if(e<0.){e=-e*(.15+.85*uNight);if(flk>.5&&vW.y>4.5&&vW.y<8.5){vec3 ld=lampPos(vW);if(dot(ld,ld)<6.)e*=fk(floor((vW.xz+ld.xz)*.5));}}if(e>50.)e=(e-50.)*step(.6,fract(uTime*.6+vW.x*.01));
  #ifdef VIEWMODEL
  float mx=max(c.r,max(c.g,c.b));c*=(min(mx,.45)+.55*(1.-exp(-max(mx-.45,0.)*1.1)))/max(mx,.001);
  #endif
  c+=vC*e;
  #ifdef VIEWMODEL
  c+=plE;
  #endif
  gl_FragColor=vec4(finish(c,vW),1.);}`;

// ---------- collectible gel orbs: the clearest subsurface scattering in the game ----------
GLSL.orbVS = `uniform float uTime;varying vec3 vW;varying vec3 vNo;varying vec3 vO;
void main(){vec3 p=position;float k=sin(p.y*4.+uTime*3.)*.05+sin(p.x*5.-uTime*2.3)*.04;p*=1.+k;vO=p;
  vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vNo=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.orbFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vO;uniform float uNext;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);float nv=max(dot(N,V),0.);
  vec3 tint=mix(vec3(.05,.3,.42),vec3(.62,.13,.015),uNext);
  vec3 c=light(vW,N,N,V,tint,.18,0.,1.,.5,1.3);
  float core=pow(nv,3.);float v=ns(vO.xy*.22+uTime*.03).r;
  float thin=1.-nv;c+=tint*(pow(core,2.)*1.6*smoothstep(.3,.8,v+.1)+thin*thin*.9)*fxSSS*(1.+uNight*.6);
  c+=skyBase(reflect(-V,N))*(.04+.9*pow(1.-nv,5.));
  gl_FragColor=vec4(finish(c,vW),1.);}`;

// ---------- particles, cable, beam ----------
GLSL.rainVS = `attribute vec4 aR;uniform vec2 uWindD;uniform float uTime,uAmtR,uAmtS,uWind;uniform vec3 uVel,uFall;varying float vA;varying vec2 vQ;varying float vSn;varying float vLm;uniform float uNight;
void main(){float sn=step(aR.w,uAmtS/(uAmtS+uAmtR+.001));vSn=sn;
  vec3 B=vec3(32.,26.,32.);vec3 v=sn>.5?vec3(uWindD.x*uWind*2.2,-2.6-aR.w*3.,uWindD.y*uWind*2.2):vec3(uWindD.x*uWind*4.4,-30.,uWindD.y*uWind*4.4);
  vec3 off=sn>.5?uFall*vec3(1.,0.,1.)*.35+vec3(sin(uTime*1.3+aR.x*40.),0.,cos(uTime+aR.y*40.))*.9:vec3(0.);
  vec3 p=aR.xyz*B+v*uTime+off;p=mod(p-cameraPosition,B)-B*.5+cameraPosition;
  vec3 rel=v-uVel;vec3 V=normalize(cameraPosition-p);
  vec3 ax=sn>.5?vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*.06:rel*.018;vec3 sd=sn>.5?vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*.06:normalize(cross(rel,V))*.013;
  vQ=position.xy*2.;p+=ax*position.y*2.*(.5)+sd*position.x*2.;
  vec2 lb=vec2(floor(p.x/64.)*64.+32.,floor(p.z/64.)*64.+32.),lc=floor(p.xz/32.),ls=mod(lc.yx,2.)*2.-1.;vec3 l1=vec3(lb.x+ls.x*9.,7.,lc.y*32.+16.)-p,l2=vec3(lc.x*32.+16.,7.,lb.y+ls.y*9.)-p;vLm=uNight*24./(5.+min(dot(l1,l1),dot(l2,l2)));
  vA=step(fract(aR.x*91.7),max(uAmtR,uAmtS))*smoothstep(16.,8.,distance(p,cameraPosition))*smoothstep(.6,2.5,distance(p,cameraPosition));
  gl_Position=vA<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.rainFS = `precision highp float;varying float vA;varying vec2 vQ;varying float vSn;varying float vLm;uniform vec3 uSkyHor,uFogCol;uniform float uNight,uFlash;
void main(){float a=vSn>.5?smoothstep(1.,.2,length(vQ)):(1.-abs(vQ.x))*(1.-abs(vQ.y));
  vec3 c=mix(uSkyHor*.9+.12,vec3(.3,.34,.42),uNight*.7)+uFlash+vec3(1.,.66,.34)*vLm;gl_FragColor=vec4(vSn>.5?c*1.5:c,a*vA*(vSn>.5?.9:.5));}`;
GLSL.glowVS = `attribute float aE;varying float vE;varying vec3 vW;void main(){vE=aE;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.glowFS = `precision highp float;varying float vE;varying vec3 vW;uniform vec3 uCol;uniform float uA;void main(){gl_FragColor=vec4(uCol*(1.-.75*abs(vE)),uA);}`;
GLSL.beamFS = `precision highp float;varying float vE;varying vec3 vW;uniform vec3 uCol;uniform float uA,uTime;void main(){
  float a=pow(1.-abs(vE),2.)*uA*(.7+.3*sin(vW.y*.35-uTime*5.));gl_FragColor=vec4(uCol*a,1.);}`;
GLSL.signFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec4 vM;varying vec3 vO;
void main(){cut62(vW);vec3 N=normalize(vNo),V=normalize(cameraPosition-vW);vec2 p=vec2(abs(vO.x)>.49?vO.z:vO.x,vO.y);
  vec2 g=vec2((p.x+.5)*6.,p.y*36.+.0);vec2 id=floor(g);float row=floor(g.y/6.);vec2 l=vec2(id.x,mod(id.y,6.));
  float s=vC.r*17.+vC.g*7.;float on=l.x>.5&&l.x<4.5&&l.y>.5&&l.y<5.?step(.42,hash(vec2(l.x>2.5?5.-l.x:l.x,l.y)+row*7.+s)):0.;
  float bd=step(.44,abs(p.x))+step(.488,abs(p.y-.5));
  float fl=.9+.1*sin(uTime*40.+s*9.)*step(.9,hash(vec2(floor(uTime*6.),s)));
  vec3 c=light(vW,N,N,V,vec3(.05),.4,.4,1.,0.,.3)+vC*max(on,sat(bd)*.8)*fl*mix(.35,3.4,uNight);
  gl_FragColor=vec4(finish(c,vW),1.);}`;

// ---------- post ----------
// fixed mip level throughout: with automatic mips Direct3D unrolls every march and takes 40+ seconds to build this shader
GLSL.fogFS = `#undef texture2D\n#define texture2D(s,u) textureLod(s,u,1.5)\n` + GLSL.common + `varying vec2 vUv;uniform sampler2D uDepth;uniform mat4 uInvVP;uniform vec3 uCam;uniform float uSteps,uSmSteps;uniform vec4 uBmP[7],uBmD[7],uSmk[4],uSmI[4];uniform vec3 uWindV;uniform float uVR;
float n3(vec3 p){float z=p.z*8.,i=floor(z),f=fract(z);f=f*f*(3.-2.*f);vec4 a=texture2D(uNoise,p.xy+i*vec2(.37,.17)),b=texture2D(uNoise,p.xy+(i+1.)*vec2(.37,.17));return mix(a.r*.65+a.g*.35,b.r*.65+b.g*.35,f);}
float smD(vec3 p,vec4 s,vec4 k){{vec2 e=(p.xz-s.xz)*.05/s.w;p.xz+=crl(e+vec2(p.y*.03-uTime*.05,uTime*.02+k.z))*s.w*(.25+(p.y-s.y)*.16/s.w);}float h=(p.y-s.y)/(s.w*7.);if(h<0.||h>1.)return 0.;vec2 c=s.xz+uWindV.xz*h*h*s.w*2.2;float r=length(p.xz-c)/(s.w*(.42+h*1.75));
  float n=n3(vec3(p.x-c.x*.6,p.y-uTime*k.y,p.z-c.y*.6)*vec3(.035,.03,.035)/s.w*7.+k.z);return smoothstep(1.,.3,r+(.5-n)*3.6)*smoothstep(0.,.06,h)*(1.-h)*(1.-h)*k.x*(k.w>.9?1.:uSd72);}
float dens(vec3 p){p.xz+=crl(p.xz*.0055+vec2(uTime*.0035,p.y*.004))*(11.+p.y*.12);float n=ns(p.xz*.0045+vec2(uTime*.004,0.)+p.y*.002).r*.7+ns(p.xz*.017-uTime*.006+p.y*.011).g*.45;
  float bank=smoothstep(.42,.7,ns(p.xz*.0024+uTime*vec2(.0016,.0009)).r*.75+ns(p.xz*.011-uTime*.003).g*.25);
  float k=uFogD*(exp(-max(p.y,0.)*.017)*(.25+1.5*smoothstep(.3,.85,n))+exp(-max(p.y,0.)*.085)*bank*2.4);
  if(uVR*uRain>.02){ // rain curtains: slanted sheets that sweep past, plus spray bouncing off the ground
    vec2 q=vec2(dot(p.xz,vec2(.8,.6))+p.y*.16*uWindV.x,p.y);float sheet=ns(vec2(q.x*.011+uTime*.012,dot(p.xz,vec2(-.6,.8))*.006)).r,st=ns(vec2(q.x*.12,q.y*.009+uTime*.42)).a;
    k+=uVR*uRain*(.0105*smoothstep(.42,.72,sheet)*(.35+1.3*smoothstep(.35,.7,st))+.02*exp(-max(p.y,0.)*1.1)*(.4+st));}
  return k;}
void main(){float z=texture2D(uDepth,vUv).r;vec4 w=uInvVP*vec4(vec3(vUv,z)*2.-1.,1.);vec3 d=w.xyz/w.w-uCam;
  float D=length(d);d/=D;if(z>=.99999)D=1400.;
  float T=min(D,190.),j=ign(gl_FragCoord.xy+fract(uTime*7.)*60.),tr=1.,pt=0.;vec3 L=vec3(0.);
  float g=.72,c=dot(d,uKeyDir),ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.11+.10;ph/=1.+uFogD*220.;
  vec3 amb=uFogCol*.8+uFlash*vec3(.6,.75,1.2)*.7;
  for(int i=0;i<24;i++){if(float(i)>=uSteps)break;
    float t=T*pow((float(i)+j)/uSteps,1.6),e=T*pow((float(i)+1.)/uSteps,1.6),ds=e-pt;pt=e;
    vec3 p=uCam+d*t;float k=dens(p);
    float s=1.;if(fxShadow>.5){vec4 q=uShadowMat*vec4(p,1.);vec3 u=q.xyz*.5+.5;if(max(abs(q.x),abs(q.y))<.99&&u.z<1.)s=SHTAP(vec3(u.xy,u.z-.0005));}
    vec3 li=uKeyCol*ph*s*1.7+amb;
    if(uNight>.01&&p.y<14.&&max(abs(p.x),abs(p.z))<362.){vec3 q=lampPos(p);li+=vec3(1.,.6,.26)*uNight*fk(floor((p.xz+q.xz)*.5))*(fxInv>.5?17.:9.)*uHz72*min(isq(dot(q,q),19.),.3);}
    float a=exp(-k*ds);L+=tr*(1.-a)*li;tr*=a;}
  if(D>T){float y0=max(uCam.y+d.y*T,0.),y1=max(uCam.y+d.y*D,0.),dy=y1-y0,H=.017;
    float od=abs(dy)<1.?exp(-y0*H):(exp(-y0*H)-exp(-y1*H))/(dy*H);
    float a=exp(-uFogD*od*(D-T)*.8);L+=tr*(1.-a)*(uKeyCol*ph*1.1+amb);tr*=a;}
  // shaped beams (searchlights, headlights, fires): closest approach of the eye ray to each beam axis
  for(int i=0;i<7;i++){float I=uBmD[i].w;if(I<=0.)continue;vec3 a=uBmD[i].xyz,o=uCam-uBmP[i].xyz;float b=dot(d,a),e=dot(d,o),f=dot(a,o),q=max(1.-b*b,.0006);
    float t=(b*f-e)/q,s=(f-b*e)/q;t=clamp(t,0.,D);s=max(f+t*b,0.);vec3 pe=uCam+d*t,pa=uBmP[i].xyz+a*s;float r=uBmP[i].w>0.?.35+s*uBmP[i].w:.35+s*.02,m=length(pe-pa)/r;
    float hl=step(.1,uBmP[i].w),sc=dot(-o*-1.,a),rc=.35+max(sc,0.)*max(uBmP[i].w,.02),ins=smoothstep(1.7,.35,length(o-a*max(sc,0.))/rc)*step(0.,sc),len=min(r/sqrt(q),mix(60.,4.5,hl)),g2=(.35+1.6*pow(sat(b*-.5+.5),3.))*mix(1.,.06,ins)*mix(1.,exp(-s*.075),hl);L+=tr*vec3(.8,.9,1.)*I*exp(-m*m*2.2)*len*exp(-s*.0055)*(.6+.8*ns(pe.xz*.012+pe.y*.01+uTime*.01).r)*g2*.02;}
  // glow around point lights: the inverse-square law has an exact answer along a straight line, so no marching is needed
  for(int i=0;i<6;i++){if(uLtP[i].w<=0.)break;vec3 o=uLtP[i].xyz-uCam;float b=dot(o,d),h2=max(dot(o,o)-b*b,0.)+.35,h=sqrt(h2);float I=(atan((D-b)/h)+atan(b/h))/h;L+=tr*uLtC[i]*I*uHz72*(.0009+min(uFogD*.75,.008))*smoothstep(uLtP[i].w*uLtP[i].w,0.,h2);}
  // volumetric smoke: march each rising column, shading it with one step toward the light
  for(int i=0;i<4;i++){vec4 s=uSmk[i],k=uSmI[i];if(k.x<=.01)continue;float H=s.w*7.;vec2 ax=s.xz+uWindV.xz*s.w*.75;float rr=s.w*3.1;
    vec2 o=uCam.xz-ax;float A=dot(d.xz,d.xz)+1e-5,Bq=dot(o,d.xz),C=dot(o,o)-rr*rr,q=Bq*Bq-A*C;if(q<0.)continue;q=sqrt(q);float t0=(-Bq-q)/A,t1=(-Bq+q)/A,y0=(s.y-uCam.y)/(d.y+1e-5),y1=(s.y+H-uCam.y)/(d.y+1e-5);
    t0=max(max(t0,min(y0,y1)),.1);t1=min(min(t1,max(y0,y1)),D);if(t1<=t0)continue;float dt=(t1-t0)/uSmSteps,T2=1.;vec3 S=vec3(0.);
    for(int m=0;m<16;m++){if(float(m)>=uSmSteps||T2<.03)break;vec3 p=uCam+d*(t0+(float(m)+j)*dt);float de=smD(p,s,k);if(de>.004){float sh=exp(-smD(p+uKeyDir*s.w*.6,s,k)*s.w*1.7);
        float al=1.-exp(-de*dt*2.2/s.w*1.6);vec3 c=(k.w<0.?vec3(.2,.006,.005):vec3(k.w))*(uKeyCol*(.25+ph)*sh*1.1+(uSkyTop+uSkyHor)*.42+uFlash*.6);if(k.w<.3&&k.w>=0.)c+=vec3(3.4,.95,.16)*exp(-(p.y-s.y)/s.w*1.5)*.8;c+=vec3(1.,.6,.3)*uNight*.14*max(k.w,0.);S+=T2*al*c;T2*=1.-al;}}
    L=S+L*T2;tr*=T2;}
  gl_FragColor=vec4(L,tr);}`;
GLSL.downFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uFirst;
vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&2139095040u;return b.x==2139095040u||b.y==2139095040u||b.z==2139095040u?vec3(0.):c;}
vec3 s(vec2 o){vec3 c=min(ok(texture2D(uSrc,vUv+o*uPx).rgb),vec3(7.));if(uFirst>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.3,3.4,l);}return c;}
float kw(vec3 c){return uFirst>.5?1./(1.+max(c.r,max(c.g,c.b))*.35):1.;}
void main(){vec3 c=vec3(0.);float w=0.;for(int i=0;i<5;i++){vec2 o=i==0?vec2(0.):vec2(i<3?-1.:1.,(i==1||i==3)?-1.:1.);vec3 q=s(o);float k=(i==0?4.:1.)*kw(q);c+=q*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`;
GLSL.upFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc,uAdd;uniform vec2 uPx;
vec3 s(vec2 o){return texture2D(uSrc,vUv+o*uPx).rgb;}
void main(){vec3 c=(s(vec2(-1,0))+s(vec2(1,0))+s(vec2(0,-1))+s(vec2(0,1)))*2.+s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1));
  gl_FragColor=vec4(texture2D(uAdd,vUv).rgb+c/12.*.95,1.);}`;
GLSL.compFS = `precision highp float;varying vec2 vUv;uniform sampler2D uCol,uBloom,uNoise,uDepth;uniform vec4 uWv57[4];uniform float uWvZ[4];uniform vec4 uHeat[6];uniform float uHeatZ[6];uniform sampler2D uCurl,uAg,uAgB;uniform float curl,uAgK;uniform vec3 uGrS,uGrH,uGrP;uniform vec2 uMir;uniform float uHurt,uKO,uRed,uSz71,uBlm72;uniform vec3 uHitD;uniform vec4 uBl[7];uniform vec2 uBlA[7];uniform vec4 uImp;uniform vec4 uImpC;uniform sampler2D uSil;uniform float uFade;
uniform float uExp,uBloomOn,uTime,uRain,uAspect,uWater;uniform vec3 uShd;uniform vec4 uFx;uniform vec4 uAtk[4];
float hexe(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){vec2 uv=(vUv-uImpC.xy)/uImp.z+uImpC.xy;vec2 u0=uv,c0=vUv-.5;
  if(uRain>.02){vec2 g=vec2(uv.x*uAspect,uv.y)*vec2(9.,7.);g.y+=uTime*.12;vec2 i=floor(g),f=fract(g)-.5;vec4 h=texture2D(uNoise,(i+.5)*.137);
    vec2 o=(h.rg-.5)*.8;float r=length((f-o)*vec2(1.,.8));float k=smoothstep(.12*uRain,.0,r)*step(.62,h.a)*smoothstep(.1,.35,length(c0));uv+=(f-o)*k*-.06;}
  float lz=.15/max(1.-texture2D(uDepth,uv).r,1e-5); // hot air bends light: wobble what is behind each heat source
  for(int i=0;i<6;i++){float k=uHeat[i].w;if(k<=0.||lz<uHeatZ[i])continue;vec2 q=(uv-uHeat[i].xy)*vec2(uAspect,1.)/uHeat[i].z;if(q.y<-.4||q.y>3.||abs(q.x)>1.6)continue;
    float m=exp(-q.x*q.x*2.4)*smoothstep(-.35,.25,q.y)*smoothstep(3.,.4,q.y);vec2 n=curl>.5?(texture2D(uCurl,vec2(q.x*.16,q.y*.11-uTime*.19)).rg*2.-1.)*.62+(texture2D(uCurl,vec2(q.x*.42+.3,q.y*.27-uTime*.43)).rg*2.-1.)*.34:texture2D(uNoise,vec2(q.x*.12,q.y*.09-uTime*.22)).rg+texture2D(uNoise,vec2(q.x*.3,q.y*.2-uTime*.45)).ga-1.;uv+=n*m*k*uHeat[i].z*.42/vec2(uAspect,1.);}
  for(int i=0;i<4;i++){float k=uWv57[i].w;if(k<=0.||lz<uWvZ[i])continue;vec2 d=(uv-uWv57[i].xy)*vec2(uAspect,1.);float l=length(d),R=uWv57[i].z,q=(l-R)/(.035+R*.16);uv-=d/max(l,1e-3)*exp(-q*q)*k*min(.075,.02+R*.09)/vec2(uAspect,1.);} // a pressure front bends what is behind it
  if(uMir.x>.01&&lz>45.&&lz<900.){float b=smoothstep(.07,.0,abs(uv.y-uMir.y+.015))*smoothstep(45.,140.,lz);vec2 n=texture2D(uNoise,vec2(uv.x*2.2,uv.y*9.-uTime*.35)).rg-.5;uv+=n*vec2(.4,1.)*b*uMir.x*.03;}
  vec3 c=texture2D(uCol,uv).rgb;
  if(uImp.w>.02){vec2 o=(uv-uImpC.xy)*uImp.w*.05;c.r=texture2D(uCol,uv+o).r;c.b=texture2D(uCol,uv-o).b;} // colour fringes on the snap back
  if(uBloomOn>.5)c+=texture2D(uBloom,uv).rgb*uBlm72;
  if(uAgK>.01){vec3 q=max(texture2D(uAg,uv).rgb-texture2D(uAgB,uv).rgb*1.15,0.);c+=q*uAgK;}
  c*=uExp;c*=1.-dot(c0,c0)*.55;c=mix(c,c*vec3(.35,.8,.9),uWater);
  c=mix(c,vec3(dot(c,vec3(.4)))*vec3(1.,.55,.5),uKO*.85)*(1.-uKO*.55);{vec2 e=c0*vec2(min(uAspect,1.6),1.);float dl=length(e),di=dot(e/max(dl,1e-3),uHitD.xy);float side=mix(1.,.25+1.5*smoothstep(-.1,.9,di),uHitD.z);
    c=mix(c,vec3(.75,.03,.01),clamp(uHurt*.8*side*smoothstep(.26,.8,length(c0)),0.,.92));c=mix(c,vec3(.95,.05,.03),uRed);}
  if(abs(uSz71)>.004){float k=abs(uSz71),s=sign(uSz71),r=length(c0)*1.42,an=atan(c0.y,c0.x),w=fract(r*3.2-s*uTime*1.5+.05*sin(an*7.+uTime*6.)),b=smoothstep(.0,.35,w)*smoothstep(1.,.55,w),e=smoothstep(.38,1.08,r+.05*sin(an*5.-uTime*8.)*k);vec3 h=s>0.?mix(vec3(1.,.2,.55),vec3(1.,.62,.25),b):mix(vec3(.06,.4,1.),vec3(.4,.95,1.),b);c=mix(c,h,clamp(k*e*(.3+.55*b),0.,.8));}
  {float m=0.,r=length(c0)*1.42;vec2 e=c0/max(length(c0),1e-3);for(int i=0;i<4;i++){float k=uAtk[i].z;if(k<=0.)continue;m=max(m,k*smoothstep(.62,1.,dot(e,normalize(uAtk[i].xy+1e-4))));}c=mix(c,vec3(.72,.02,.008),min(m*smoothstep(.42,1.02,r)*.52,.5));} // a faint red edge on the side the attack is on
  {float sm=max(uShd.x,max(uShd.y,uShd.z));if(sm>.01){vec2 e=c0*vec2(min(uAspect,1.6),1.);float dl=length(e),di=dot(e/max(dl,1e-3),uHitD.xy),sd=mix(1.,.2+1.4*smoothstep(-.2,.9,di),uHitD.z),ln=smoothstep(.12,.0,hexe(e*13.)),ed=smoothstep(.3,.8,dl);
    c+=vec3(.12,.62,1.)*(uShd.x*sd*ed*(.16+ln*.7)+uShd.z*(ln*.7+.12)*smoothstep(.09,.0,abs(dl-(1.-uShd.z)*.95)));c=mix(c,c*vec3(.55,.8,1.1)+vec3(.0,.1,.2)*ln,uShd.y*ed*.7);}} // shield: hexes flare on the side that was hit
  for(int i=0;i<7;i++){float al=uBlA[i].x;if(al<=.01)continue;vec2 q=(vUv-uBl[i].xy)*vec2(uAspect,1.)/uBl[i].z;if(abs(q.x)>1.5||q.y>1.5||q.y<-3.)continue;float sd=uBl[i].w,an=atan(q.y,q.x);
    float n=texture2D(uNoise,vec2(an*.16+sd,sd*3.1)).r*.9+texture2D(uNoise,q*.09+sd).a*.7-.55,r=length(q);float d=smoothstep(.62+n*.8,.5+n*.8,r); // splat
    vec2 g=q*2.3+sd*9.,gi=floor(g);vec4 hh=texture2D(uNoise,(gi+.5)*.173+sd);d=max(d,smoothstep(.3,.2,length(fract(g)-.5+(hh.rg-.5)*.9)/max(hh.a*2.6-1.35,.01))*step(r,1.4)); // satellites
    float run=uBlA[i].y*(.5+texture2D(uNoise,vec2(floor(q.x*7.)*.21+sd,.3)).r*1.4),cx=abs(fract(q.x*7.)-.5);if(texture2D(uNoise,vec2(floor(q.x*7.)*.37+sd,.7)).g>.52)d=max(d,smoothstep(.24,.12,cx)*step(q.y,0.)*step(-run,q.y)*step(abs(q.x),.45)); // drips
    c=mix(c,c*vec3(.3,.012,.01)+vec3(.055,.001,.001),d*al*.94);}
  {c*=1.82;vec3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;a=(a*(a+.0245786)-.000090537)/(a*(.983729*a+.4329510)+.238081);c=max(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*a,0.);}
  c=pow(clamp(c,0.,1.),vec3(1./2.2));{float l=dot(c,vec3(.3,.59,.11)),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)); // grade: split tone, contrast, then vibrance that spares colours already strong
    c+=(uGrS+uGrP.z)*(1.-smoothstep(0.,.6,l));c*=mix(vec3(1.),uGrH,smoothstep(.3,1.,l));c=mix(vec3(.42),c,uGrP.x);l=dot(c,vec3(.3,.59,.11));float sa=uGrP.y>1.?1.+(uGrP.y-1.)*(1.4-(mx-mn)):uGrP.y;c=clamp(mix(vec3(l),c,sa),0.,1.);}
  if(uFx.z>.01){float r=length(c0*vec2(min(uAspect,1.7),1.));c*=1.-uFx.z*smoothstep(.3,.95,r)*.55;}
  if(uFx.y>.01){vec2 q=c0*vec2(uAspect,1.)/min(uAspect,1.);float r=length(q),w=.0016/min(uAspect,1.);float ln=max(smoothstep(w,w*.4,abs(q.x)),smoothstep(w,w*.4,abs(q.y)))*step(.012,r);ln=max(ln,max(smoothstep(w*3.5,w*2.5,abs(q.x)),smoothstep(w*3.5,w*2.5,abs(q.y)))*step(.2,r));c=mix(c,vec3(0.),uFx.y*max(ln*.9,smoothstep(.425,.44,r)));}
  if(uImp.x>.5){ // impact frames: silhouette, then its negative, then colour slams back
    float L=dot(c,vec3(.3,.59,.11));vec2 d=(vUv-uImpC.xy)*vec2(uAspect,1.);float r=length(d),an=atan(d.y,d.x)/6.2832+.5;
    float ln=0.;for(int k=0;k<2;k++){float N=k==0?46.:97.,q=an*N,i=floor(q),f=abs(fract(q)-.5)*2.;vec4 h=texture2D(uNoise,vec2((i+.5)*.0731+uImpC.z,float(k)*.37+uImpC.z*1.7));
      float in0=.17+.55*h.r,w=smoothstep(in0,in0+.55,r)*(.55+.5*h.a);ln=max(ln,step(.44,h.g)*smoothstep(w,w-.18,f)*step(in0,r));}
    if(uImp.x<2.5){float sil=smoothstep(.35,.65,texture2D(uSil,u0).b);if(uImpC.w>0.)sil=max(sil,step(.15/max(1.-texture2D(uDepth,u0).r,1e-5),uImpC.w));
      vec3 k=vec3(.87+.13*step(.33,L));k=mix(k,vec3(1.),smoothstep(.34,.0,r));k=mix(k,vec3(0.),ln*(1.-sil));k=mix(k,vec3(.015),sil);
      if(uImp.x>1.5){vec3 n=1.-c;k=1.-k;k=mix(k,n*vec3(.55,.75,.95),.3*(1.-sil)*(1.-ln));} // inverted, with the scene's own negative showing through
      c=k;}
    else{float m=uImp.y;c=mix(vec3(L),c,1.+uImp.w*1.1);c=mix(c,vec3(1.,.93,.8),ln*m*.85);c+=vec3(1.,.35,.12)*m*.22*smoothstep(.6,.0,r);}
    c=clamp(c,0.,1.);}
  c*=1.-uFade;
  gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`;
GLSL.agFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc,uOld;uniform float uKeep;vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&2139095040u;return b.x==2139095040u||b.y==2139095040u||b.z==2139095040u?vec3(0.):c;}
void main(){vec3 c=ok(texture2D(uSrc,vUv).rgb);float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));c*=smoothstep(.35,.75,(mx-mn)/max(mx,.01));c=min(c,vec3(5.));vec3 o=ok(texture2D(uOld,vUv).rgb)*uKeep;o=o-o*(1.-vec3(.97,.985,1.));gl_FragColor=vec4(max(c,o),1.);}`; // strong colours linger, whites do not
GLSL.fxaaFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uPx;uniform float uTime;
void main(){vec4 m=texture2D(uSrc,vUv);
  float a=texture2D(uSrc,vUv+vec2(-1,-1)*uPx).a,b=texture2D(uSrc,vUv+vec2(1,-1)*uPx).a,c=texture2D(uSrc,vUv+vec2(-1,1)*uPx).a,d=texture2D(uSrc,vUv+vec2(1,1)*uPx).a;
  float lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));vec3 o=m.rgb;
  if(hi-lo>max(.04,hi*.1)){vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float k=max((a+b+c+d)*.03,.008);
    r=clamp(r/(min(abs(r.x),abs(r.y))+k),-8.,8.)*uPx;
    vec3 A=.5*(texture2D(uSrc,vUv+r*-.1667).rgb+texture2D(uSrc,vUv+r*.1667).rgb);
    vec3 B=A*.5+.25*(texture2D(uSrc,vUv-r*.5).rgb+texture2D(uSrc,vUv+r*.5).rgb);float l=dot(B,vec3(.299,.587,.114));o=l<lo||l>hi?A:B;}
  else{vec3 q=(texture2D(uSrc,vUv+vec2(1,0)*uPx).rgb+texture2D(uSrc,vUv-vec2(1,0)*uPx).rgb+texture2D(uSrc,vUv+vec2(0,1)*uPx).rgb+texture2D(uSrc,vUv-vec2(0,1)*uPx).rgb)*.25;o+=clamp((o-q)*.55,-.045,.045);} // crisp up flat texture, leave edges to the pass below
  o=clamp(o,0.,1.);gl_FragColor=vec4(o,dot(o,vec3(.299,.587,.114)));}`;
// Edge-adaptive upscale, the idea behind AMD's FSR 1: find which way the edge under this pixel runs, then stretch the filter along it
GLSL.upsFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uSz;uniform float uTime;
vec2 dir=vec2(0.);float len=0.;
#define T(x,y) texelFetch(uSrc,clamp(b+ivec2(x,y),ivec2(0),m),0)
void est(float w,float a,float b,float c,float d,float e){float dc=d-c,cb=c-b,lx=max(abs(dc),abs(cb)),dx=d-b;dir.x+=dx*w;lx=clamp(abs(dx)/max(lx,1e-4),0.,1.);len+=lx*lx*w;float ec=e-c,ca=c-a,ly=max(abs(ec),abs(ca)),dy=e-a;dir.y+=dy*w;ly=clamp(abs(dy)/max(ly,1e-4),0.,1.);len+=ly*ly*w;}
vec3 aC=vec3(0.);float aW=0.;
void tap(vec2 o,vec2 d,vec2 l,float lb,float cl,vec3 c){vec2 v=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*l;float q=min(dot(v,v),cl),B=.4*q-1.,A=lb*q-1.;B*=B;A*=A;B=1.5625*B-.5625;float w=B*A;aC+=c*w;aW+=w;}
void main(){vec2 pp=vUv*uSz-.5,fp=floor(pp),f=pp-fp;ivec2 b=ivec2(fp),m=ivec2(uSz)-1;
  vec4 b0=T(0,-1),c0=T(1,-1),e0=T(-1,0),f0=T(0,0),g0=T(1,0),h0=T(2,0),i0=T(-1,1),j0=T(0,1),k0=T(1,1),l0=T(2,1),n0=T(0,2),o0=T(1,2);
  est((1.-f.x)*(1.-f.y),b0.a,e0.a,f0.a,g0.a,j0.a);est(f.x*(1.-f.y),c0.a,f0.a,g0.a,h0.a,k0.a);est((1.-f.x)*f.y,f0.a,i0.a,j0.a,k0.a,n0.a);est(f.x*f.y,g0.a,j0.a,k0.a,l0.a,o0.a);
  float r=dot(dir,dir);dir=r<3e-5?vec2(1.,0.):dir/sqrt(r);len=len*.5;len*=len;float st=1./max(abs(dir.x),abs(dir.y));vec2 l2=vec2(1.+(st-1.)*len,1.-.5*len);float lb=.5+(.21-.5)*len,cl=1./lb;
  tap(vec2(0,-1)-f,dir,l2,lb,cl,b0.rgb);tap(vec2(1,-1)-f,dir,l2,lb,cl,c0.rgb);tap(vec2(-1,1)-f,dir,l2,lb,cl,i0.rgb);tap(vec2(0,1)-f,dir,l2,lb,cl,j0.rgb);tap(-f,dir,l2,lb,cl,f0.rgb);tap(vec2(-1,0)-f,dir,l2,lb,cl,e0.rgb);
  tap(vec2(1,1)-f,dir,l2,lb,cl,k0.rgb);tap(vec2(2,1)-f,dir,l2,lb,cl,l0.rgb);tap(vec2(2,0)-f,dir,l2,lb,cl,h0.rgb);tap(vec2(1,0)-f,dir,l2,lb,cl,g0.rgb);tap(vec2(1,2)-f,dir,l2,lb,cl,o0.rgb);tap(vec2(0,2)-f,dir,l2,lb,cl,n0.rgb);
  vec3 lo=min(min(f0.rgb,g0.rgb),min(j0.rgb,k0.rgb)),hi=max(max(f0.rgb,g0.rgb),max(j0.rgb,k0.rgb)),c=clamp(aC/aW,lo,hi);
  c=clamp(c+(c-(f0.rgb+g0.rgb+j0.rgb+k0.rgb+b0.rgb+n0.rgb+e0.rgb+h0.rgb)*.125)*.12,lo,hi); // a touch of sharpening that can't ring
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);}`;

GLSL.mergeFS = `precision highp float;varying vec2 vUv;uniform sampler2D uCol,uFog,uDepth;uniform vec2 uFogPx;uniform float uFogOn;
vec3 ok(vec3 c){uvec3 b=floatBitsToUint(c)&2139095040u;return b.x==2139095040u||b.y==2139095040u||b.z==2139095040u?vec3(0.):c;}
float lin(float z){return 1./(1.0001-z);}
void main(){vec3 c=ok(texture2D(uCol,vUv).rgb);
  if(uFogOn>.5){float z=lin(texture2D(uDepth,vUv).r);vec2 p=vUv/uFogPx-.5,b=floor(p),f=p-b;vec4 s=vec4(0.);float w=0.;
    for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1),q=(b+o+.5)*uFogPx;float zz=lin(texture2D(uDepth,q).r);
      vec2 m=mix(1.-f,f,o);float k=(m.x*m.y+.002)/(1e-4+abs(z-zz)/z);s+=texture2D(uFog,q)*k;w+=k;}
    s/=w;if(ok(s.rgb)==s.rgb&&s.a>=0.&&s.a<=1.01)c=c*s.a+s.rgb;}
  gl_FragColor=vec4(min(ok(c),vec3(60.)),1.);}`;

// ---------- modelled facade parts ----------
GLSL.trimVS = `attribute vec3 aPos,aSize,aNr,aCol;attribute vec2 aPb;varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec2 vP;uniform vec3 uEye;
void main(){float d=distance(aPos,uEye),big=max(aSize.x,aSize.y)*min(max(aSize.y,aSize.z),1.),L0=max(aSize.x,max(aSize.y,aSize.z))<1.9?68.:150.,k=1.-smoothstep(L0,L0*1.27,d-big*4.);
  vec3 s=aSize*vec3(1.,1.,k);vec3 p=position*s;float c=cos(aNr.z),n=sin(aNr.z);p.xy=mat2(c,n,-n,c)*p.xy;p.z-=(aSize.z-s.z)*.5;
  vec3 N=vec3(aNr.x,0.,aNr.y),T=vec3(aNr.y,0.,-aNr.x);vec3 q=normal;q.xy=mat2(c,n,-n,c)*q.xy;
  vW=aPos+T*p.x+vec3(0,1,0)*p.y+N*p.z;vNo=T*q.x+vec3(0,1,0)*q.y+N*q.z;vC=aCol;vP=vec2(aPb.x>1.5?aPb.x-2.:aPb.x,aPb.y);
  gl_Position=k<.01||(aPb.x>1.5&&normal.z<-.5)?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`;
GLSL.trimFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec2 vP;uniform sampler2D uConc;
void main(){cut62(vW);vec3 N=normalize(vNo),G=N,V=normalize(cameraPosition-vW),an=abs(N);vec2 q=an.y>.6?vW.xz:an.x>an.z?vW.zy:vW.xy;
  vec3 T=an.y>.6||an.x<=an.z?vec3(1,0,0):vec3(0,0,1),B=an.y>.6?vec3(0,0,1):vec3(0,1,0);
  vec4 d=texture2D(uConc,q*mix(vec2(.31),vec2(.9,.05),vP.y));float g=ns(q*.05).r;
  N=bump(N,T,B,d.rg*2.-1.,mix(.6,.2,vP.y));vec3 alb=vC*(.7+.55*g);
  alb=mix(alb,vec3(.16,.33,.27),vP.y*step(.6,vC.r)*step(vC.b,.5)*smoothstep(.5,.75,g)*.8); // verdigris on copper
  float r0=vP.x*(.65+.5*d.b);slope(vW,G,1.,alb,r0);float sn=uSnow*smoothstep(.4,.8,vNo.y);alb=mix(alb,vec3(.87,.9,.97),sn);float mt=vP.y*(1.-sn);
  float ro=mix(r0,.6,sn);ro=mix(ro,ro*.5,uWet*.7*(1.-sn));
  float ao=mix(1.,.45,step(vNo.y,-.5))*mix(.6,1.,1.-exp(-vW.y*.12))*mix(1.,d.a,.6);
  gl_FragColor=vec4(finish(light(vW,N,G,V,alb,ro,mt,ao,0.,.3),vW),1.);}`;

// ---------- instanced grass and wild flowers ----------
GLSL.grassVS = `uniform sampler2D uFlr;attribute vec4 aR;uniform vec2 uWindD;uniform float uTime,uWind;uniform vec3 uEye;uniform sampler2D uAoMap,uNoise;
varying vec3 vW;varying vec3 vNo;varying float vT;varying vec4 vRr;varying float vFl;
void main(){const float B=52.;vec2 p=aR.xy*B;p=mod(p-uEye.xz,B)-B*.5+uEye.xz;
  vec2 l=abs(mod(p+32.,64.)-32.);float e=max(l.x,l.y),d=distance(vec3(p.x,0.,p.y),uEye);
  float ok=step(18.1,e)*step(e,23.7)*step(.5,texture2D(uAoMap,p/800.+.5).g)*smoothstep(27.,19.,d);{float k=floor(texelFetch(uFlr,ivec2(clamp(floor((p+392.)/16.),0.,63.)),0).r*255.+.5);ok*=step(k,.5)+step(abs(k-3.),.5);}
  float n=texture2D(uNoise,p*.03).r,h=(.2+.42*aR.z*n*1.6)*ok;vFl=step(.93,aR.w)*step(.42,n);h*=1.+vFl*.55;
  float a=aR.w*40.,c=cos(a),s=sin(a);vec3 q=position;vT=q.y;q.xz=mat2(c,s,-s,c)*q.xz;
  if(vFl>.5&&q.y>.8)q.xz*=2.6;
  float w=(texture2D(uNoise,p*.012-uTime*.03*uWindD).g-.36)*1.5*(.45+.45*min(uWind,2.));
  vec2 aw=p-uEye.xz;float push=smoothstep(1.4,.2,length(aw))*step(uEye.y,2.6);
  vec3 o=vec3(p.x,0.,p.y)+vec3(q.x,q.y*h,q.z);o.xz+=(uWindD*w*.55+normalize(aw+.001)*push*1.3+vec2(c,s)*.25)*q.y*q.y*h;
  o.y-=abs(w)*q.y*h*.2;vW=o;vNo=normalize(vec3(c*.55,1.,s*.55));vRr=aR;
  gl_Position=ok<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(o,1.);}`;
GLSL.grassFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying float vT;varying vec4 vRr;varying float vFl;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);
  vec3 alb=mix(vec3(.035,.075,.015),mix(vec3(.13,.25,.045),vec3(.27,.29,.08),vRr.z*vRr.z),vT);
  vec3 fl=vRr.z<.33?vec3(.85,.8,.72):vRr.z<.66?vec3(.8,.3,.05):vec3(.42,.16,.62);alb=mix(alb,fl,vFl*step(.8,vT));
  alb=mix(alb,vec3(.86,.9,.95),uSnow*smoothstep(.25,.9,vT));
  gl_FragColor=vec4(light(vW,N,vec3(0,1,0),V,alb,.6,0.,.3+.7*vT,1.,.08),1.);}`;

// ---------- velocity: where each pixel was one frame ago ----------
GLSL.camVelFS = `precision highp float;varying vec2 vUv;uniform sampler2D uDepth;uniform mat4 uRe;uniform float uK;
void main(){vec3 n=vec3(vUv,min(texture2D(uDepth,vUv).r,.99999))*2.-1.;vec4 p=uRe*vec4(n,1.);gl_FragColor=vec4((n.xy-p.xy/p.w)*.5*uK,0.,1.);}`;
GLSL.velVS = `uniform float uVmK,uBst;uniform mat4 uCur,uPrv,uPM;varying vec4 vA,vB;
#ifdef USE_INSTANCING
attribute mat4 aPrev;
#endif
void main(){vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  vec4 c9=modelMatrix*instanceMatrix*p,o9=modelMatrix*aPrev*p,d9=o9-c9;float l9=length(d9.xyz)*uBst;vA=uCur*c9;vB=uPrv*(c9+d9*(1.+.35*smoothstep(8.,26.,l9)));
  #else
  vA=uCur*modelMatrix*p;vB=uPrv*uPM*p;
  #ifndef VIEWMODEL
  vec4 c9=modelMatrix*p,d9=uPM*p-c9;vB=uPrv*(c9+d9*(1.+.35*smoothstep(8.,26.,length(d9.xyz)*uBst)));
  #endif
  #endif
  gl_Position=vA;
  #ifdef VIEWMODEL
  gl_Position.xy*=uVmK;gl_Position.z=(gl_Position.z+gl_Position.w)*.05-gl_Position.w;
  #endif
}`;
GLSL.velFS = `precision highp float;varying vec4 vA,vB;uniform sampler2D uDepth;uniform vec2 uVPx;uniform float uK,uBias,uStill;
void main(){
  #if !defined(VIEWMODEL)&&!defined(NODISC)
  if(gl_FragCoord.z>texture2D(uDepth,gl_FragCoord.xy*uVPx).r+.00003+uBias+fwidth(gl_FragCoord.z)*1.5)discard;
  #endif
  gl_FragColor=vec4((vA.xy/vA.w-vB.xy/max(vB.w,.01))*.5*uK*uStill,1.,1.);}`;
GLSL.tileFS = `precision highp float;varying vec2 vUv;uniform sampler2D uSrc;uniform vec2 uPx,uTile,uLim;uniform float uNear;
void main(){vec2 m=vec2(0.);float b=0.;
  if(uNear<.5){for(int y=0;y<8;y++)for(int x=0;x<8;x++){vec2 v=texture2D(uSrc,vUv+((vec2(x,y)+.5)/8.-.5)*uTile).rg*uLim;float l=dot(v,v);if(l>b){b=l;m=v;}}
    float l=sqrt(b);m*=min(1.,1./max(l,1e-6));m/=uLim;}
  else for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 v=texture2D(uSrc,vUv+vec2(x,y)*uPx).rg;float l=dot(v*uLim,v*uLim);if(l>b){b=l;m=v;}}
  gl_FragColor=vec4(m,0.,1.);}`;
// Gather along the fastest nearby motion; each sample only counts if its own speed or depth says it could smear here
GLSL.blurFS = `precision highp float;varying vec2 vUv;uniform sampler2D uCol,uVel,uMax,uDepth;uniform vec2 uRes;uniform float uTaps;
float lin(float z){return 1./(1.00006-z);}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float soft(float a,float b){return clamp(1.-(a-b)/(.06*min(a,b)),0.,1.);}
void main(){vec3 c0=texture2D(uCol,vUv).rgb;float j=ign(gl_FragCoord.xy)-.5;
  vec2 m=texture2D(uMax,vUv+(vec2(j,ign(gl_FragCoord.yx+7.))-vec2(0.,.5))*.012).rg;float lm=length(m*uRes);
  if(!(lm>=1.&&lm<4e3)){gl_FragColor=vec4(c0,1.);return;}
  float z=lin(texture2D(uDepth,vUv).r),lv=min(length(texture2D(uVel,vUv).rg*uRes),lm),w=1./max(lv,1.);vec3 s=c0*w;
  for(int i=0;i<15;i++){if(float(i)>=uTaps)break;float t=mix(-.5,.5,(float(i)+.5+j)/uTaps);vec2 q=vUv+m*t;
    float d=abs(t)*lm,zz=lin(texture2D(uDepth,q).r),l=min(length(texture2D(uVel,q).rg*uRes),lm),hf=max(l*.5,.6),hc=max(lv*.5,.6);
    float a=soft(zz,z)*clamp(1.-d/hf,0.,1.)+soft(z,zz)*clamp(1.-d/hc,0.,1.)+(1.-smoothstep(.95*hf,1.05*hf,d))*(1.-smoothstep(.95*hc,1.05*hc,d))*2.;
    a/=max(l,1.);w+=a;s+=texture2D(uCol,q).rgb*a;}
  gl_FragColor=vec4(s/w,1.);}`;

// ---------- car paint: metallic base, embedded flakes, polished clear coat ----------
GLSL.carVS = `attribute vec3 aCol;attribute vec4 aMat;attribute vec4 aDmg;attribute vec4 aCst;uniform sampler2D uRig;attribute vec4 aI0,aI1,aI2;attribute float aPart;uniform sampler2D uNoise;varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec4 vM;varying vec3 vO;varying vec4 vDg;varying vec4 vPn;varying float vCt;
uniform sampler2D uBdy;uniform float uBdN;varying vec3 vP8;varying vec4 vL9;const vec4 LP9[6]=vec4[6](vec4(.66,.82,.6,0.),vec4(.67,.8,.6,.55),vec4(.88,.9,.64,1.),vec4(.9,1.05,.72,1.2),vec4(.93,.92,.66,1.),vec4(.585,.8,.62,0.));
vec4 pt88(float t){int i=int((t>5.5?0.:t)*uBdN+normal.x+.5);return texelFetch(uBdy,ivec2(i&2047,i>>11),0);}
vec3 on88(float w){vec2 e=vec2(floor(w/2048.),mod(w,2048.))/2047.*2.-1.;vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);return normalize(n);}
void main(){float ty=floor(aCst.y*.5+.01),brn=aCst.y-ty*2.;
#ifndef GLASS
if(aPart>10.5&&aPart<11.5&&aCst.z>262143.){gl_Position=vec4(2.,2.,2.,1.);return;}
#endif
if(aPart>.5&&mod(floor(aCst.z/exp2(aPart)+.0001),2.)>.5){gl_Position=vec4(2.,2.,2.,1.);return;} // this piece has been torn off
  {float g=floor(aMat.w*10.+.5);if(aPart>10.5&&aPart<11.5&&g>.5&&mod(floor(aCst.z/exp2(12.+g)+.0001),2.)>.5){gl_Position=vec4(2.,2.,2.,1.);return;}} // this window has been shot out
  vec4 b8=pt88(ty);vec3 nB8=on88(pt88(0.).w),p=b8.xyz,n=on88(b8.w);vO=position;vP8=p;{int i9=int((ty>5.5?0.:ty)+.5);float k9=i9==0?.93:i9==1?.92:i9==2?1.05:i9==3?.97:i9==4?1.08:.93;vL9=LP9[i9];vL9.xy/=k9;}ivec2 rw=ivec2(0,int(aCst.w+.5));vec4 r0=texelFetch(uRig,rw,0),r1=texelFetch(uRig,rw+ivec2(1,0),0),r2=texelFetch(uRig,rw+ivec2(2,0),0);vCt=aPart<.5?(nB8.y>.8&&abs(position.x)<.95?1.:.3):0.;bool pnt=aMat.w<-.5,cab=(aPart>10.5&&aPart<11.5)||(pnt?p.y>1.3:(p.y>.8&&abs(p.z)<1.5&&aPart<.5)); // each side crumples on its own: front, back, right, left, roof
  bool whl=aPart>6.5&&aPart<10.5;float zz=whl?sign(position.z)*1.35:position.z,ez=1.-smoothstep(1.,2.1,abs(p.z))*.7,F=aDmg.x,Rr=aDmg.y,kf=smoothstep(.5,1.1,zz)*F,kb=smoothstep(.75,1.3,-zz)*Rr,kr=smoothstep(.15,.95,p.x)*aDmg.z*ez,kl=smoothstep(.15,.95,-p.x)*aDmg.w*ez,kt=smoothstep(.9,1.42,p.y)*aCst.x;
  if(zz>.5)p.z-=(zz-.5)*.6*F;if(zz<-.75)p.z-=(zz+.75)*.62*Rr;float loc=0.;
  if(!whl){p.x+=(kl-kr)*.4;p.y-=kt*.5;
    vec4 I[3];I[0]=aI0;I[1]=aI1;I[2]=aI2;for(int k=0;k<3;k++){if(I[k].z<.01)continue;float r=.42+I[k].z*.8;vec3 q=vec3(vO.x-I[k].x,(vO.y-.7)*.6,vO.z-I[k].y);float w=exp(-dot(q,q)/(r*r));p.xz+=vec2(sin(I[k].w),cos(I[k].w))*I[k].z*w;p.y+=sin(length(q)*17.)*w*I[k].z*.13*smoothstep(.45,.8,vO.y);loc=max(loc,w*I[k].z*1.9);}
    float fold=(abs(fract(vO.z*2.3+vO.x*.35)*2.-1.)-.5)*2.,fd=kf+kb;p.y+=fold*fd*.12*smoothstep(.5,.85,vO.y);p.x+=fold*fd*.09*sign(vO.x)*smoothstep(.55,.9,abs(vO.x));
    if(aPart>.5&&aPart<1.5)p.y+=sin(clamp((vO.z-.45)/1.6,0.,1.)*3.1416)*smoothstep(.15,.8,F)*.42;if(aPart>1.5&&aPart<2.5)p.y+=smoothstep(.75,2.1,-vO.z)*smoothstep(.15,.8,Rr)*.3;}
  float d=min(max(max(max(kf,kb),max(kr,kl)),max(kt,loc)),1.);
  if(d>.01&&!whl){vec3 r=textureLod(uNoise,vO.xz*.13+vO.y*.09+aCst.x*.1,0.).rga-.5;float w=step(aPart,6.5)+step(10.5,aPart);p+=r*d*.36*smoothstep(.35,.6,vO.y)*w;n=normalize(n+r*d*1.6*w);}else if(whl)d=0.;
  vDg=vec4(d,ty,r2.z,brn);mat4 m=modelMatrix*instanceMatrix;vec3 sc=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
  if(whl){vec3 h=vec3(sign(position.x)*.802,.36,sign(position.z)*1.36),k=position-h;n=nB8;float ca=cos(r0.x),sa=sin(r0.x);k.yz=vec2(k.y*ca-k.z*sa,k.y*sa+k.z*ca);n.yz=vec2(n.y*ca-n.z*sa,n.y*sa+n.z*ca);
    float sq=clamp(.014-r2.w*.2,.008,.055),lo=smoothstep(-.27,-.366,k.y);if(k.y<-.366+sq){k.y=-.366+sq;}k.x+=sign(position.x)*lo*sq*.55*sign(k.x*position.x);k.z*=1.+lo*sq*.8;
    if(h.z>0.){float cs=cos(r0.y),ss=sin(r0.y);k.xz=vec2(k.x*cs+k.z*ss,-k.x*ss+k.z*cs);n.xz=vec2(n.x*cs+n.z*ss,-n.x*ss+n.z*cs);}
    k.y+=h.z>0.?(h.x>0.?r1.x:r1.y):(h.x>0.?r1.z:r1.w);p=h+k;vec3 c=vec3(position.x,.36,sign(position.z)*1.36);vec3 q=p-c;q.z*=sc.y/sc.z;p=c+q;}else{float dg=floor(aMat.w*10.+.5),dl=(aPart>2.5&&aPart<3.5)||(aPart>10.5&&aPart<11.5&&dg>2.5&&dg<3.5)?r2.x:(aPart>3.5&&aPart<4.5)||(aPart>10.5&&aPart<11.5&&dg>4.5&&dg<5.5)?-r2.y:0.;
    if(dl!=0.){vec3 h=vec3(sign(vO.x)*.93,0.,.8);vec3 k=p-h;float cs=cos(dl),ss=sin(dl);k.xz=vec2(k.x*cs-k.z*ss,k.x*ss+k.z*cs);n.xz=vec2(n.x*cs-n.z*ss,n.x*ss+n.z*cs);p=h+k;}
    p.y+=r2.w-.7;float cp=cos(-r0.w),sp=sin(-r0.w),cr=cos(r0.z),sr=sin(r0.z);p.xy=vec2(p.x*cr-p.y*sr,p.x*sr+p.y*cr);n.xy=vec2(n.x*cr-n.y*sr,n.x*sr+n.y*cr);p.yz=vec2(p.y*cp-p.z*sp,p.y*sp+p.z*cp);n.yz=vec2(n.y*cp-n.z*sp,n.y*sp+n.z*cp);p.y+=.7;}n/=sc*sc;
  #ifdef USE_INSTANCING_COLOR
  vPn=vec4(instanceColor,ty>2.5&&ty<3.5?1.:0.);
  #else
  vPn=vec4(0.);
  #endif
  vec4 w=m*vec4(p,1.);vW=w.xyz;vNo=normalize(mat3(m)*n);vC=aCol;vM=aMat;vP8.z=(abs(vP8.z)-1.36)*sc.z/sc.y;
  #ifdef USE_INSTANCING_COLOR
  if(aMat.w<-.5)vC*=instanceColor;
  #endif
  gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.carFS = GLSL.common + `varying vec3 vW;varying vec3 vNo;varying vec3 vC;varying vec4 vM;varying vec3 vO;varying vec4 vDg;varying vec4 vPn;varying float vCt;varying vec3 vP8;varying vec4 vL9;uniform float fxCoat;
void main(){if(vCt>.5&&abs(vO.x)<.79&&vO.z>-1.12&&vO.z<.8&&((vO.y>.93&&vO.y<1.13)||(vO.y>.72&&vO.y<.81)))discard;vec4 M6=vM,D6=vDg;vec3 C6=vC;bool pn6=vPn.w>.5&&M6.w>.05&&vO.y>.79&&vO.z<-.42&&!(vO.z<-1.12&&abs(vO.x)<.46&&vO.y>.98&&vO.y<1.32);if(pn6){C6=vPn.rgb;M6=vec4(.3,.5,0.,-1.);}if((M6.w<-.5||(vCt>.2&&vCt<.4))&&abs(vO.x)>.7&&length(vP8.zy-vec2(0.,.372))<.412)discard;float lm9=9.,u9=0.,v9=0.;if(M6.w<-.5&&!pn6){float ax=abs(vP8.x),az=vP8.z+1.36;if(vO.z>0.){u9=ax-vL9.z;v9=vP8.y-vL9.x-u9*.16;float h=mix(.026,.062,smoothstep(-.2,.08,u9))*smoothstep(1.72,2.02,az);lm9=max(abs(v9)-h,-.2-u9);if(az<1.7)lm9=9.;}
    else{float tl=vL9.w;v9=vP8.y-vL9.y;u9=ax-(tl>.8?.8:.6);float h=mix(.045,.13,sat(tl))*smoothstep(1.78,1.98,az);lm9=max(abs(v9)-h,(tl>.8?-.075:-.24)-u9);if(az<1.76)lm9=9.;}
    if(vO.z<0.&&az>2.1&&ax<.6&&abs(vP8.y-vL9.y)<.0125){lm9=abs(vP8.y-vL9.y)-.0125;}
    if(vO.z<0.&&ax>.6&&abs(az-1.81)<.12){float f=length(vec2(az-1.81,vP8.y-.775));if(abs(f-.088)<.0035){C6=vec3(.012);M6=vec4(.8,0.,0.,0.);}else if(length(vec2(az-1.81+.055,vP8.y-.775))<.008){C6=vec3(.62,.05,.03);}}
    if(lm9<0.){C6=vO.z>0.?vec3(1.):vec3(1.,.05,.04);M6=vec4(.1,.5,-7.,0.);}else if(lm9<.007){C6=vec3(.012);M6=vec4(.6,0.,0.,0.);}}
  vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);float d=D6.x,burnt=D6.w;if(d>.03){vec3 fN=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fN,V)<0.)fN=-fN;if(dot(fN,N)>-.2||d>.3)N=normalize(mix(N,fN,smoothstep(.03,.2,d)*.7));}vec3 G=N;float nv=max(dot(N,V),.001);vec3 alb=C6;float e=M6.z;if(e<0.)e=-e*(.15+.85*uNight);e*=step(d,.62);if(C6.r>.9&&C6.g<.1&&M6.w>-.5&&D6.z>1.)e=max(e,13.);
  float rust8=0.;bool lens=lm9<0.;if(lens){float rb=smoothstep(.12,.42,abs(fract((abs(vO.z)>2.1?vP8.x:vP8.z)*30.)-.5)),rd=step(C6.g,.3),r1=length(vec2(u9+.045,v9)*vec2(1.,1.1)),r2=length(vec2(u9-.065,v9)*vec2(1.,1.1)),hs=smoothstep(.027,.02,r1)+smoothstep(.027,.02,r2),rg=smoothstep(.006,.002,abs(min(r1,r2)-.032)),dr=smoothstep(.0085,.005,abs(lm9+.011));if(rd<.5){alb=mix(vec3(.03,.032,.036)*(.6+.6*rb),vec3(.5,.52,.55),max(rg,hs*.6));e*=.05+1.1*hs*(.35+.65*uNight)+.55*dr+.06*uNight;M6.x=mix(.35,.08,max(rg,hs));M6.y=.8;}else{alb=mix(vec3(.2,.004,.004),vec3(.45,.02,.015),rb);e*=D6.z>1.?1.:.2+.5*uNight;e*=.3+.35*rb+.9*dr;M6.x=.1;M6.y=.1;}}if(abs(M6.x-.88)<.004&&M6.w>-.5&&C6.r<.03){vec2 k8=vec2(abs(vO.z)-1.36,vO.y-.36);float R8=length(k8),a8=atan(k8.y,k8.x)*sign(vO.z),x8=abs(vO.x)-.802,fd=1.-smoothstep(14.,38.,distance(cameraPosition,vW));if(R8>.349){float u=a8*11.46,c1=smoothstep(.004,.009,abs(abs(x8)-.03)),lug=abs(fract(u+abs(x8)*9.)-.5),sh8=step(.03,abs(x8)),g8=min(c1,mix(smoothstep(.02,.06,abs(fract(u*2.+x8*7.)-.5)),smoothstep(.05,.12,lug),sh8));alb*=mix(1.,mix(.12,1.9,g8),fd);}else{float rg=abs(fract(R8*62.)-.5);alb*=1.+fd*(.9*step(.44,rg)+.8*step(.318,R8)*step(R8,.334)*step(.45,hash(floor(vec2(a8*14.,3.)))));}}float sn=uSnow*smoothstep(.5,.85,N.y)*(1.-burnt);vec3 c;
  if(M6.w<-.5){float scr=smoothstep(.62,.7,ns(vO.xz*.35+vO.y*.21).a+d*.32-.08)*step(.04,d);float dirt=smoothstep(.75,.4,vO.y)*ns(vO.zy*.3).r;
    {float rs8=fract(D6.z)*2.4,low=smoothstep(.85,.3,vO.y),ed=smoothstep(.47,.415,length(vP8.zy-vec2(0.,.372))),nr=ns(vO.zy*.9+vO.x*.3).r*.6+ns(vO.xz*2.7+vO.y).a*.4,ru=smoothstep(.0,.16,nr-(1.02-rs8*(.42+.4*low+.45*ed)));rust8=ru;vec3 rc=mix(vec3(.075,.026,.012),vec3(.17,.06,.02),ns(vO.xy*3.1+vO.z).b);alb=mix(alb,rc,ru);float cp=step(.86-.25*rs8,ns(vO.xz*5.+vO.y*3.7).a)*step(.55,ns(vO.zy*1.3).g)*smoothstep(.9,.35,vO.y);alb=mix(alb,vec3(.3,.3,.31),cp*.75*(1.-ru));}alb=mix(alb,vec3(.2),scr*.8);alb=mix(alb,vec3(.09,.08,.07),dirt*.7);alb=mix(alb,vec3(.018),burnt);alb=mix(alb,vec3(.86),sn);
    if(fxCoat<.5||burnt>.5||uReflPass>.5)c=light(vW,N,G,V,alb,mix(.35,.85,burnt),.2,.9,0.,.4);
    else{ // flakes: tiny mirrors frozen at random tilts under the lacquer
      float px=length(fwidth(vO));vec3 q=vO*230.,id=floor(q);vec3 fr=vec3(hash(id.xy+id.z*17.),hash(id.yz+id.x*31.),hash(id.zx+id.y*13.))-.5;float vis=smoothstep(.012,.002,px)*(1.-max(scr,dirt));
      vec3 Nf=normalize(N+fr*.95*vis+.0*V),L=uKeyDir,H=normalize(L+V);float sh=shadow(vW,G),nl=max(dot(N,L),0.);
      vec3 pe=alb+dot(alb,vec3(.33))*vec3(.35,-.05,.4)*pow(1.-nv,2.2);vec3 flop=pe*mix(1.3,.5,pow(1.-nv,1.4));
      {float wz=max(fwidth(vO.z)*.7,.004),wy=max(fwidth(vO.y)*.7,.004),wx=max(fwidth(vO.x)*.7,.004),w=wz,sd=step(.55,abs(N.x)),tp=step(.5,N.y),ln=0.;ln=max(ln,sd*step(vO.y,1.03)*step(.3,vO.y)*(1.-smoothstep(w,w*1.8,min(abs(vO.z-.79),abs(vO.z+.44)))));ln=max(ln,sd*step(vO.z,.79)*step(-.44,vO.z)*(1.-smoothstep(wy,wy*1.8,abs(vO.y-.3))));ln=max(ln,tp*step(.93,vO.z)*step(vO.z,2.12)*(1.-smoothstep(wx,wx*1.8,abs(abs(vO.x)-.7+.05*(vO.z-.9)))));ln=max(ln,tp*step(abs(vO.x),.7)*(1.-smoothstep(w,w*1.8,abs(vO.z+1.72))));flop*=1.-ln*.8;float ar=length(vP8.zy-vec2(0.,.372));flop*=mix(1.,.55,step(.5,abs(N.x))*(1.-smoothstep(.418,.43,ar)));} // metallic paint darkens as it turns away
      flop=mix(flop,alb,rust8);c=light(vW,N,G,V,flop,mix(mix(.42,.6,scr),.95,rust8),mix(.72,.3,scr)*(1.-rust8),.9,0.,0.);vis*=1.-rust8;
      float sp=pow(max(dot(Nf,H),0.),260.)*step(.45,hash(id.xz+id.y*7.));c+=(alb*.5+.5)*uKeyCol*sp*sh*nl*4.*vis;c+=(alb*.6+.3)*vis*pow(max(dot(Nf,V),0.),90.)*(uSkyHor*.22+lamps(vW,N)*.6)*step(.7,hash(id.xy*1.3+id.z));
      vec3 Nc=normalize(N+(ns(vO.xz*.6).rga-.5)*.02);float F=(.04+.96*pow(1.-max(dot(Nc,V),0.),5.))*(1.-scr*.8)*(1.-sn)*(1.-rust8);vec3 Rc=reflect(-V,Nc);
      c=c*(1.-F)+envr(Rc,.015,vW)*F*1.15+uKeyCol*min(ggx(Nc,H,.045),90.)*.045*sh*nl*(1.-scr);}
  }else{alb=mix(alb,vec3(.02),burnt);c=light(vW,N,G,V,mix(alb,vec3(.86),sn*.7),mix(M6.x,.8,burnt),M6.y,.85,0.,.3);if(lens){float Fl=.05+.95*pow(1.-nv,5.);c=c*(1.-Fl)+envr(reflect(-V,N),.02,vW)*(Fl*1.3+.05)+uKeyCol*pow(max(dot(N,normalize(uKeyDir+V)),0.),500.)*3.;}}
  if(e>5.&&fxCoat>-1.){float fv=max(dot(normalize(vNo),V),0.),di=distance(cameraPosition,vW);e*=mix(.3,1.15,pow(fv,1.5))*mix(.75,1.5,smoothstep(8.,70.,di));}c+=C6*e*step(-.5,M6.w);c+=vec3(2.6,.6,.08)*burnt*D6.w*pow(ns(vO.xz*.3+uTime*.05).r,5.)*3.*step(burnt,.98);
  float al=1.;
  #ifdef GLASS
  al=mix(.62,1.,pow(1.-nv,1.7));al=pn6?1.:max(al,burnt);
  #endif
  gl_FragColor=vec4(finish(c,vW),al);}`;

// ---------- photogrammetry ----------
GLSL.scanVS = `attribute vec2 aUv;varying vec3 vW,vNo;varying vec2 vU;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(m)*normal);vU=aUv;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.scanFS = GLSL.common + `varying vec3 vW,vNo;varying vec2 vU;uniform sampler2D uSD,uSM;
void main(){vec3 N=normalize(vNo),G=N,V=normalize(cameraPosition-vW);vec3 m=texture2D(uSM,vU).rgb,alb=pow(texture2D(uSD,vU).rgb,vec3(2.2));
  vec3 dp1=dFdx(vW),dp2=dFdy(vW);vec2 d1=dFdx(vU),d2=dFdy(vU);vec3 a=cross(dp2,N),b=cross(N,dp1),T=a*d1.x+b*d2.x,B=a*d1.y+b*d2.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));vec2 s=(m.rg*2.-1.)*fxNormal;
  N=normalize(T*k*s.x-B*k*s.y+N*sqrt(max(1.-dot(s,s),.05)));
  float sn=uSnow*smoothstep(.35,.7,N.y);alb=mix(alb*(1.-.4*uWet),vec3(.86,.9,.96),sn);
  gl_FragColor=vec4(finish(light(vW,N,G,V,alb,mix(m.b,m.b*.45,uWet)+sn*.2,0.,mix(.45,1.,smoothstep(-.05,.7,vW.y)),sn*.3,.15),vW),1.);}`;

// ---------- displacement-mapped boulders: a smooth ball until the height map moves its vertices ----------
GLSL.rockVS = `varying vec3 vW,vNo;varying float vH;uniform sampler2D uNoise;uniform float fxDisp;
float hh(vec3 p,float s){vec3 w=pow(abs(p),vec3(4.));w/=w.x+w.y+w.z;vec4 a=textureLod(uNoise,p.zy*.16+s,1.),b=textureLod(uNoise,p.xz*.16+s,1.),c=textureLod(uNoise,p.xy*.16+s,1.);vec4 t=a*w.x+b*w.y+c*w.z;
  float r=1.-abs(t.r*2.-1.);return (t.r*.62+t.g*.2+pow(r,2.)*.34+t.b*.05+t.a*.09)*fxDisp+.55*(1.-fxDisp);}
void main(){float s=fract(instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.27);vec3 n=normalize(position),t=normalize(cross(n,vec3(.31,.9,.2))),b=cross(n,t);const float e=.045,K=.95;
  float h=hh(n,s);vec3 p=n*(.45+K*h),p1=normalize(n+t*e)*(.45+K*hh(normalize(n+t*e),s)),p2=normalize(n+b*e)*(.45+K*hh(normalize(n+b*e),s));vH=h;
  vec3 N=normalize(cross(p1-p,p2-p));if(dot(N,n)<0.)N=-N;vec4 w=instanceMatrix*vec4(p,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*N);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.rockFS = GLSL.common + `varying vec3 vW,vNo;varying float vH;uniform sampler2D uAsph;void main(){vec3 N=normalize(vNo),G=N,V=normalize(cameraPosition-vW),an=abs(N);vec2 q=an.y>.6?vW.xz:an.x>an.z?vW.zy:vW.xy;vec4 d=texture2D(uAsph,q*.6);
  N=normalize(N+vec3(d.r-.5,0.,d.g-.5)*1.1*fxNormal);vec3 alb=mix(vec3(.13,.125,.12),vec3(.33,.31,.28),ns(q*.13).r*1.2-.1);float ms=smoothstep(.35,.8,G.y+ns(q*.2).g-.5);alb=mix(alb,vec3(.06,.1,.025),ms*.8);
  float sn=uSnow*smoothstep(.4,.7,N.y);alb=mix(alb*(1.-.4*uWet),vec3(.86,.9,.96),sn);gl_FragColor=vec4(finish(light(vW,N,G,V,alb,mix(.85,.4,uWet*(1.-ms)),0.,d.a*smoothstep(.3,.75,vH)*.6+.4*d.a,ms*.3,.15),vW),1.);}`;

// ---------- alpha-mapped chain-link ----------
GLSL.fenVS = `varying vec3 vW,vNo;varying vec2 vU;void main(){vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);vU=vec2(length(instanceMatrix[0].xyz)*position.x,position.y*length(instanceMatrix[1].xyz))*1.1;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.fenFS = GLSL.common + `varying vec3 vW,vNo;varying vec2 vU;uniform sampler2D uChain;void main(){vec4 t=texture2D(uChain,vU);float px=max(fwidth(vU).x,fwidth(vU).y)*256.;if(fxAlpha>.5&&t.a<mix(.5,.12+.5*ign(gl_FragCoord.xy),sat(px-1.)))discard;
  vec3 N=normalize(vNo),V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;gl_FragColor=vec4(finish(light(vW,normalize(N+vec3(0.,t.r-.5,0.)*.8),N,V,vec3(.34,.35,.36),.5,1.,.9,0.,.1),vW),1.);}`;
GLSL.fenDepthFS = `varying vec2 vU;uniform sampler2D uChain;uniform float fxAlpha;void main(){if(fxAlpha>.5&&texture2D(uChain,vU).a<.5)discard;vec3 e=fract(gl_FragCoord.z*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}`;

// ---------- particle system: one draw call for sparks, fire, dust, spray, smoke puffs, debris and falling leaves ----------
GLSL.partVS = `attribute vec4 aP,aC;attribute vec4 aV;varying vec2 vQ;varying vec4 vC;varying float vK;
void main(){vec3 p=aP.xyz;float s=aP.w;vK=aV.w;vQ=position.xy*2.;vC=aC;if(vK>5.5&&vK<6.5)s*=smoothstep(.7,3.2,distance(p,cameraPosition));if(s<=.0005){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
  if(vK>.5&&vK<1.5||vK>2.5&&vK<3.5||vK>5.5&&vK<6.5){vec3 V=normalize(cameraPosition-p),d=aV.xyz*.022+U*s*.5;vec3 r=normalize(cross(d,V))*s*.5;p+=d*position.y+r*vQ.x;}
  else if(vK>7.5){vec3 d=aV.xyz,V=normalize(cameraPosition-p),r=cross(d,V);float l=length(r);r=l>.05?r/l:R;p+=d*(position.y+.5)*s+r*vQ.x*s*mix(.055,.15,min(l,1.));} // flame: starts at the muzzle, runs forward
  else{float a=aV.x,c=cos(a),n=sin(a);vec2 q=mat2(c,n,-n,c)*position.xy;if(vK>3.5)q.x*=.35+.65*abs(cos(aV.y));p+=(R*q.x+U*q.y)*s;}
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.partFS = `precision highp float;uniform float uSd72;vec3 bb72(float t){float K=mix(8.,27.,clamp(t,0.,1.));vec3 c=vec3(1.,clamp(.39*log(K)-.632,0.,1.),K<19.?0.:clamp(.543*log(K-10.)-1.196,0.,1.));float e=K/27.;return pow(c,vec3(2.2))*e*e*e*(.35+2.1*e);}varying vec2 vQ;varying vec4 vC;varying float vK;uniform sampler2D uNoise,uLeaf;uniform vec3 uKeyCol,uSkyHor,uSkyTop;uniform float uNight;
void main(){float r=length(vQ),a;vec3 c=vC.rgb;vec3 am=uKeyCol*.35+uSkyHor*.4+uSkyTop*.3;
  if(vK<.5){float n0=texture2D(uNoise,vQ*.12+vC.r).r,n1=texture2D(uNoise,vQ*.3+vC.r*3.+vC.a*.4).g,dn=smoothstep(1.,.05,r+(n0-.5)*1.1+(n1-.5)*.45);a=dn*vC.a*mix(.4,1.25,clamp(uSd72*.6,0.,1.))*step(.02,uSd72);a=min(a,.96);float lt=clamp(.72+.42*vQ.y*(1.-r*.3)+(n1-.5)*.7,.4,1.35);gl_FragColor=vec4(c*am*lt*a,a);return;}
  if(vK<1.5){a=smoothstep(1.,0.,abs(vQ.x))*smoothstep(1.,.2,abs(vQ.y))*vC.a;gl_FragColor=vec4(c*a*7.,0.);return;}
  if(vK<2.5){a=smoothstep(1.,.0,r+(texture2D(uNoise,vQ*.1+vC.a*.7).g-.5)*1.5)*vC.a;if(c.r>.85&&c.b<.5&&c.g<.95&&c.g>c.b){float q=clamp(a*.75+c.g*.35-.12+(texture2D(uNoise,vQ*.23+vC.a).r-.5)*.5,0.,1.);gl_FragColor=vec4(bb72(q)*a*1.7,a*.6);return;}gl_FragColor=vec4(c*a*2.2,a*.3);return;}
  if(vK<3.5){a=smoothstep(1.,.2,r)*vC.a;gl_FragColor=vec4((am*.75+.05)*a,a*.6);return;}
  if(vK<4.5){vec4 l=texture2D(uLeaf,vec2(.25+vQ.x*.055,.93+vQ.y*.05));float m=1.-smoothstep(.75,1.,abs(vQ.x)*1.7+vQ.y*vQ.y);if(m<.3)discard;gl_FragColor=vec4(c*am*(1.2+.3*l.g),1.);return;}
  if(vK>7.5){float y=vQ.y*.5+.5,n=texture2D(uNoise,vec2(vQ.x*.09+vC.g*3.,y*.16+vC.b*5.)).r-.5,w=(.32+.68*smoothstep(0.,.3,y))*pow(max(1.-y,0.),.55)*(1.+n*.9);a=smoothstep(w,w*.15,abs(vQ.x))*smoothstep(1.,.45,y+n*.5);gl_FragColor=vec4(mix(c,vec3(1.,.93,.78),a*a*(1.-y))*a*3.6,0.);return;}
  if(vK>6.5){float an=atan(vQ.y,vQ.x),sp=pow(abs(cos(an*2.5+vC.a*9.)),7.)*.75+.22,g=smoothstep(sp,.0,r)*1.6+smoothstep(.3,.0,r)*2.;gl_FragColor=vec4(c*g*4.2,0.);return;}
  if(vK>5.5){if(r>.9)discard;gl_FragColor=vec4(c*(am*1.3+.12)+pow(max(1.-r,0.),6.)*am*.25,1.);return;}
  if(max(abs(vQ.x),abs(vQ.y))>.8)discard;gl_FragColor=vec4(c*am,1.);}`;

// ---------- blood on the world: soaked-in splats that rain washes away ----------
GLSL.bloodVS = `attribute vec2 aBl;varying vec2 vU;varying vec2 vB;varying vec3 vW,vNo;void main(){vec4 w=instanceMatrix*vec4(position,1.);vU=position.xy*2.;vB=aBl;vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*vec3(0,0,1));gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z-=.0006*gl_Position.w;}`;
GLSL.bloodFS = GLSL.common + `varying vec2 vU,vB;varying vec3 vW,vNo;void main(){float a=atan(vU.y,vU.x),r=length(vU),n=texture2D(uNoise,vec2(a*.17+vB.x,vB.x*2.7)).r*.8+texture2D(uNoise,vU*.1+vB.x).a*.7-.55;float d=smoothstep(.55+n,.46+n,r);
  vec2 g=vU*2.8+vB.x*9.,i=floor(g);vec4 h=texture2D(uNoise,(i+.5)*.173+vB.x);d=max(d,smoothstep(.32,.22,length(fract(g)-.5+(h.rg-.5)*.9)/max(h.a*2.6-1.3,.01))*step(r,1.));float al=d*vB.y;if(al<.35)discard;
  vec3 N=normalize(vNo),V=normalize(cameraPosition-vW);gl_FragColor=vec4(finish(light(vW,N,N,V,vec3(.062,.0025,.002),.2,0.,1.,0.,0.),vW),1.);}`;
// ---------- light trails ----------
GLSL.trailVS = `attribute vec4 aT;varying vec4 vT;varying float vS;attribute float aE;void main(){vT=aT;vS=aE;gl_Position=aT.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}`;
GLSL.trailFS = `precision highp float;varying vec4 vT;varying float vS;void main(){float e=1.-abs(vS);gl_FragColor=vec4(vT.rgb*vT.w*(e*e*.6+pow(e,8.)*1.6),0.);}`;

GLSL.silFS = `void main(){gl_FragColor=vec4(0.,0.,1.,1.);}`;

// ---------- gunfire ----------
GLSL.tracerVS = `attribute vec3 aA,aB;attribute vec4 aC;varying vec2 vQ;varying vec3 vC;void main(){if(aC.w<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 d=aB-aA,p=mix(aA,aB,position.y+.5);float D=distance(p,cameraPosition);vec3 s=normalize(cross(d+vec3(1e-5),cameraPosition-p));
  p+=s*position.x*2.*(aC.w+D*.0011);vQ=vec2(position.x*2.,position.y+.5);vC=aC.rgb;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.tracerFS = `precision highp float;varying vec2 vQ;varying vec3 vC;void main(){float e=1.-abs(vQ.x),t=vQ.y*vQ.y;gl_FragColor=vec4((vC*e*t*7.+vec3(1.,.95,.85)*pow(e,3.)*smoothstep(.72,1.,vQ.y)*9.),0.);}`;
// bullet holes: a real depth is marched through, so the crater has walls you can look into from the side
GLSL.pitVS = `attribute vec4 aH;varying vec2 vU;varying vec3 vW,vT,vB,vNo;varying vec4 vH;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vU=position.xy*2.;vW=w.xyz;vH=aH;vT=normalize(mat3(m)*vec3(1,0,0));vB=normalize(mat3(m)*vec3(0,1,0));vNo=normalize(mat3(m)*vec3(0,0,1));gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z-=.0006*gl_Position.w;}`;
GLSL.pitFS = GLSL.common + `varying vec2 vU;varying vec3 vW,vT,vB,vNo;varying vec4 vH;
float dig(vec2 q){float s=vH.y,r=length(q);vec4 n=textureLod(uNoise,q*.21+s,0.);float a=n.r-.5;
  if(vH.x<1.5){float f=textureLod(uNoise,q*.75+s*2.7,0.).g-.5;float b=smoothstep(.8+a*.9,.24+a*.3,r);return b*(.36+f*.22)+smoothstep(.23,.15,r+f*.05)*.62;} // stone: a ragged spall round a deep bore
  if(vH.x<2.5){float f=textureLod(uNoise,q*.6+s*1.9,0.).g-.5;return smoothstep(.72,.16,r)*.2-smoothstep(.13,.0,abs(r-.36-f*.07))*.13+smoothstep(.3+f*.1,.24+f*.1,r)*.85;} // metal: dished in, with a curled lip
  vec2 g=q*vec2(2.1,.75);float f=textureLod(uNoise,vec2(q.x*1.7+s,q.y*.13),0.).r-.5;float e=length(g)+f*.9;return smoothstep(.7,.2,e)*(.4+f*.5)+smoothstep(.27,.17,length(q*vec2(1.2,.9)))*.6;} // wood: splits along the grain
void main(){float r=length(vU);if(r>1.)discard;vec3 Nw=normalize(vNo),V=normalize(cameraPosition-vW);float dist=distance(cameraPosition,vW),K=vH.x;
  if(K>3.5){ // glass: punched clean through, with cracks running out
    float an=atan(vU.y,vU.x)/6.2832+.5,s=vH.y,w=fwidth(r)*1.1,wob=(texture2D(uNoise,vU*.35+s).r-.5)*.35,l=0.;
    for(int k=0;k<2;k++){float N=k==0?9.:15.,q=an*N+wob*(k==0?1.:1.8),i=mod(floor(q),N);float hs=hash(vec2(i+s*13.,float(k)+3.));float f=abs(fract(q)-.5-(hs-.5)*.5)*6.2832/N*r;l=max(l,smoothstep(.012+w,.004,f)*step(r,.35+.65*hs)*(k==0?1.:.7));}
    float c1=floor(an*9.+wob),rr=.34+.09*hash(vec2(c1,s)),r2=.62+.12*hash(vec2(c1,s+4.));l=max(l,smoothstep(.014+w,.004,abs(r-rr))*step(.25,hash(vec2(c1,s+1.))));l=max(l,smoothstep(.014+w,.004,abs(r-r2))*step(.55,hash(vec2(c1,s+2.)))*.8);
    float fro=smoothstep(.27+wob*.2,.13,r),bore=smoothstep(.105,.085,r+wob*.06);l*=smoothstep(1.,.75,r);float al=max(l*.85,fro*.8);vec3 c=light(vW,Nw,Nw,V,vec3(.72,.8,.8),.35,0.,1.,.3,.2);c=mix(c,vec3(.004),bore);gl_FragColor=vec4(finish(c,vW),max(al,bore));if(gl_FragColor.a<.02)discard;return;}
  float dp=vH.z;vec3 v=vec3(dot(V,vT),dot(V,vB),dot(V,Nw));vec2 q=vU;float D=dig(q);
  if(dist<26.){vec2 st=-v.xy/max(v.z,.22)*dp/12.;float lay=0.,pd=D,pl=0.;for(int i=0;i<12;i++){if(lay>=pd)break;pl=lay;D=pd;lay+=1./12.;q+=st;pd=dig(q);}float a=max(pd-lay,-1.),b=max(D-pl,0.),t=clamp(b/max(b-a,1e-4),0.,1.);q-=st*(1.-t)*step(.001,lay);D=dig(q);}
  float e=.045;vec2 gr=vec2(dig(q+vec2(e,0.))-dig(q-vec2(e,0.)),dig(q+vec2(0.,e))-dig(q-vec2(0.,e)))/(2.*e);vec3 N=normalize(Nw+(vT*gr.x+vB*gr.y)*dp*1.1);
  float sh=1.;if(dist<14.){vec3 L=vec3(dot(uKeyDir,vT),dot(uKeyDir,vB),dot(uKeyDir,Nw));if(L.z>.02)for(int i=1;i<5;i++){float t=float(i)*.16;sh=min(sh,1.-clamp((D-t-dig(q+L.xy/max(L.z,.2)*dp*t))*3.5,0.,.85));}}
  float n=texture2D(uNoise,q*1.3+vH.y).r,ro=.9,me=0.,al,deep=smoothstep(.45,.85,D),halo=smoothstep(1.,.25,r+(n-.5)*.5);vec3 alb;
  if(K<1.5){alb=(K<.5?vec3(.27,.255,.235):vec3(.36,.14,.075))*(.45+.8*n);al=max(smoothstep(.02,.09,D),halo*.42);alb*=mix(.28,1.,smoothstep(.03,.12,D));float pr=smoothstep(.02,.07,D)*(1.-smoothstep(.2,.27,D+(n-.5)*.1));alb=mix(alb,vec3(.56,.54,.49)*(.7+.5*n),pr*.85);}
  else if(K<2.5){float b=smoothstep(.62,.42,length(q)+(n-.5)*.2);alb=mix(vec3(.05),vec3(.72,.73,.75),b);me=b;ro=mix(.7,.28,b);al=max(b,halo*.4);}
  else{alb=vec3(.5,.31,.15)*(.5+.8*n);al=smoothstep(.02,.1,D);}
  alb*=mix(1.,.03,deep);me*=1.-deep;vec3 c=light(vW,N,Nw,V,alb,ro,me,(1.-.65*clamp(D,0.,1.))*mix(.35,1.,sh),0.,0.);al*=smoothstep(1.,.88,r);if(al<.02)discard;gl_FragColor=vec4(finish(c,vW),al);}`;
// petrol on the road: a thin dark film with an oily rainbow, then char once it has burned
GLSL.fuelVS = `attribute vec2 aF;varying vec2 vU,vF;varying vec3 vW;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vU=position.xz*2.;vF=aF;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;gl_Position.z-=.0008*gl_Position.w;}`;
GLSL.fuelFS = GLSL.common + `varying vec2 vU,vF;varying vec3 vW;void main(){float r=length(vU),n=texture2D(uNoise,vW.xz*.23).r,m=texture2D(uNoise,vW.xz*.7+3.).g;float a=smoothstep(.86,.62,r+(n-.5)*.75)*vF.y;if(a<.02)discard;vec3 V=normalize(cameraPosition-vW),N=normalize(vec3((n-.5)*.05,1.,(m-.5)*.05));float nv=max(dot(N,V),0.);
  vec3 film=.5+.5*cos(6.2832*(n*2.6+m*.8+nv*1.4+vec3(0.,.33,.67)));vec3 c=light(vW,N,vec3(0.,1.,0.),V,vec3(.012,.009,.006),.24,0.,.55,0.,.0)+film*film*(.05+.11*pow(1.-nv,2.))*(uSkyHor*.4+uKeyCol*.02);
  vec3 ch=light(vW,vec3(0.,1.,0.),vec3(0.,1.,0.),V,vec3(.012),.95,0.,1.,0.,0.)+vec3(1.8,.35,.04)*smoothstep(.6,.75,m)*smoothstep(.9,.2,vF.x)*step(.001,vF.x);c=mix(c,ch,smoothstep(0.,.6,vF.x));gl_FragColor=vec4(finish(c,vW),a*.9);}`;

// ---------- shield bubble on enemies, window panes seen from indoors, food splats, restaurant signs ----------
GLSL.bubVS = `attribute float aS;varying vec3 vN,vV,vO;varying float vS;void main(){vS=aS;vO=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*(normal/vec3(.38,1.1,.38)));vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.bubFS = `precision highp float;varying vec3 vN,vV,vO;varying float vS;uniform float uTime;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);vec2 q=vec2(atan(vO.z,vO.x)*2.2,vO.y*4.6);q.x*=1.1547;q.y+=mod(floor(q.x),2.)*.5;q=abs(fract(q)-.5);float h=smoothstep(.16,.0,abs(max(q.x*1.5+q.y,q.y*2.)-1.));gl_FragColor=vec4(vec3(.1,.6,1.)*(f*1.5+h*.7)*vS,1.);}`;
GLSL.paneVS = `varying vec3 vW,vNo;varying vec2 vU;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.paneFS = GLSL.common + `varying vec3 vW,vNo;varying vec2 vU;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);if(dot(N,V)<0.)N=-N;float f=.05+.95*pow(1.-max(dot(N,V),0.),5.);vec3 c=envr(reflect(-V,N),.03,vW)*.6;vec2 e=min(vU,1.-vU);float ed=smoothstep(.03,.0,min(e.x,e.y));gl_FragColor=vec4(finish(mix(c,vec3(.03),ed),vW),max(clamp(f,0.,.8)+.07,ed));}`;
GLSL.splatVS = `attribute vec3 aCl;varying vec2 vU;varying vec3 vW,vNo,vK;void main(){vU=uv*2.-1.;vK=aCl;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.splatFS = GLSL.common + `varying vec2 vU;varying vec3 vW,vNo,vK;void main(){float a=atan(vU.y,vU.x),r=length(vU),n=texture2D(uNoise,vec2(a*.17+vW.x*.2,vW.z*.31+vW.y*.2)).r*.9-.2;if(r>.42+n)discard;float y=smoothstep(.3,.22,r)*step(.5,vK.r-vK.b*.2)*step(.4,vK.g);vec3 V=normalize(cameraPosition-vW),N=normalize(vNo),al=mix(mix(vec3(.75,.75,.7),vK,step(vK.g,.55)),vK,y);N=normalize(N+(ns(vU*.2+vW.xz).rgr-.5)*.5);gl_FragColor=vec4(finish(light(vW,N,normalize(vNo),V,al,.14,0.,1.,.2,.2),vW),1.);}`;
GLSL.shopVS = `varying vec2 vU;varying vec3 vW,vNo;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vNo=normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.shopFS = GLSL.common + `uniform sampler2D uTex;varying vec2 vU;varying vec3 vW,vNo;void main(){vec3 t=texture2D(uTex,vU).rgb;vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);vec3 c=light(vW,N,N,V,t*.5+.02,.4,0.,1.,0.,.2)+pow(t,vec3(1.6))*(.7+5.*uNight);gl_FragColor=vec4(finish(c,vW),1.);}`;

// ---------- people: bones and wardrobe live in a small texture, so any number of bodies is one draw call ----------
GLSL.humSkin = `attribute vec3 aGa,aGn;attribute vec4 aSk;attribute float aFt,aSlot;uniform highp sampler2D uBones,uBonesP;uniform float uFp,uMe;uniform vec3 uFpO;
int limbOf(int b){return b<2||b==13?0:b==14?1:b==15?2:b==2?5:b<5?1:b<8?3:b<10?2:4;}
bool bit(int m,int b){return ((m>>b)&1)==1;}
vec4 rd(sampler2D t,int x){return texelFetch(t,ivec2(x,int(aSlot+.5)),0);}
vec3 by(sampler2D t,int b,vec4 p){return vec3(dot(rd(t,b*3),p),dot(rd(t,b*3+1),p),dot(rd(t,b*3+2),p));}
vec3 u34(float f){return(vec3(mod(f,256.),mod(floor(f/256.),256.),floor(f/65536.))-128.)/127.;}
// one smooth push through space: skin, cloth, hats and packs all go through it, so nothing can poke through anything else
float g75(float a,float b){a/=b;return exp(-a*a);}
vec3 d75(vec3 p,vec3 n0,vec4 m,float mh,vec4 A,vec4 B,vec4 C,vec4 D,int cl,bool body){float sx=p.x<0.?-1.:1.,T=max(1.-m.x-m.y-mh-m.z,0.);vec3 sh=vec3(sx*.17,1.35,0.),ad=normalize(vec3(sx*.27,-.468,.02));float t=dot(p-sh,ad);
  if(body){int tp=int(D.y+.5),bt=int(D.z+.5);bool arm=m.x+mh>.5;
    if(tp>0){float w=arm?smoothstep(tp==6?.27:.47,tp==6?.235:.415,t)*step(mh,.6):smoothstep(.9,.95,p.y)*smoothstep(1.475,1.425,p.y)*step(m.y,.8),s=arm?t:p.y,b=abs(sin(3.14159*s/.092));float a=tp==1?.012+.034*pow(b,.6):tp==2?.026+.006*sin(s*31.):tp==3?.014+.005*sin(s*44.+p.x*20.):tp>3&&tp<6?.007:.022+.01*sin(p.y*23.+p.x*17.);if(arm)a*=.8;p+=n0*a*w;}
    if(bt>0&&!arm&&m.y+m.z>.02){float w=smoothstep(.99,.9,p.y)*(bt==3?smoothstep(.43,.475,p.y):smoothstep(.1,.16,p.y));float a=bt==1?.008+.012*g75(p.y-.2,.07):bt==2?.015+.004*sin(p.y*37.):bt==3?mix(.034,.012,smoothstep(.47,.8,p.y)):mix(.05,.012,smoothstep(.12,.85,p.y))+.005*sin(p.y*29.+p.z*30.);p+=n0*a*w*(m.y+m.z);}}
  if(D.w<.5)return p;
  // arms and legs swell about their own middle line, hands and feet about the wrist and the floor
  vec3 ax=sh+ad*t;p=ax+(p-ax)*mix(1.,mix(1.,B.x,smoothstep(-.09,.06,t)),m.x);
  vec3 hp=vec3(sx*.095,.89,0.),ld=normalize(vec3(sx*.017,-.86,0.));vec3 lx=hp+ld*dot(p-hp,ld);float hipT=B.w+max(B.y-1.,0.)*.3+max(A.w,0.)*.22,ls=max(max(.088*hipT,.078*B.y-.088),.062*A.z-.108);hipT=max(hipT,ls/.115);p=lx+(p-lx)*mix(1.,B.y*mix(1.,.9,smoothstep(.5,.15,p.y))*(1.+max(hipT,-.4)*.45*smoothstep(.3,.92,p.y)),m.y);
  vec3 hw=vec3(sx*.44,.882,.02);p=mix(p,hw+(p-hw)*A.y,mh);p=mix(p,vec3(sx*.112,-.155,.02)+(p-vec3(sx*.112,-.155,.02))*A.z,m.z);
  float y=p.y,hip=hipT,sm75=smoothstep(.03,.18,abs(p.x))*smoothstep(1.,1.3,y)*smoothstep(1.49,1.38,y);
  float gc=g75(y-1.27,y<1.27?.24:.17),gb=g75(y-1.08,y<1.08?.13:.18),gh=g75(y-.84,.2);vec2 k=vec2(1.+B.z*gc+A.w*.72*gb+hip*gh,1.+B.z*.75*gc+A.w*1.05*gb+hip*.95*gh);
  p.xz*=mix(vec2(1.),k,T);p.z+=A.w*.05*gb*T;p.x+=sx*C.x*sm75*T;
  float dS=.175*B.z*.72+C.x+.05*max(B.x-1.,0.);p.x+=sx*dS*(m.x+mh);p.x+=sx*ls*(m.y+m.z);
  float wn=g75(p.y-1.47,p.y<1.47?.045:.06)*(1.-m.x-mh);p.xz*=1.+((C.y-1.)*.85+(A.x-1.)*.2)*wn*smoothstep(.2,.09,abs(p.x));
  float hh=smoothstep(1.472,1.532,p.y);p=mix(p,vec3(0.,1.497,.004)+(p-vec3(0.,1.497,.004))*A.x,hh);return p;}
float hem9(int tp,int dt){return tp==2?.85:dt==2?.86:tp==0&&(dt==1||dt==4||dt==5||dt==12)?.985:tp==5?.975:.94;}
// is this point of the body covered by cloth on this person, and by how much does the cloth stand off?
float wear90(vec3 p,int c){if(c<1||c>6||c==4)return 0.;vec3 sk=rd(uBones,55).rgb;vec4 W=rd(uBones,66);int tp=int(W.y+.5),bt=int(W.z+.5);float w=distance(rd(uBones,48+c).rgb,sk)<.002?0.:1.;float t=(abs(p.x)-.17)*.5+(1.35-p.y)*.866;
  if(c==2||c==3){if(rd(uBones,69).w>.5)return w*smoothstep(.19,.15,t);if(tp==6)w=smoothstep(.29,.255,t);else w*=smoothstep(.505,.485,t);}
  if(bt==3&&c>4)w*=smoothstep(.43,.47,p.y);else if(c==6)w*=smoothstep(.075,.105,p.y);return w;}
bool hat90(int f1,int f2){return bit(f1,6)||bit(f1,7)||bit(f1,8)||bit(f1,9)||bit(f2,5)||bit(f2,6)||bit(f2,7)||bit(f2,8);}
float mm75(int a,int b){return (int(aSk.x+.5)==a||int(aSk.x+.5)==b?aSk.z:0.)+(int(aSk.y+.5)==a||int(aSk.y+.5)==b?1.-aSk.z:0.);}
bool humP(out vec3 q,out vec3 qp,out vec3 n,out float x){int b0=int(aSk.x+.5),b1=int(aSk.y+.5),l0=limbOf(b0),l1=limbOf(b1),cm=int(rd(uBones,52).w+.5),fm=int(rd(uBones,51).w+.5),f=int(aFt+.5);x=0.;
  vec4 D75=rd(uBones,66);if(f>29){if(!bit(int(D75.x+.5),f-30))return false;}else if(f>20){if(!bit(cm,f-20))return false;}else if(f>0&&!bit(fm,f))return false;if(l0==5&&bit(cm,6))return false;
  float w=aSk.z;if(l0!=l1&&(bit(cm,l0)||bit(cm,l1)))w=1.;x=l0>0&&bit(cm,l0)?1.:0.;float bk=rd(uBones,50).w;vec3 p=position,nn=normal;float wr=f==0&&b0!=2?wear90(p,int(aSk.w+.5)):0.;if(wr>0.&&dot(aGn,aGn)>.5){p+=aGa*wr;nn=normalize(mix(nn,aGn,wr));int c9=int(aSk.w+.5);if(c9==1||c9==5){int w9=int(rd(uBones,49).w+.5);float h9=hem9(int(D75.y+.5),(w9>>3)&63);p+=nn*.0065*smoothstep(h9-.006,h9+.006,position.y)*smoothstep(1.42,1.3,position.y);}}
  if(b0!=2&&b1!=2&&f==0)p.xz*=1.-.42*smoothstep(1.43,1.468,p.y);
  float E9=rd(uBones,71).w,sd9=aSlot*2.399;vec4 ex9=vec4(mod(E9,16.),mod(floor(E9/16.),16.),mod(floor(E9/256.),16.),floor(E9/4096.))/15.;
  if(b0<2||b0==13){p.z+=(ex9.w-.4)*.007*smoothstep(1.02,1.2,p.y)*smoothstep(1.42,1.3,p.y)*smoothstep(-.02,.08,p.z);}
  bool hr9=f==14||f>0&&f<6||f>49;
  if(b0==2&&(f==0||hr9)){float sx=p.x<0.?-1.:1.,ax=abs(p.x),fr=smoothstep(.02,.08,p.z);
    if(f==0){vec3 e=vec3(ax-.0315,p.y-1.6105,p.z-.0835);float er=length(e),bk9=mod(rd(uBones,70).w,16.)/15.*.95+ex9.x*.16-ex9.z*.12;if(er>.0125&&er<.0178&&e.z>0.){float up=smoothstep(.001,.0045,e.y)*smoothstep(.0145,.009,e.y),lw=smoothstep(-.001,-.004,e.y)*smoothstep(-.012,-.008,e.y);float dy=-bk9*.0098*up+max(bk9,0.)*.0014*lw;e.y+=dy;e.z=sqrt(max(er*er-e.x*e.x-e.y*e.y,1e-6));p.y=1.6105+e.y;p.z=.0835+e.z;}}
    float br=exp(-pow((p.y-1.638)/.011,2.))*fr;p.y+=br*(ex9.z*.006*smoothstep(.05,.0,ax)-ex9.x*.0055*smoothstep(.045,.008,ax)+.0008*sin(sd9*3.1)*sx);p.x-=sx*br*ex9.x*.002*smoothstep(.04,.01,ax);
    float jw=smoothstep(1.549,1.545,p.y)*smoothstep(-.03,.06,p.z);p.y-=jw*ex9.y*.017*smoothstep(-.02,.09,p.z);p.z-=jw*ex9.y*.005;
    float mc=exp(-dot(vec2(ax-.024,p.y-1.547),vec2(ax-.024,p.y-1.547))/.00011)*fr;p.y+=mc*(-ex9.x*.0032-ex9.z*.0025+.0009+.0011*sin(sd9*1.7)*sx);p.x+=sx*mc*ex9.z*.003;
    p.x+=fr*(.0013*sin(sd9*5.3)*smoothstep(1.64,1.56,p.y)+.0009*sin(sd9*2.2+p.y*90.));p.y+=fr*sx*.0009*sin(sd9*4.1)*smoothstep(1.66,1.6,p.y);}
  if(b0==2&&f==0&&hat90(fm,int(D75.x+.5))){vec3 c=vec3(0.,1.63,0.);p=mix(p,c+(p-c)*.9,smoothstep(1.655,1.69,p.y));}
  if(hr9&&f!=14&&f<52&&hat90(fm,int(D75.x+.5))){vec3 c=vec3(0.,1.632,.0),d=p-c;float e=length(d/vec3(.081,.098,.1)),w9=bit(fm,9)?1.:smoothstep(1.6,1.635,p.y);if(e>1.)p=mix(p,c+d/e,w9);}
{float m1=rd(uBones,55).w;if(m1>.5){vec3 A=u34(m1),B=u34(rd(uBones,56).w),C=u34(abs(rd(uBones,57).w));bool mt=rd(uBones,57).w<0.;bool hd=b0==2||b1==2;if(hd){vec3 c=vec3(0.,1.55,.0);p=c+(p-c)*(1.+.15*A.x*smoothstep(1.46,1.56,p.y));float ax=abs(p.x),sx=sign(p.x);p.x*=1.+.32*A.y*smoothstep(1.6,1.535,p.y)*smoothstep(1.46,1.5,p.y);float ch=smoothstep(1.565,1.52,p.y)*smoothstep(.02,.08,p.z);p.y-=.026*A.z*ch;p.z+=.013*A.z*ch;vec3 q=(p-vec3(0.,1.583,.118))/vec3(.018,.025,.024);float w=exp(-dot(q,q));p.z+=.021*B.x*w;p.x*=1.+.55*B.x*w;q=(vec3(ax,p.yz)-vec3(.055,1.578,.066))/vec3(.03,.028,.035);w=exp(-dot(q,q));p.x+=sx*.013*B.y*w;p.z+=.009*B.y*w;q=(vec3(ax,p.yz)-vec3(.03,1.632,.094))/vec3(.036,.015,.03);w=exp(-dot(q,q));p.z+=.013*B.z*w;p.y-=.005*B.z*w;}else if(f==0||f==18||f==16){int l=l0;if(l==1||l==2){float ax=abs(p.x),h=mt?smoothstep(.245,.267,ax)*(1.-smoothstep(.405,.427,ax)):0.;p+=normal*(C.x*.0115*(1.-h)-.03*h);}else if(l==3||l==4)p+=normal*(C.z*.014);else{float w=exp(-pow((p.y-1.06)/.13,2.));p.z+=C.y*.075*w*smoothstep(-.03,.09,p.z);p.x*=1.+C.y*.2*w;}}}}float fz34=rd(uBones,54).w;if(fz34<-.5&&fz34>-1.5)p+=normal*(.03+.014*sin(p.y*43.+p.x*19.)+.012*sin(p.x*61.+p.z*47.));if(f==0&&aSk.w>.5&&aSk.w<6.5&&b0!=2)p+=normal*bk*(b0<2||b0==13?1.35:.8);if(f==18||f==16)p+=normal*max(bk,0.)*1.3;if(f==49)p.z+=D75.y>.5?.05:.018;if(D75.w>.5||D75.y>.5||D75.z>.5){vec4 A=rd(uBones,63),B=rd(uBones,64),C=rd(uBones,65);if(D75.w<.5){A=vec4(1.,1.,1.,0.);B=vec4(1.,1.,0.,0.);C=vec4(0.,1.,0.,0.);}float mh=mm75(14,15);vec4 m=vec4(mm75(3,4)+mm75(8,9),mm75(5,6)+mm75(10,11),mm75(7,12),0.);bool bd=f==0&&aSk.w>.5&&aSk.w<6.5&&b0!=2&&b0!=7&&b0!=12;if(D75.w>.5||bd){vec3 u=normalize(abs(nn.y)<.9?cross(nn,vec3(0.,1.,0.)):cross(nn,vec3(1.,0.,0.))),v=cross(nn,u);float e=.009;int cl=int(aSk.w+.5);vec3 p0=d75(p,nn,m,mh,A,B,C,D75,cl,bd),pu=d75(p+u*e,nn,m,mh,A,B,C,D75,cl,bd)-p0,pv=d75(p+v*e,nn,m,mh,A,B,C,D75,cl,bd)-p0;vec3 c=cross(pu,pv);if(dot(c,c)>1e-14){c=normalize(c);nn=dot(c,nn)<0.?-c:c;}p=p0;}}
  q=mix(by(uBones,b1,vec4(p,1.)),by(uBones,b0,vec4(p,1.)),w);qp=mix(by(uBonesP,b1,vec4(p,1.)),by(uBonesP,b0,vec4(p,1.)),w);n=mix(by(uBones,b1,vec4(nn,0.)),by(uBones,b0,vec4(nn,0.)),w);{vec4 S0=rd(uBones,67);float lo=0.,gap=length(aGa)*wr+.0035,ph=rd(uBones,68).w;vec3 sw=S0.xyz;float y=position.y;
    if(wr>0.){int c=int(aSk.w+.5);if(c==1)lo=smoothstep(1.36,1.1,y)*smoothstep(.985,1.02,y)*.8;else if(c<4){float t=(abs(position.x)-.17)*.5+(1.35-y)*.866;lo=smoothstep(.02,.2,t)*smoothstep(.5,.36,t)*.75;sw=rd(uBones,position.x>0.?68:69).xyz;}else{lo=max(smoothstep(.86,.66,y)*smoothstep(.45,.6,y)*.45,smoothstep(.46,.2,y)*.85);sw=rd(uBones,position.x>0.?70:71).xyz;}}
    else if(f==18){lo=clamp((1.-y)/.34,0.,1.)*3.2;gap=.02;}else if(f==17){lo=clamp((1.4-y)/.2,0.,1.)*2.2;gap=.004;}else if(f==2||f==5){lo=clamp((1.57-y)/.15,0.,1.)*1.5;gap=.004;}else if(f==53){lo=clamp((1.5-y)/.08,0.,1.)*.7;gap=.01;}
    if(lo>0.){float z9=max(length(n),1e-4);n/=z9;lo*=z9;gap*=z9;vec3 D=sw*lo+n*(S0.w*lo*.0075*sin(y*78.+position.x*41.+position.z*30.-ph));float in9=dot(D,n);if(in9<-gap)D-=n*(in9+gap);q+=D;qp+=D;n*=z9;}}
  if(uFp>.5&&int(aSlot+.5)==int(uMe+.5)){if(f>0&&(b0==1||b1==1||b0==2))return false;if(b0==2||b0==3||b0==4||b0==8||b0==9||b0>13){int c=b0==2?1:b0==3||b0==4||b0==14?3:8;q=by(uBones,c,vec4(0.,b0==2?.5:0.,b0==2?.02:0.,1.));qp=by(uBonesP,c,vec4(0.,b0==2?.5:0.,b0==2?.02:0.,1.));}q+=uFpO;qp+=uFpO;}return true;}`;
GLSL.humVS = `attribute vec3 aCol;attribute vec4 aMat;`+GLSL.humSkin+`varying vec3 vW,vNo,vC,vO;varying vec4 vM;varying float vX,vB,vSl;
void main(){vec3 q,qp,n;float x;if(!humP(q,qp,n,x)){gl_Position=vec4(2.,2.,2.,1.);return;}vX=x;vW=q;vO=position;vNo=normalize(n);int c=int(aSk.w+.5);vB=aFt<.5&&c>0&&c<8?1.:0.;vC=aCol*(vB>.5&&aSk.x!=2.?vec3(1.):rd(uBones,48+c).rgb);vM=aMat;vSl=aSlot;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
GLSL.outVS71 = `uniform vec3 uOc71[6];uniform float uOw71;varying vec3 vC71;varying float vX;`+GLSL.humSkin+`void main(){vec3 q,qp,n;float x;if(!humP(q,qp,n,x)){gl_Position=vec4(2.,2.,2.,1.);return;}vX=x;vC71=uOc71[gl_InstanceID];float d=length(cameraPosition-q);q+=normalize(n)*uOw71*clamp(d*.0052,.014,.32);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`;
GLSL.outFS71 = `varying vec3 vC71;varying float vX;void main(){if(vX>.001&&vX<.999)discard;gl_FragColor=vec4(vC71*1.25+.04,1.);}`;
GLSL.dmVS74 = `varying vec3 vP,vN,vV;void main(){vP=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.dmFS74 = `precision highp float;varying vec3 vP,vN,vV;uniform float uTime;float hx(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));vec2 q=vec2(atan(vP.z,vP.x)*3.8,vP.y*6.5);float h=smoothstep(.09,.0,hx(q)),w=.5+.5*sin(vP.y*9.-uTime*3.),e=smoothstep(.12,.0,vP.y);float a=clamp(.07+pow(f,2.2)*.55+h*(.16+.2*w)+e*.5,0.,.85);vec3 c=mix(vec3(.08,.42,.9),vec3(.55,.95,1.),h*.6+pow(f,3.));gl_FragColor=vec4(c*a*1.25,a*.75);}`;
GLSL.bmVS74 = `varying float vY;varying vec3 vN,vV;void main(){vY=position.y;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(vec3(position.x,0.,position.z));vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.bmFS74 = `precision highp float;varying float vY;varying vec3 vN,vV;uniform float uTime;void main(){float f=abs(dot(normalize(vN),normalize(vec3(vV.x,0.,vV.z))));float a=pow(f,1.6)*(1.-vY)*(1.-vY)*(.24+.1*sin(vY*60.-uTime*6.))*smoothstep(3.,16.,length(vV.xz));gl_FragColor=vec4(vec3(1.,.62,.14)*a,1.);}`;
GLSL.humDepFS = `varying float vX;`+GLSL.packFS.replace('void main(){','void main(){if(vX>.001&&vX<.999)discard;');
GLSL.humVelVS = `uniform mat4 uCur,uPrv;varying vec4 vA,vB;`+GLSL.humSkin+`void main(){vec3 q,qp,n;float x;if(!humP(q,qp,n,x)){gl_Position=vec4(2.,2.,2.,1.);return;}vA=uCur*vec4(q,1.);vB=uPrv*vec4(qp,1.);gl_Position=vA;}`;
GLSL.humFS = GLSL.common + `uniform highp sampler2D uBones;varying vec3 vW,vNo,vC,vO;varying vec4 vM;varying float vX,vB,vSl;
vec4 cl(int c){return texelFetch(uBones,ivec2(48+c,int(vSl+.5)),0);}
float hem9(int tp,int dt){return tp==2?.85:dt==2?.86:tp==0&&(dt==1||dt==4||dt==5||dt==12)?.985:tp==5?.975:.94;}
bool bt9(float m,int b){return ((int(m+.5)>>b)&1)==1;}
// a height in metres turned into a bend of the surface: threads, stitches, seams, pores and wrinkles all go through here
vec3 bump9(vec3 N,float h){vec3 px=dFdx(vW),py=dFdy(vW);float hx=clamp(dFdx(h),-.004,.004),hy=clamp(dFdy(h),-.004,.004);vec3 a=cross(py,N),b=cross(N,px);float d=dot(px,a);if(abs(d)<1e-12)return N;return normalize(abs(d)*N-sign(d)*(hx*a+hy*b)*fxNormal);}
float hash9(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// one row of stitching: d = distance from the line, s = distance along it
float st9(float d,float s,float px){return smoothstep(.0016+px,.0006,abs(d))*smoothstep(.12,.3,abs(fract(s/.0085)-.5)*-1.+.62);}
// patterns: x = how much of the pattern colour, y = how much darker. u is the cloth laid flat in metres, o the place on the body
vec2 pat95(int k,vec2 u,vec3 o,float s){u/=s;vec3 q=o/s;float e=clamp(length(fwidth(u)),.0001,.02);
if(k==1)return vec2(smoothstep(-e,e,abs(fract(u.y/.07)-.5)*.07-.0175),0.);
if(k==2)return vec2(smoothstep(e+.0012,.0008,abs(fract(u.x/.021)-.5)*.021),0.);
if(k==3){vec2 a=abs(fract(u/.07)-.5)*.07-.0175;return vec2(smoothstep(-e,e,a.x)*.5+smoothstep(-e,e,a.y)*.5,0.);}
if(k==4){vec2 a=abs(fract(u/.11)-.5)*.11;vec2 b=smoothstep(.024+e,.024-e,a),l=smoothstep(.0022+e,.001,abs(a-.041));return vec2(max(max(l.x,l.y),(b.x+b.y)*.24),(b.x+b.y)*.38);}
if(k==5){vec2 a=u/.036;a.x+=step(1.,mod(a.y,2.))*.5;return vec2(smoothstep(.0095+e,.0095-e,length(fract(a)-.5)*.036),0.);}
if(k==6||k==7){vec2 a=q.xy*1.7+q.z*1.1;if(k==7)a=floor(a/.0062)*.0062;vec4 n=ns(a);vec4 m=ns(a*1.7+.3);float w=k==7?.001:.02;return vec2(smoothstep(.5,.5+w,n.r),smoothstep(.55,.55+w,m.g)*.62);}
if(k==8){vec2 a=u/.036,i=floor(a);float d=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y),p=c+.2+.6*vec2(hash(c),hash(c+7.3))-a;float l=length(p*vec2(1.,1.25));if(l<d){d=l;id=hash(c+3.1);}}d+=(ns(u*5.).r-.5)*.25;float r=smoothstep(.13,.17,d)*smoothstep(.4,.35,d)*step(.18,fract(atan(a.y-i.y-.5,a.x-i.x-.5)*.32+id));return vec2(0.,r*.9+smoothstep(.16,.12,d)*.3);}
if(k==9){float w=sin((u.y*1.1+(ns(u*.9).r-.5)*.09+abs(u.x)*.35)*150.+sin(u.x*24.)*1.3);return vec2(smoothstep(-.12,.12,w+(ns(u*2.3).g-.5)*.9),0.);}
if(k==10){float n=ns(u*vec2(1.7,.8)).r,w=abs(fract(u.y/.055+(n-.5)*.9)-.5)*2.,l=.55*smoothstep(.0,.6,abs(fract(u.x/.19+floor(u.y/.055)*.37)-.5)*2.);return vec2(0.,smoothstep(l*.62,l*.62-.12,w)*.93);}
if(k==11||k==23){float d=k==11?.028:.05;vec2 a=u/vec2(d,d*.5);float best=0.,ln=0.;for(int j=1;j>=-1;j--){float ro=floor(a.y)+float(j);vec2 c=vec2((fract(a.x+mod(ro,2.)*.5)-.5)*d,(a.y-ro)*d*.5);float l=length(c)/(d*.5);if(l<1.&&c.y>=-d*.01){best=1.-l;ln=l;}}return k==11?vec2(smoothstep(.75,.2,ln)*.8,smoothstep(.86,.98,ln)*.7):vec2(step(.5,fract(ln*2.6+.2)),0.);}
if(k==12){vec2 a=u/.034,rr=vec2(1.,1.732),h=rr*.5,p=mod(a,rr)-h,b=mod(a-h,rr)-h,c=dot(p,p)<dot(b,b)?p:b;c=abs(c);float d=.5-max(dot(c,normalize(rr)),c.x);return vec2(smoothstep(.09,.05,d),smoothstep(.0,.5,d)*.2);}
if(k==13){float z=u.y+abs(fract(u.x/.075)-.5)*.055;return vec2(smoothstep(-e,e,abs(fract(z/.05)-.5)*.05-.0125),0.);}
if(k==14||k==15||k==16){vec2 a=u/.058;a.x+=step(1.,mod(a.y,2.))*.5;vec2 id=floor(a),c=(fract(a)-.5)*.058;float t=(hash(id)-.5)*1.1;if(k!=15)c=mat2(cos(t),sin(t),-sin(t),cos(t))*c;float an=atan(c.x,c.y),l=length(c);
 if(k==14){float r=mix(.0068,.0165,pow(abs(cos(an*2.5)),2.2));return vec2(smoothstep(r+e,r-e,l),0.);}
 if(k==15){vec2 h=(c+vec2(0.,.008))/.0185;float r=length(h),f=abs(atan(h.x,h.y))/3.14159,d=(13.*f-22.*f*f+10.*f*f*f)/(6.-5.*f);return vec2(smoothstep(e*50.,-e*50.,r-d),0.);}
 float r=.0095+.0062*cos(an*5.);return vec2(smoothstep(r+e,r-e,l)*smoothstep(.0035,.0045,l),smoothstep(.0042,.0032,l)*.75);}
if(k==17){float c=u.y/.42,f=fract(c),w=ns(vec2(u.x*2.2+floor(c)*.3,u.y*.5)).r,h=.24+.62*pow(abs(sin(u.x*42.+(w-.5)*9.+u.y*7.)),1.6)*(.55+.9*w);return vec2(smoothstep(h+.02,h-.02,f),smoothstep(h*.62+.02,h*.62-.02,f)*.0+smoothstep(.0,-.06,abs(f-h)-.03)*.35);}
if(k==18){vec2 c=vec2(q.x,q.y-1.2/s);float a=atan(c.x,c.y+.0001),r=length(c);float w=sin(a*3.+r*34.+(ns(q.xy*.8).r-.5)*5.);return vec2(smoothstep(-.5,.5,w),smoothstep(.55,1.,sin(a*3.+r*34.+2.2))*.45);}
if(k==19){vec4 n=ns(u*3.1),m=ns(u*8.7+.4);float d=n.r*.75+m.g*.35;return vec2(smoothstep(.62,.635,d),0.);}
if(k==20){vec2 a=u/.03,i=floor(a),f=abs(fract(a)-.5);float h=hash(i),l=h<.45?f.x:h<.9?f.y:min(f.x,f.y),n=smoothstep(.16,.13,length(f))*step(.62,hash(i+5.));return vec2(max(smoothstep(.07,.04,l),n),0.);}
if(k==21){vec4 n=ns(q.xy*.55+q.z*.3),m=ns(q.xy*1.6+.2);vec2 c=floor(u/.008);float st=step(.965,hash(c))*smoothstep(.22,.05,length(fract(u/.008)-.5));return vec2(max(st*1.6,smoothstep(.45,.75,n.r*.6+m.g*.4)*.7),.8);}
if(k==22){float w=sin(u.y*46.+sin(u.x*52.)*2.1+(ns(u*1.1).r-.5)*7.),b=abs(sin(u.x*33.+u.y*18.));return vec2(smoothstep(.25,.33,w*(.55+.6*b))*step(.3,ns(u*.7+.3).g),0.);}
return vec2(0.);}
vec3 pmx95(vec3 alb,vec3 bs,vec3 pc,vec2 m,float hard){float sh=clamp(dot(alb,vec3(.33))/max(dot(bs,vec3(.33)),.012),.3,1.7);alb*=1.-min(m.y,.95);return mix(alb,pc*sh,min(m.x,1.)*hard);}
float line9(vec3 p){float ax=abs(p.x),z=p.z;return z>.052?1.684-ax*ax*3.+smoothstep(.03,.05,ax)*.008:z>.02?1.603+smoothstep(.036,.052,z)*.085:z>-.034?1.607+smoothstep(.02,.008,z)*.026-smoothstep(-.014,-.034,z)*.03:1.603-smoothstep(-.034,-.07,z)*.07;}
float chop9(vec3 p){float ax=abs(p.x),y=p.y,top=ax<.024?1.5625+smoothstep(.024,.006,ax)*.004:1.5585+(ax-.024);float s=smoothstep(.004,-.008,y-top)*smoothstep(1.482,1.496,y)*smoothstep(-.004,.012,p.z);return s*(y>1.53&&ax<.024&&p.z>.06?smoothstep(1.,1.35,length(vec2(ax/.0225,(y-1.547)/.0085))):1.);}
void main(){if(vX>.001&&vX<.999)discard;vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);if(!gl_FrontFacing)N=-N;vec3 G=N,alb=vC;float ro=vM.x,me=vM.y,ss=max(vM.w,0.),ax=abs(vO.x),y=vO.y,px9=length(fwidth(vO))*.7,H9=0.,hs9=0.;bool hair9=false;
  if(vB>.5&&y<1.47){ // garments are cut by where they sit on the body, so edges stay sharp
    vec2 a=vec2(ax-.17,1.35-y);float t=dot(a,vec2(.5,.866)),k=abs(dot(a,vec2(.866,-.5)));bool arm=t>-.02&&k<.12&&ax>.15+max(0.,1.2-y)*.12&&y>.72;int c;float ed=1.;int pk9=int(cl(1).a+.5),pt=pk9&7,dt=(pk9>>3)&63;float gr9=float(pk9>>9)/15.,hm=hem9(int(cl(18).y+.5),dt);vec4 ov=vec4(0.);vec2 om=vec2(.4,0.);
    if(arm&&cl(21).w>.5&&t>.152&&t<.5)discard;if(arm){c=t<.05?1:t<.19?2:t<.5?3:4;ed=abs(t-(cl(21).w>.5?.152:int(cl(18).y+.5)==6?.265:.5));}
    else if(y>1.455-smoothstep(.03,.09,vO.z)*.012&&length(vec2(ax*.9,vO.z))<.078)c=7;else if(y>hm)c=1;else if(y>.47)c=5;else c=6;if(!arm)ed=min(abs(y-hm),distance(cl(5).rgb,cl(6).rgb)>.01||int(cl(18).z+.5)==3?abs(y-.47):9.);
    alb=cl(c).rgb;vec3 sk=cl(7).rgb;vec4 W75=cl(18);int tp=int(W75.y+.5),bt=int(W75.z+.5);if(bt==3&&c==6)alb=y<.2?vec3(.72):sk;if(tp==6&&arm&&(c==3||t>.265))alb=c==4?alb:sk;bool skin=distance(alb,sk)<.002;ss=skin?.55:0.;ro=skin?.5:.86;
    if(!skin&&c<4){ // print
      if(pt==1)alb=mix(alb,alb*.25+vec3(.42,.41,.38),step(.5,fract((arm?t:y)*13.)));
      else if((pt==2&&dt==0||tp==4||tp==5)&&tp!=6&&!arm&&vO.z>0.){float z=abs(vO.x);alb=mix(alb,vec3(.35),step(z,.004));alb*=1.-.35*step(z,.012)*step(.004,z);alb*=1.-.3*step(abs(y-1.09),.003)*step(.04,z);}
      else if(pt==3){float p=step(.5,fract((arm?t:y)*9.)),q=step(.5,fract((arm?k*3.:vO.x)*9.));alb*=1.-.33*p-.33*q;alb+=.05*p*q;}
      else if(pt==4&&(arm?t<.12:y>1.25))alb=alb*.2+vec3(.02);
      else if(pt==5){float m=ns(vO.xy*.55+vO.z*.3).r;alb=mix(alb,alb*.35,step(.52,m));alb=mix(alb,alb*1.7+.03,step(.66,m));}}
    if(!skin&&tp>0&&(c<4)){vec3 g9=cl(9).rgb;float s=arm?t:y;
      if(tp==1){float b=abs(sin(3.14159*s/.092));alb=mix(alb,g9,arm?step(t,.17):step(1.235,y));alb*=.5+.6*smoothstep(0.,.42,b);ro=.36;ss=0.;vec4 q=ns(vO.xy*3.3+vO.z*2.);N=normalize(N+(q.rga-.5)*.35*(1.-b)*fxNormal);}
      else if(tp==2){alb=mix(alb,g9*.8,arm?0.:step(1.31,y));alb*=.9+.18*ns(vO.xy*2.4).g;ro=.7;if(arm&&t>.4)alb*=.6;}
      else if(tp==3){alb*=.92+.12*ns(vO.xy*7.).r;if(!arm&&y<1.02)alb*=.78+.2*step(.5,fract(vO.x*90.+vO.z*90.));ro=.95;}
      else if(tp==4){ro=.45;if(arm){float a=dot(vec2(ax-.17,1.35-y),vec2(.866,.5));float q=vO.z;if(a>0.&&(abs(q-.013)<.0065||abs(q+.013)<.0065))alb=g9;}else if(y>1.3)alb=mix(alb,g9,step(1.352,y));}
      else if(tp==6){ro=.92;}
      if(!arm&&vO.z>.03){vec2 q=vec2(vO.x-.075,y-1.285)*vec2(1.,1.);float m9=step(abs(abs(q.x)-(.019-abs(q.y)*.75)),.0042)*step(abs(q.y),.021)+step(length(q),.0055);if(tp==1||tp==4)alb=mix(alb,dot(alb,vec3(.33))>.35?vec3(.04):vec3(.86),min(m9,1.));}}
    if(!skin&&dt>0&&tp==0&&(c<4||dt==2&&c<7&&c!=4)){vec3 g8=cl(9).rgb,lg=cl(5).rgb;float X=vO.x,F=smoothstep(.0,.03,vO.z),yb=1.36-y; // how each garment is made
      vec2 bq=vec2(X,mod(yb,.082)-.041);bool tors=!arm&&c<4;
      if(dt==1||dt==5||dt==7){if(tors&&vO.z>0.){float e=abs(abs(X)-.0155);H9+=smoothstep(.017,.0155,abs(X))*.0011;alb*=1.-.3*smoothstep(.0014+px9,.0003,e);if(dt!=7||true){float b=length(bq);if(dt!=7&&y>1.0){ov=vec4(dt==5?vec3(.55,.45,.2):vec3(.78,.76,.7)*(.35+.65*step(.0011,min(length(abs(bq)-.0013),1.))),smoothstep(.0055,.0047,b));H9+=smoothstep(.0055,.004,b)*.0016;om=vec2(.3,dt==5?1.:0.);}}}
        if(dt==7){float w=arm?t:y,u=arm?dot(a,vec2(.866,-.5)):X;vec2 q=abs(fract(vec2(u,w)/.062)-.5);float b1=smoothstep(.17,.16,q.x),b2=smoothstep(.17,.16,q.y);alb*=mix(1.,.36,b1*.6)*mix(1.,.36,b2*.6);alb=mix(alb,vec3(.55,.5,.4),max(smoothstep(.485,.492,q.x),smoothstep(.485,.492,q.y))*.55);if(tors&&vO.z>0.){float o=.03+max(0.,y-1.1)*.17;if(abs(X)<o){alb=vec3(.52,.51,.48);H9-=.002;}alb*=1.-.4*smoothstep(.006,.0,abs(abs(X)-o));}}
        if(dt==5){if(arm&&t<.11&&t>.06&&vO.z>-.03&&vO.z<.03){float m=length(vec2(vO.z,(t-.085)*1.1));alb=mix(alb,mix(vec3(.05,.07,.16),vec3(.62,.5,.2),step(.02,m)+step(m,.008)),smoothstep(.0255,.0245,m));}if(!arm&&y>1.37&&ax>.075&&abs(vO.z)<.022){alb*=.45;}if(tors&&vO.z>0.){vec2 b=vec2(X-.078,y-1.29);float an=atan(b.x,b.y),m=length(b)*(1.+.16*cos(an*7.));ov=mix(ov,vec4(.75,.58,.22,1.),smoothstep(.0205,.0195,m)*F);if(m<.021){om=vec2(.22,1.);H9+=(smoothstep(.02,.012,m)*.002-smoothstep(.003,.0,abs(m-.011))*.0006);}float tw=.012+max(0.,1.42-y)*.045;tw=y<1.06?tw-(1.06-y)*.5:tw;if(abs(X)<tw&&y<1.45){alb=vec3(.018,.02,.03);ov.a=0.;H9+=.002;}}}}
      else if(dt==2){if(tors&&vO.z>0.){float v=(y-1.16)/3.7,la=v+.038*smoothstep(1.16,1.3,y)*(1.-.35*smoothstep(1.36,1.375,y));if(y>1.16&&ax<v){alb=vec3(.62,.62,.61);float tw=.0105+max(0.,1.41-y)*.075;tw=y>1.4?.0125+(y-1.4)*.12:tw;if(ax<tw){alb=g8*(.8+.35*step(.5,fract((y+X)*62.)));H9+=.0024*smoothstep(tw,tw-.004,ax);ro=.5;}H9-=.002;}else if(y>1.16&&ax<la){H9+=.0028;alb*=1.06;}alb*=1.-.55*(y>1.16?max(smoothstep(.0025,.0,abs(ax-v)),smoothstep(.002,.0,abs(ax-la))*.7):smoothstep(.0016,.0,abs(X-.012)));for(int k=0;k<2;k++){float b=length(vec2(X+.004,y-1.135+float(k)*.095));ov=mix(ov,vec4(.03,.028,.026,1.),smoothstep(.0085,.0075,b));H9+=smoothstep(.0085,.006,b)*.002;}float fp=abs(y-1.0-(ax-.1)*.12);if(ax>.055&&ax<.14&&fp<.008){H9+=.0014;alb*=1.-.4*smoothstep(.0015,.0,abs(fp-.007));}if(X>.05&&X<.1&&abs(y-1.27-(X-.07)*.15)<.006)alb=mix(alb,vec3(.6),.8);}alb*=.95+.1*step(.5,fract((arm?t:X+vO.z)*85.));if(arm&&t>.47){for(int k=0;k<3;k++){float b=length(vec2(t-.478,vO.z+.012*float(k)));ov=mix(ov,vec4(.03,.028,.026,1.),smoothstep(.0045,.0035,b)*step(dot(a,vec2(.866,-.5)),0.));}}}
      else if(dt==3){if(!arm||t<.02){alb=g8;ro=.7;float bd=max(smoothstep(.026,.0255,abs(y-1.05)),smoothstep(.026,.0255,abs(y-1.18)));bd=max(bd,smoothstep(.024,.0235,abs(ax-.088))*step(1.18,y));vec3 V9=V;float rt=pow(max(dot(N,V),0.),2.);ov=vec4(vec3(.62,.64,.66)*(.75+.9*rt),bd);om=vec2(.35,.35);H9+=bd*(.0008+.0002*sin(vO.x*1800.)*sin(y*1800.));if(vO.z>0.){alb*=1.-.6*smoothstep(.0035,.0,abs(X));}}}
      else if(dt==4||dt==12){bool ap=dt==12;vec3 bc=ap?g8:lg;float st=abs(ax-(.082-max(0.,1.3-y)*.12)),bw=.098-max(0.,y-1.14)*.12;bool bib=tors&&vO.z>0.&&ax<bw&&y<1.29,strp=tors&&st<.0165&&y>1.27,wst=tors&&y<(ap?1.02:1.07);if(ap&&wst&&vO.z<0.)wst=abs(y-1.0)<.012;if(bib||strp||wst){alb=bc;H9+=.0022;}if(vO.z>0.&&tors){float e=min(abs(ax-bw+.004),abs(y-1.285));if(bib)alb=mix(alb,bc*2.+.05,st9(e,ax>bw-.01?y:ax,px9)*.8*smoothstep(.004,.0012,px9));vec2 pb=abs(vec2(X,y-1.19))-vec2(.05,.045);float o=abs(max(pb.x,pb.y));if(o<.006)alb*=1.-.45*smoothstep(.0018,.0,o);if(max(pb.x,pb.y)<0.)H9+=.0011;float b=length(vec2(st,y-1.275));if(!ap){ov=vec4(.7,.52,.2,smoothstep(.0125,.0118,b));om=vec2(.25,1.);H9+=smoothstep(.0125,.008,b)*.002;}}}
      else if(dt==6){if(tors&&vO.z>0.){alb*=1.-.35*smoothstep(.002,.0,abs(X-.07+(y-1.)*.02));H9+=step(X,.07-(y-1.)*.02)*.0015;float b=length(vec2(ax-.048,mod(yb+.02,.095)-.0475));ov=vec4(vec3(.5,.48,.44),smoothstep(.0085,.0075,b)*step(1.02,y));H9+=smoothstep(.0085,.005,b)*.0022*step(1.02,y);}if(arm&&t>.44){H9+=.0015;}}
      else if(dt==8||dt==9){float rb=arm?smoothstep(.455,.46,t):max(smoothstep(hm+.05,hm+.045,y),smoothstep(1.425,1.43,y));float u=arm?atan(dot(a,vec2(.866,-.5)),vO.z)*.06:atan(X,vO.z)*.17;H9+=rb*(sin(u*1100.)*.0011+.001);alb*=1.-rb*.22*(.5-.5*sin(u*1100.));if(dt==8){if(!arm){float cb=abs(fract((X+.18)/.09)-.5);H9+=smoothstep(.16,.02,cb)*.0016*sin(y*210.+sign(fract((X+.18)/.18)-.5)*1.5)*step(y,1.42);}}
        else{if(rb>.5){float w=arm?t-.46:y<1.2?y-hm:1.47-y;alb=mix(g8,cl(1).rgb,step(.5,fract(w/.018)));}if(tors&&vO.z>0.&&rb<.5){H9+=smoothstep(.017,.015,abs(X))*.0008;float b=length(bq);ov=vec4(.8,.79,.75,smoothstep(.0065,.0055,b));om=vec2(.25,.3);vec2 q=vec2(X-.075,y-1.27);float L=max(step(abs(q.x+.012),.0065)*step(abs(q.y),.028),step(abs(q.y+.0215),.0065)*step(abs(q.x-.002),.0205));alb=mix(alb,g8,L);H9+=L*.0018;}}}
      else if(dt==10){if(tors&&vO.z>0.&&y>1.27){H9+=smoothstep(.0145,.013,abs(X))*.001;alb*=1.-.3*smoothstep(.0015,.0,abs(abs(X)-.0145));float b=length(vec2(X,mod(y-1.285,.05)-.025));ov=vec4(.8,.78,.72,smoothstep(.0052,.0044,b));}if(tors&&vO.z>0.){vec2 q=vec2(X-.08,y-1.3);alb=mix(alb,g8,step(abs(q.x),.024)*step(abs(q.y),.009)*step(.3,fract(q.x*160.)));}}
      else if(dt==11){if(tors&&vO.z>0.){float v=(y-1.33)*.62;if(y>1.33&&ax<v){alb=sk;}alb*=1.-.35*smoothstep(.0022,.0,abs(ax-v-.012))*step(1.31,y);H9+=smoothstep(.013,.011,abs(ax-v-.004))*.0009*step(1.32,y);vec2 pb=abs(vec2(X-.075,y-1.24))-vec2(.036,.042);float m=max(pb.x,pb.y);H9+=step(m,0.)*.001;alb*=1.-.35*smoothstep(.0018,.0,abs(m));ov=vec4(.75,.74,.7,step(abs(X-.095),.017)*step(abs(y-1.2),.011));}}
      }
    if(!skin&&bt>0&&c>4&&c<7){vec3 g9=cl(9).rgb;if(bt==1){ro=.5;float o9=ax-.1;if(o9>.0&&(abs(vO.z-.011)<.0062||abs(vO.z+.011)<.0062))alb=g9;}else if(bt==2){alb*=.88+.2*ns(vO.xy*3.1).r;ro=.92;}else if(bt==4){alb*=.85+.28*ns(vec2(vO.x*2.,y*.5)).g;}if(bt==3&&y<.5)alb*=.8;}
    float sv=0.,th=0.;vec3 tc=alb;float kk=dot(a,vec2(.866,-.5)),al=arm?t:y;vec2 uv=arm?vec2(atan(kk,vO.z)*.07,t):c<4?vec2(atan(vO.x,vO.z)*.17,y):vec2(atan(ax-.1,vO.z)*.085,y);
    if(!skin&&c!=4){int kind=c>4?(bt==1?3:bt==2||bt==4?1:bt==3?1:0):tp==1?3:tp==2?1:tp==3?2:tp==4?3:tp==5?4:tp==6?5:dt==8||dt==9&&!arm?2:dt==11||dt==10||dt==6||dt==1||dt==5?5:1; // 0 denim 1 canvas 2 knit 3 nylon 4 leather 5 jersey
      float nr=smoothstep(.0014,.00025,px9),n1=ns(uv*2.6).r,n2=ns(uv*9.).g;vec4 wn=ns(uv*.9+.2);
      if(kind==0){float w=sin((uv.x+uv.y*.6)*2400.),x=sin(uv.y*3100.+uv.x*200.);H9+=(w*.6+x*.3)*.00011*nr;alb=mix(vec3(dot(alb,vec3(.3,.5,.2))),alb,.68);alb*=1.+w*.13*nr;alb=mix(alb,alb*1.35+vec3(.02),smoothstep(.5,.75,n1*.6+n2*.4)*.35);alb*=mix(1.,1.45,smoothstep(.1,.0,abs(y-.66))*smoothstep(.0,.09,vO.z)*.5);ro=.88;tc=vec3(.62,.36,.12);}
      else if(kind==1){float w=sin(uv.x*2500.),x=sin(uv.y*2500.);H9+=w*x*.00012*nr;alb*=(1.+w*x*.09*nr)*(.88+.24*n1);ro=.86;tc=alb*1.7+.03;}
      else if(kind==2){float f=fract(uv.x/.0052)-.5,x=sin(uv.y*1150.+abs(f)*7.);H9+=(x*.00022-abs(f)*.0004)*smoothstep(.0024,.0004,px9);alb*=1.+x*.09*smoothstep(.0024,.0004,px9);alb*=.92+.16*n2;ro=.95;tc=alb*.6;}
      else if(kind==3){vec2 g9=abs(fract(uv/.0065)-.5);H9+=step(.45,max(g9.x,g9.y))*.00006*nr;ro=.42+.14*n1;tc=alb*.55;}
      else if(kind==4){vec2 q=uv*150.;float w1=ns(q*.021).r,w2=ns(q*.062+.4).g;H9+=(w1*.0011+w2*.0006)*smoothstep(.003,.0004,px9);alb*=.72+.5*w1;alb=mix(alb,alb*1.6+vec3(.02,.012,.006),smoothstep(.62,.8,n1)*.5);ro=.36+.22*w2;tc=alb*1.8+.03;}
      else{float w=sin(uv.x*3000.+sin(uv.y*2200.)*.8);H9+=w*.00007*nr;alb*=(1.+w*.05*nr)*(.94+.12*n1);ro=.92;tc=alb*.7;}
      // seams are pressed in and sewn down either side
      float sm=1.;vec2 sw2=vec2(9.);
      if(arm){sm=min(abs(t-.012),abs(kk+.0)+step(.0,vO.z)*9.);sw2=vec2(abs(t-.012)-.0045,uv.x);float hm=cl(21).w>.5?.152:tp==6?.265:.488;float e=hm-t;if(e<.026&&e>-.01){sw2=vec2(min(abs(e-.021),abs(e-.017)),uv.x);H9+=smoothstep(.0245,.022,e)*.0013;}}
      else if(c<4){float sd=abs(vO.z+.004);sm=ax>.1?sd:9.;sw2=vec2(ax>.1?abs(vO.z+.004)-.0045:9.,y);float e=y-hm;if(abs(e-.028)<.012)sw2=vec2(min(abs(e-.031),abs(e-.027)),uv.x);H9+=smoothstep(.034,.031,e)*.0012;if(tp!=1&&tp!=6&&(dt<2||dt==5||dt==7)){float yk=vO.z<0.?1.335:1.352;if(abs(y-yk)<.012){sm=min(sm,abs(y-yk));sw2=vec2(abs(y-yk+.0045),uv.x);}
          vec2 pk=vec2(ax-.085,y-(tp==3||tp==6||dt>0?9.:1.08));if(vO.z>.03&&abs(pk.x)<.05&&abs(pk.y)<.07){float o=abs(pk.x-pk.y*.35);sm=min(sm,o+step(.045,abs(pk.y))*9.);if(abs(pk.y)<.045)sw2=vec2(abs(o-.004),pk.y);}}}
      else{float an=atan(ax-.1,vO.z),o=min(abs(an-1.5708),abs(an+1.5708))*.085;sm=o;sw2=vec2(abs(o-.004),y);float hm=bt==3?.455:.09;float e=y-hm;if(e<.03){sw2=vec2(min(abs(e-.021),abs(e-.017)),uv.x);H9+=smoothstep(.0245,.022,e)*.0013;sm=9.;}
        if(vO.z>.0&&y>.86){float f=length(vec2(ax-.158,(y-.965)*.9));float o2=abs(f-.075);if(ax<.158&&y<.965){sm=min(sm,o2);sw2=vec2(min(abs(o2-.0035),abs(o2-.0075)),f>0.?atan(y-.965,ax-.158)*.075:0.);}if(vO.x>-.004&&vO.x<.032&&y<.955){float o3=abs(vO.x-.026-smoothstep(.885,.868,y)*-.026);if(y>.865)sw2=vec2(o3,y);sm=min(sm,abs(vO.x));}}
        if(vO.z<0.&&y<.955&&y>.8&&bt!=1){vec2 b=abs(vec2(ax-.078,y-.872+max(0.,.02-abs(ax-.078))*.35))-vec2(.041,.044);float o4=max(b.x,b.y);if(abs(o4)<.012){sm=min(sm,abs(o4));sw2=vec2(abs(o4+.0035),b.x>b.y?y:ax);}H9+=smoothstep(.001,-.001,o4)*.0009;}
        if(bt==2&&abs(y-.48)<.09&&vO.z>.0&&abs(ax-.105)<.05){float o5=min(abs(y-.56),abs(y-.4));sm=min(sm,o5);sw2=vec2(abs(o5-.004),ax);}}
      H9-=smoothstep(.0032,.0,sm)*.0009;alb*=1.-.4*smoothstep(.0028+px9,.0006,sm);float s1=st9(sw2.x,sw2.y,px9*.6)*smoothstep(.004,.0012,px9);H9+=s1*.0006;alb=mix(alb,tc,s1*.85);
      H9+=(wn.r-.5)*.0042+(ns(uv*2.3+.6).g-.5)*.0018; // creases
      alb*=.9+.2*wn.g;if(ed<.0035)alb*=.55;
      if(ov.a>0.){alb=mix(alb,ov.rgb,ov.a);ro=mix(ro,om.x,ov.a);me=om.y*ov.a;}
      // wear: cloth pales where it rubs, and picks up dirt from the ground and the hands
      float id=vSl*3.77,wr=arm?smoothstep(.06,.0,abs(t-.27)):c>4?smoothstep(.09,.0,abs(y-.47))*smoothstep(-.02,.08,vO.z)+smoothstep(.07,.0,abs(y-.86))*smoothstep(.0,-.08,vO.z):smoothstep(.03,.0,abs(y-hm-.01)),d1=ns(uv*1.7+id).r,d2=ns(uv*6.3+id).g;alb=mix(alb,alb*1.35+.025,sat(wr*.75*(.35+gr9))*smoothstep(.25,.6,d2));
      float dg=smoothstep(.42,.05,y+.12*(d1-.5))*step(4.5,float(c))+(arm?smoothstep(.3,.5,t)*.5:0.)+.45*smoothstep(.52,.72,d1)+wr*.3;float dk=sat(dg*gr9*1.25)*(.45+.75*d2);alb=mix(alb,vec3(.085,.066,.047),sat(dk));alb=mix(alb,alb*vec3(.45,.4,.36),smoothstep(.66,.7,ns(uv*3.1+id*1.7).r)*gr9*.8);ro=mix(ro,.95,dk*.8);}
    else if(!skin&&c==4){vec2 q=vec2(vO.x+vO.z,y)*3.2;float w1=ns(q).r,w2=ns(q*3.1).g;H9+=(w1*.0008+w2*.0004)*smoothstep(.003,.0004,px9);alb*=.75+.45*w1;ro=.42+.2*w2;float kn=abs(fract((vO.z+.03)/.0215)-.5)*.0215;H9-=smoothstep(.002,.0,abs(kn))*.0004;float e=t-.5;if(e<.03){float s1=st9(min(abs(e-.018),abs(e-.023)),vO.z+kk,px9)*smoothstep(.004,.0012,px9);alb=mix(alb,alb*1.9+.05,s1);H9+=s1*.0005-smoothstep(.002,.0,abs(e-.02))*.0006;}}
    if(!arm&&hm>.98&&abs(y-.985)<.016){alb=vec3(.035,.028,.022);ro=.45;if(ax<.022&&vO.z>0.){alb=vec3(.6,.56,.45);me=1.;ro=.25;}}
    if(skin&&arm&&vO.x>0.&&abs(t-.458)<.013&&fract(vSl*.618)>.45){float kk=dot(a,vec2(.866,-.5));alb=vec3(.045,.032,.024);ro=.5;ss=0.;H9+=.002;float f=length(vec2(t-.458,vO.z));if(kk>0.&&abs(t-.458)<.0125){alb=mix(alb,vec3(.6,.6,.58),smoothstep(.019,.018,f));if(f<.015)alb=vec3(.02);me=step(f,.0185)*step(.0145,f);ro=.2;}}
    else if(skin){float n1=ns(vO.xy*2.2+vO.z).r;alb*=.9+.2*n1;alb=mix(alb,alb*vec3(1.08,.86,.82),smoothstep(.5,.75,ns(vO.yz*1.4+vO.x).g)*.4);H9+=(ns(vO.xy*11.+vO.z*9.).r-.5)*.00035;}}
  else if(vB>.5){float sx=sign(vO.x),f1=cl(3).a,f2=cl(18).x,id=vSl*7.13;vec3 sk=vC;float fr=smoothstep(.035,.07,vO.z);vec4 n0=ns(vO.xy*2.1+vO.z*1.3+id),n1=ns(vec2(atan(vO.x,vO.z)*.5,y*4.)+id*.1),n2=ns(vec2(atan(vO.x,vO.z)*3.1,y*24.));
    float lum=dot(sk,vec3(.33)),pale=smoothstep(.05,.45,lum);alb*=.9+.2*n0.r;
    // blood nearer the surface on cheeks, nose, ears and lips; cooler round the eyes and jaw
    float ck=smoothstep(.034,.0,length(vec2(ax-.047,y-1.578)))*fr,ns9=smoothstep(.018,.0,length(vec2(vO.x,y-1.578)))*step(.09,vO.z),er=smoothstep(.07,.076,ax)*step(1.56,y)*step(y,1.64);alb=mix(alb,alb*vec3(1.12,.76,.7),min(1.,ck*.55*(.6+n0.g*.8)+ns9*.55+er*.6)*mix(.4,1.,pale));
    float eye=length(vec2(ax-.0315,(y-1.609)*1.25));alb*=1.-vec3(.1,.15,.13)*smoothstep(.024,.0145,eye)*fr;alb*=1.-.1*smoothstep(1.56,1.52,y)*fr;
    alb=mix(alb,alb*vec3(.62,.45,.36),smoothstep(.72,.8,ns(vO.xy*31.+id).b)*.22*pale*fr); // freckles and marks
    // lips
    vec2 lp=vec2(ax/.0235,(y-1.5475)/(y>1.5475?.0088-.0016*smoothstep(.006,.0,ax):.0098));float li=smoothstep(1.08,.86,length(lp))*step(.07,vO.z);alb=mix(alb,sk*vec3(.82,.5,.46)+vec3(.02,.0,.0),li*.75);ro=mix(.47,.34,li);H9-=li*abs(sin(vO.x*1500.+n2.r*3.))*.00016;
    float gap=smoothstep(.0016,.0005,abs(y-1.5475-ax*ax*3.))*step(ax,.0225)*step(.07,vO.z);alb=mix(alb,vec3(.045,.012,.01),gap*.92);
    alb*=1.-.85*smoothstep(1.2,.7,length(vec2(ax-.0056,y-1.5685)/vec2(.0036,.0026)))*step(.095,vO.z); // nostrils
    // brow hairs and lashes
    float by9=1.6355+.0045*smoothstep(.012,.038,ax)-.006*smoothstep(.04,.056,ax),bw=smoothstep(.0052,.0022,abs(y-by9)*mix(1.,1.7,smoothstep(.03,.054,ax)))*smoothstep(.0095,.0135,ax)*smoothstep(.057,.05,ax)*fr;float bh=ns(vec2((ax*1.1-(y-by9)*.9)*17.,(y+ax*.3)*3.)).r;vec3 hc=mix(cl(8).rgb,vec3(.03,.02,.015),.35);alb=mix(alb,hc*.7,bw*smoothstep(.3,.62,bh+.12)*.9);H9+=bw*bh*.0008;
    vec2 e9=vec2(ax-.0315,y-1.6105);float op9=length(vec2(e9.x+.0004,0.)/.0128),lid=length(vec2((e9.x+.0004)/.0128,(e9.y+.0004+e9.x*e9.x*5.)/.0046));alb=mix(alb,vec3(.02,.013,.01),smoothstep(1.3,1.02,lid)*step(.07,vO.z)*(e9.y>-.001?.9:.35));alb=mix(alb,sk*vec3(.8,.42,.38),smoothstep(1.55,1.25,lid)*.25*step(.07,vO.z));
    // pores, crow's feet, forehead and smile lines
    float ag=.35+.65*fract(id*1.37);H9+=(n2.r-.5)*.00042*smoothstep(.002,.0003,px9)+(n0.b-.5)*.0009;H9-=fr*ag*.00022*smoothstep(.3,.0,abs(fract((y-1.65)/.0085+n1.r*.8)-.5))*smoothstep(1.645,1.655,y)*smoothstep(1.685,1.675,y);
    float sm9=abs(ax-.021-(1.576-y)*.62+(n1.g-.5)*.003);H9-=smoothstep(.004,.0,sm9)*step(1.54,y)*smoothstep(1.581,1.572,y)*step(.05,vO.z)*.0006*(.4+ag*.6);H9-=smoothstep(.3,.0,abs(fract(atan(y-1.609,ax-.046)*3.2)-.5))*smoothstep(.046,.05,ax)*smoothstep(.066,.056,ax)*smoothstep(.018,.008,abs(y-1.609))*.00022*ag;H9-=smoothstep(.0016,.0,abs(eye-.0205))*step(1.6105,y)*.0007*step(.06,vO.z);
    // shaved skin and the roots of the hair, so it grows out of the head instead of sitting on it
    bool hh=(int(f1+.5)&62)!=0||bt9(f2,20)||bt9(f2,21);float s9=smoothstep(.001,.02,y-line9(vO)+(n1.r-.5)*.012),gr=ns(vO.xy*24.+vO.z*21.).r;if(hh)alb=mix(alb,cl(8).rgb*.55,s9*(bt9(f1,3)?.62+.2*gr:.92));
    float bd=bt9(f1,14)||bt9(f2,23)?.9:bt9(f2,22)?.75*smoothstep(.032,.024,ax):step(.45,fract(id*2.71))*.33;bd*=chop9(vO)*(.65+.7*gr);alb=mix(alb,mix(cl(8).rgb,vec3(.04,.03,.025),.3)*.7,sat(bd));ro+=s9*.15;ss=.6;}
  else if(vB<.5&&ax>.016&&length(vec3(ax-.0315,y-1.6105,vO.z-.0835))<.0136&&vM.x<.07){ // eyes: white with veins, a ringed iris that glances about, a wet front
    float g9=floor(cl(22).w/16.)/15.-.5;vec2 e=vec2(vO.x-sign(vO.x)*.0315-g9*.0052,y-1.6105);float r=length(e),an=atan(e.y,e.x),id=vSl*7.13;vec3 ir=mix(vec3(.16,.075,.03),mix(vec3(.12,.2,.28),vec3(.12,.17,.08),step(.5,fract(id*3.3))),step(.62,fract(id*1.9)));float fb=ns(vec2(an*2.,r*9.)).r;alb=vec3(.5,.45,.41);alb=mix(alb,vec3(.6,.2,.16),smoothstep(.62,.72,ns(e*22.+id).r)*.35*smoothstep(.005,.011,r));float I=smoothstep(.0064,.0058,r);alb=mix(alb,ir*(.55+1.1*fb)*(1.-.75*smoothstep(.0044,.0062,r)),I);alb=mix(alb,vec3(.004),smoothstep(.0028,.0024,r));alb*=mix(.42,1.,smoothstep(.0052,.0005,y-1.6105))*mix(1.,.6,smoothstep(.007,.0125,abs(e.x)));ro=.045;ss=.25;me=0.;}
  else if(abs(vM.w-.05)<.004&&y>1.36){hair9=true;float cu=step(.8,vM.x),ph=atan(vO.x,vO.z+.025);vec2 q=cu>.5?vO.xy*7.+vO.z*5.:vec2(ph*4.6+vO.x*3.,y*.9+vO.z*.5);if(y>1.7&&cu<.5)q=vec2(vO.x*34.,vO.z*1.1);float a1=ns(q).r,a2=ns(q*vec2(2.7,1.)+.37).g,st=a1*.6+a2*.4;H9+=(st-.5)*.0032;alb=alb*(.9+2.2*st)+vec3(.006,.004,.003);alb=mix(alb,alb*vec3(1.35,1.15,.95),smoothstep(.6,.8,a2)*.4);ro=.8;hs9=(cu>.5?.25:1.)*smoothstep(.3,.7,st);ss=.12;}
  else if(y<.2&&vM.y<.5&&vM.z==0.){float g8=float(int(cl(1).a+.5)>>9)/15.;vec4 n=ns(vO.xy*4.+vO.z*3.3),n2=ns(vO.xz*9.+y*7.);H9+=(n.r-.5)*.0006+(n2.g-.5)*.00035;int dt=(int(cl(1).a+.5)>>3)&63;if((dt==1||dt==2||dt==5||dt==8)&&int(cl(18).y+.5)==0&&alb.r>.3&&alb.b<.12&&alb.g<.25){alb=fract(vSl*.37)>.4?vec3(.022,.02,.02):vec3(.075,.032,.016);ro=.24;}alb*=.82+.3*n.r;alb=mix(alb,alb*1.5+.03,smoothstep(.6,.75,n2.r)*.4);alb=mix(alb,vec3(.1,.08,.058),smoothstep(.03,-.09,y+.05*(n.g-.5))*(.18+.6*g8)*(.5+.7*n.b));ro=mix(ro,.9,.3*n2.b);}
  else{vec4 n=ns(vO.xy*1.7+vO.z*1.3);alb*=.82+.36*n.r;N=normalize(N+(n.rga-.5)*.3*fxNormal*step(.3,ro));}
  vec4 p95=cl(24);if(p95.w>.5&&distance(cameraPosition,vW)<120.){vec4 pc=cl(25);int A=int(p95.x+.5),B=int(p95.y+.5),pp=0;vec2 u=vec2(atan(vO.x,vO.z)*.17,y);vec3 bs=cl(7).rgb;float hd=1.;
    if(vB>.5&&y<1.47){vec2 a=vec2(ax-.17,1.35-y);float t=dot(a,vec2(.5,.866)),kk=dot(a,vec2(.866,-.5));bool arm=t>-.02&&abs(kk)<.12&&ax>.15+max(0.,1.2-y)*.12&&y>.72;bool sn=ss>.4;if(arm){u=vec2(atan(kk,vO.z)*.055,t);if(t<.05&&!sn)u=vec2(atan(vO.x,vO.z)*.17,y);pp=sn?(B>>10):t<.05?A&31:t<.5?(A>>5)&31:A>>10;bs=sn?bs:cl(t<.05?1:t<.5?3:4).rgb;}else if(y>.9){pp=sn?(B>>10):A&31;bs=sn?bs:cl(1).rgb;if(!sn&&y<.95){pp=distance(alb,cl(5).rgb)<distance(alb,cl(1).rgb)?B&31:pp;}}else{u=vec2(atan(ax-.1,vO.z)*.085,y);pp=sn?(B>>10):B&31;bs=sn?bs:cl(5).rgb;}}
    else if(vB>.5){pp=B>>10;u=vec2(atan(vO.x,vO.z)*.085,y);hd=smoothstep(.016,.03,length(vec2(ax-.0315,(y-1.609)*1.2)))*smoothstep(.022,.034,length(vec2(vO.x,(y-1.5475)*1.5))+step(vO.z,.05));}
    else if(y<.2&&vM.y<.5&&vM.z<.01){pp=(B>>5)&31;u=vec2(vO.z,y+ax*.6);bs=max(vC,vec3(.04));}
    else if(y>1.5&&!hair9&&vM.x>.3&&vM.y<.6&&distance(vC,cl(8).rgb)>.004){pp=int(p95.z+.5);u=vec2(atan(vO.x,vO.z)*.1,y);bs=max(vC,vec3(.04));}
    if(pp>0){vec2 m=pat95(pp,u,vO,pc.a);if(bs==cl(7).rgb){hd*=.86;m.y*=.8;}alb=pmx95(alb,bs,pc.rgb,m,hd);}}
  if(distance(cameraPosition,vW)<45.){float wd=9.,sk=0.,dep=0.;for(int k=0;k<5;k++){vec4 w=cl(10+k);if(w.w<.004)continue;vec3 q=vO-w.xyz;if(dot(q,q)>.2)continue;vec3 s=q;if(s.y<0.)s.y*=.5;float l=length(q)/w.w;sk=max(sk,1.-smoothstep(.9,2.1,length(s)/w.w));if(l<wd){wd=l;dep=w.w;}}
    if(wd<4.||sk>0.){vec4 n=ns(vO.xy*2.6+vO.z*1.9),n2=ns(vO.zy*7.+vO.x*5.);float q=wd+(n.r-.5)*.75+(n2.g-.5)*.3;bool cloth=vB>.5&&y<1.47&&ss<.3;vec3 bl=vec3(.17,.006,.004);
      alb=mix(alb,bl*.55,smoothstep(.25,.7,sk*(.75+n.r*.7))*.92);ro=mix(ro,.3,sk*.8);
      if(q<1.3){vec3 sc=cl(7).rgb;float wt=.22;
        if(q>1.02){alb=cloth?alb*.35:sc*vec3(.75,.35,.3);} // the frayed edge of the cloth, or bruised skin
        else if(q>.86)alb=mix(sc,vec3(.4,.05,.035),.45);
        else if(q>.76)alb=vec3(.62,.42,.16)*(.8+.4*n2.r); // fat
        else{float fb=.5+.5*sin((vO.y*1.0+vO.x*.35+n.g*.03)*620.);alb=mix(vec3(.2,.012,.01),vec3(.42,.05,.035),fb*.6+n2.r*.4);float in2=smoothstep(.55,.4,q)*step(.045,dep);
          if(in2>0.){bool tor=ax<.17&&y>.93&&y<1.42,gut=tor&&y<1.17;vec3 I;
            if(gut){float co=abs(sin(vO.y*95.+sin(vO.x*70.)*1.6+n.r*3.));I=mix(vec3(.13,.015,.02),vec3(.6,.27,.24),smoothstep(.15,.7,co));wt=.12;}
            else if(tor){float rb=smoothstep(.35,.6,abs(sin(vO.y*88.+ax*9.)));I=mix(vec3(.3,.05,.06),vec3(.72,.64,.48),rb);if(rb<.4)I=mix(I,vec3(.5,.16,.17),n2.b);}
            else I=mix(vec3(.74,.67,.52),vec3(.4,.1,.06),smoothstep(.45,.75,n2.r))*(.75+.4*n.b);
            alb=mix(alb,I,in2);}}
        float ri=smoothstep(.0,.08,abs(q-.86))*.5+.5;alb*=ri;vec3 rel=normalize(cross(dFdx(vW),dFdy(vW))+1e-6);N=normalize(N+(n2.rga-.5)*.9*fxNormal);if(q<1.02){ro=wt;ss=.15;me=0.;}}}}
  if(H9!=0.&&gl_FrontFacing)N=bump9(N,H9);
  float bu0=cl(6).a,bu=max(bu0,0.),fr57=bu0<0.&&bu0>-.5?bu0*-2.1:0.;if(fr57>.01){float n=ns(vO.xy*1.3+vO.z).r*.6+ns(vO.xz*4.1).g*.4,m=smoothstep(n*1.05,n*1.05-.22,fr57*1.25-.12);alb=mix(alb,vec3(.7,.88,.97),m*.88);}if(bu0<-1.5){float f=1.-abs(dot(N,V));f=f*f;gl_FragColor=vec4(vec3(.004,.012,.04)+vec3(.12,.5,1.2)*f*1.1,1.);return;}if(bu0<-.5){vec3 q=vO*vec3(1.,1.,1.)*1.0;vec4 n1=ns(q.xy*.9+q.z*.7),n2=ns(q.xy*3.1-q.z*2.3);vec3 I=normalize(N+(n1.rga-.5)*.9+(n2.rga-.5)*.35);float f=pow(1.-max(dot(I,V),0.),3.);float ck=smoothstep(.035,.0,abs(n1.r-.5))+smoothstep(.02,.0,abs(n2.g-.5))*.5;vec3 b=mix(vec3(.2,.48,.66),vec3(.62,.85,.96),n2.r)*.55+alb*.16;vec3 c=light(vW,I,G,V,b,.07,0.,1.,.55,.45)+vec3(.55,.8,.95)*(f*.75+ck*.35)*(.25+.75*(1.-uNight*.7));gl_FragColor=vec4(finish(c,vW),1.);return;}alb=mix(alb,alb*.08,bu*smoothstep(-.12,.2,bu*1.5-ns(vO.xy*1.1+vO.z*.8).r*.75));float e=vM.z;if(e<0.)e=-e*(.15+.85*uNight);
  float ao=1.-.45*smoothstep(.16,.02,abs(ax-.17))*step(1.05,y)*step(y,1.32)*step(.5,vB)-.3*smoothstep(.06,.0,ax)*step(y,.88)*step(.5,vB);
  if(!gl_FrontFacing&&vB>.5&&y<1.47)alb*=.35;vec3 c=light(vW,N,G,V,alb,ro,me,ao,ss,hair9?.08:.05);if(hair9){vec3 T=normalize(vec3(0.,-1.,0.)-N*dot(vec3(0.,-1.,0.),N)+vec3(1e-4));vec3 Hh=normalize(uKeyDir+V);float th=dot(T,Hh),s1=pow(max(1.-th*th,0.),42.),t2=dot(normalize(T+N*.12),Hh),s2=pow(max(1.-t2*t2,0.),14.);c+=uKeyCol*hs9*max(dot(G,uKeyDir)*.8+.2,0.)*shadow(vW,G)*(s1*.005*(alb*6.+.3)+s2*.12*alb);}c+=alb*e;c=finish(c,vW);if(cl(0).a>.5)c=vec3(1.15);gl_FragColor=vec4(c,1.);}`;

GLSL.scrVS = `varying vec2 vU;varying vec3 vW;void main(){vU=normal.xy/vec2(19.5,14.5);vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
GLSL.scrFS = GLSL.common + `varying vec2 vU;varying vec3 vW;void main(){vec2 u=vU;float t=uTime*.14,k=floor(t),f=fract(t);vec2 px=floor(u*vec2(78.,58.))/vec2(78.,58.);float h1=hash(vec2(k,1.)),h2=hash(vec2(k,2.));vec3 A=.5+.5*cos(6.28*(h1+vec3(0.,.33,.67))),B=.5+.5*cos(6.28*(h1+.45+vec3(0.,.33,.67)));float m;if(h2<.25)m=step(.0,sin(length(px*vec2(1.34,1.))*14.-uTime*4.));else if(h2<.5)m=step(.5,fract((px.x+px.y)*3.-uTime*.7));else if(h2<.75)m=step(length(px*vec2(1.34,1.)-vec2(sin(uTime*1.3)*.7,cos(uTime*1.7)*.4)),.42);else m=step(abs(px.y-sin(px.x*5.+uTime*2.5)*.45),.18);vec3 c=mix(B*.35,A*1.3,m);c=mix(c,vec3(1.),step(.985,f));vec2 g=abs(fract(u*vec2(78.,58.))-.5);float fw=fwidth(u.x*78.);c*=mix(1.-.6*smoothstep(.3,.5,max(g.x,g.y)),.75,smoothstep(.5,1.5,fw));c*=step(max(abs(u.x),abs(u.y)),.985);gl_FragColor=vec4(finish(c*(1.1+1.9*uNight),vW),1.);}`;

// ---------- shrink and enlarge rays: two strands wound round a bright core, running inward or outward ----------
GLSL.ryVS = `attribute vec3 aK;uniform float uTime;varying vec2 vU;varying vec3 vK;void main(){vU=uv;vK=aK;vec3 p=position;float t=uv.y,g=aK.x>0.?mix(.9,clamp(2.4+aK.z*.75,2.4,13.),pow(t,.8)):mix(clamp(1.8+aK.z*.42,1.8,6.5),.22,pow(t,.7));g*=1.+.2*sin(t*aK.z*3.2-aK.x*uTime*22.)*smoothstep(0.,.08,t);p.xz*=g;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(p,1.);}`;
GLSL.ryFS = `precision highp float;varying vec2 vU;varying vec3 vK;uniform float uTime;void main(){vec3 c=vK.x<0.?vec3(.08,.62,1.):vec3(1.,.16,.6);float y=vU.y*vK.z,s=vU.x*6.2832,w=y*5.-uTime*26.*sign(vK.x);float a=pow(.5+.5*sin(s+w),5.),b=pow(.5+.5*sin(s-w*.7+2.),7.),p=.6+.4*sin(y*2.2-uTime*17.*sign(vK.x));float o=clamp(a+b*.8+.16,0.,1.)*vK.y;gl_FragColor=vec4((c*(a*3.2+.35)+vec3(1.)*b*1.1)*p*vK.y,o*.85);}`;
GLSL.liftVS = `varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.liftFS = GLSL.common + `varying vec2 vU;varying vec3 vN,vV;void main(){float t=uTime,f=pow(1.-vU.y,1.7),rim=.35+.65*pow(1.-abs(dot(normalize(vN),vV)),1.5);float r=smoothstep(.12,.0,abs(fract(vU.y*5.-t*1.6)-.5)*1.4)*.9,s=texture2D(uNoise,vec2(vU.x*3.,vU.y*.5-t*.5)).r;vec3 c=mix(vec3(.35,.2,1.),vec3(.25,.65,1.),vU.y)*(rim*.5+r*.55+pow(s,3.)*1.2)*f*(.9+1.2*uNight);gl_FragColor=vec4(c,0.);}`;
GLSL.leafFS = GLSL.leafFS.replace(/if\(u\.x<1\.\)\{[\s\S]*?\n  else\{/, `if(u.x<1.){vec2 p=u; // a clump of many small leaves rather than one big one
    for(int i=0;i<46;i++){float k=float(i);vec2 h=h2(vec2(k,3.7),1.),h3=h2(vec2(k,9.1),2.);float R=.37*sqrt(h.x),an=h.y*6.2832;vec2 c=vec2(.5)+R*vec2(cos(an),sin(an)*1.08);float a=an+(h3.x-.5)*2.2;vec2 d=vec2(cos(a),sin(a)),q=p-c;float L=.105+.05*h3.y,x=dot(q,d)/L+.4,y=dot(q,vec2(-d.y,d.x))/L;if(x<0.||x>1.)continue;float w=.31*sin(3.1416*pow(x,.8)),m=smoothstep(w,w-.05,abs(y));if(m>.3){al=max(al,m);float v=smoothstep(.035,.0,abs(y))*.8+.25*smoothstep(.2,.05,abs(fract(x*5.-abs(y)*3.)-.5));th=clamp(.2+v,0.,1.);tn=.22+.62*h3.x+.22*(1.-R/.37)*0.+.12*x;}}}
  else{`);

GLSL.ballVS = `varying vec3 vO,vNo,vV,vCo;void main(){vO=position;vCo=instanceColor;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vNo=normalize(mat3(m)*normal);vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.ballFS = GLSL.common + `varying vec3 vO,vNo,vV,vCo;void main(){vec3 V=normalize(vV),N=normalize(vNo);if(dot(N,V)<0.)N=-N;vec3 o=normalize(vO);float f=pow(1.-dot(N,V),2.6),eq=smoothstep(.17,.15,abs(o.y)),st=step(.0,sin(atan(o.z,o.x)*6.))*smoothstep(.86,.84,abs(o.y));float band=max(eq,smoothstep(.05,.035,abs(abs(o.y)-.62)));vec3 W=cameraPosition-vV;vec3 c=light(W,N,N,V,mix(vCo*.8,vec3(.9),step(.5,eq)*step(.0,sin(atan(o.z,o.x)*10.))),.12,0.,1.,.2,.6);float a=clamp(.13+st*.16*step(0.,o.y)+band*.62+f*.6,0.,.94);c=mix(vCo*.55*(uSkyHor+.25),c,clamp(band+f*.5+.25,0.,1.))+envr(reflect(-V,N),.05,W)*f*.8;vec3 H=normalize(uKeyDir+V);c+=uKeyCol*pow(max(dot(N,H),0.),240.)*2.5;gl_FragColor=vec4(finish(c,W),a);}`;

GLSL.shkVS = `attribute float aS;varying vec3 vN,vV;varying float vS;void main(){vS=aS;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.shkFS = `precision highp float;varying vec3 vN,vV;varying float vS;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float a=(pow(f,5.)*1.1+smoothstep(.93,1.,f)*.8)*vS;gl_FragColor=vec4(vec3(1.,.86,.68)*a*.75,1.);}`;
GLSL.scoVS = `varying vec2 vU;varying vec3 vW;varying float vR;void main(){vU=uv-.5;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vR=instanceMatrix[3].x*.37;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.scoFS = GLSL.common + `varying vec2 vU;varying vec3 vW;varying float vR;void main(){float r=length(vU)*2.,a=atan(vU.y,vU.x);float n=ns(vU*1.3+vR).r,m=ns(vec2(a*.6,vR)).r;float k=smoothstep(1.,.25,r+(n-.5)*.5+(m-.5)*.5);if(k<.01)discard;gl_FragColor=vec4(finish(vec3(.012,.011,.01)*(uSkyHor+.2),vW),k*.86);}`;

GLSL.adVS = `attribute vec2 aC;varying vec2 vU;varying vec3 vW,vNo;flat out vec2 vI;void main(){vU=vec2(uv.x,1.-uv.y);vI=aC;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(modelMatrix*instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.neoFS = GLSL.common + `uniform sampler2D uAd;varying vec2 vU;varying vec3 vW,vNo;flat in vec2 vI;void main(){if(!gl_FrontFacing)discard;float id=floor(vI.x),gl=fract(vI.x)/.9,b=vI.y;vec2 c=vec2(mod(id,4.),floor(id/4.));vec3 t=texture2D(uAd,(c+clamp(vU,.004,.996))*.25).rgb,a=pow(t,vec3(1.7));float l=max(a.r,max(a.g,a.b));if(l<.006)discard;float m=min(t.r,min(t.g,t.b));vec3 hu=pow(max(t-m*.85,0.),vec3(1.3));/* gas gone, coating still lit: no white core, only the colour */vec3 q=mix(a*b,hu*.55*gl,sat((gl-b)*1.4));gl_FragColor=vec4(finish(q*mix(1.1,2.9/(1.+1.5*dot(q,vec3(.25,.65,.1))),uNight),vW)*smoothstep(0.,.05,l),l*.55);}`;
GLSL.posFS = GLSL.common + `uniform sampler2D uAd;varying vec2 vU;varying vec3 vW,vNo;flat in vec2 vI;void main(){if(!gl_FrontFacing)discard;float i=vI.x;vec2 vV=vec2(vU.x,1.-vU.y);vec4 a=textureGrad(uAd,(vec2(mod(i,4.),floor(i/4.))+clamp(vV,.01,.99))*.25,dFdx(vV)*.25,dFdy(vV)*.25);float w=ns(vW.xz*.4+vW.y*.6).r;if(i<7.5)a.a*=smoothstep(.2,.42,w+.12);if(a.a<.04)discard;vec3 N=normalize(vNo),V=normalize(cameraPosition-vW),al=pow(a.rgb/max(a.a,.2),vec3(2.2))*(.62+.3*w);float ro=.75;slope(vW,N,1.,al,ro);gl_FragColor=vec4(finish(light(vW,N,N,V,al,ro,0.,.95,0.,.1),vW),a.a*.95);}`;
GLSL.adFS = GLSL.common + `uniform sampler2D uAd;varying vec2 vU;varying vec3 vW,vNo;flat in vec2 vI;
vec3 ad(float i,vec2 u){i=mod(i,16.);vec2 c=vec2(mod(i,4.),floor(i/4.));return pow(textureGrad(uAd,(c+clamp(u,.006,.994))*vec2(.25),dFdx(vU)*.25,dFdy(vU)*.25).rgb,vec3(2.2));}
void main(){if(!gl_FrontFacing)discard;vec3 N=normalize(vNo),V=normalize(cameraPosition-vW);vec2 u=vU;float t=uTime/7.+vI.x*.37,k=floor(t),f=smoothstep(.9,1.,fract(t));vec3 a;
if(vI.y>.5){vec2 q=vec2(u.x,u.y);float s=step(1.-f,q.x);a=mix(ad(vI.x+k,q+vec2(f,0.)),ad(vI.x+k+1.,q-vec2(1.-f,0.)),s);}else a=ad(vI.x,u);
vec3 c=light(vW,N,N,V,a*.85,.45,0.,1.,0.,.3)+a*mix(vI.y>.5?.35:.04,vI.y>.5?1.5:1.05,uNight);if(vI.y>.5){vec2 g=abs(fract(u*vec2(160.,80.))-.5);c*=1.-.3*smoothstep(.3,.5,max(g.x,g.y))*smoothstep(26.,8.,distance(cameraPosition,vW));}gl_FragColor=vec4(finish(c,vW),1.);}`;
GLSL.flagVS = `attribute float aE8;varying vec2 vU;varying vec3 vW,vNo,vC;flat out float vT;uniform float uTime,uWind;void main(){vU=vec2(uv.x,1.-uv.y);vT=aE8;vC=instanceColor;vec3 p=position,n=normal;if(abs(normal.z)>.5){float x=p.x,a=x*.85-uTime*(3.+uWind),h=.13*x*min(.5+uWind*.4,1.3);p.z+=sin(a)*h;p.y+=sin(a*.5)*h*.2-x*x*.012;n=normalize(vec3(-cos(a)*.85*h,0.,1.));}vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.flagFS = GLSL.common + `uniform sampler2D uEm;varying vec2 vU;varying vec3 vW,vNo,vC;flat in float vT;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);if(dot(N,V)<0.)N=-N;vec2 u=vec2((vU.x-.5)*1.6+.5,vU.y);float e=u.x>0.&&u.x<1.?texture2D(uEm,vec2((vT+u.x)/3.,u.y)).a:0.;float b=step(.94,max(abs(vU.y-.5)*2.,vU.x));vec3 a=mix(vC,vec3(.92),max(e,b));gl_FragColor=vec4(finish(light(vW,N,N,V,a,.8,0.,1.,.5,.2)+a*(.12+.3*uNight),vW),1.);}`;
GLSL.ringFS = GLSL.common + `uniform sampler2D uEm;varying vec2 vU;varying vec3 vW,vNo,vC;flat in float vT;void main(){vec2 q=vU-.5;float r=length(q)*2.;float g=smoothstep(.97,.94,r)*smoothstep(.84,.87,r);float d=step(.35,fract(atan(q.y,q.x)*3.5));vec2 u=q*1.75+.5;float e=max(abs(q.x),abs(q.y))<.285?texture2D(uEm,vec2((vT+u.x)/3.,u.y)).a:0.;float n=ns(vW.xz*.4).r;float a=max(g*(.55+.45*d),e*.9)*smoothstep(.22,.5,n);if(a<.02)discard;gl_FragColor=vec4(finish(light(vW,vec3(0,1,0),vec3(0,1,0),normalize(cameraPosition-vW),vC,.7,0.,1.,0.,0.)+vC*(.15+.5*uNight),vW),a*.92);}`;
GLSL.hbVS = `varying float vY;varying vec3 vC,vN,vV;void main(){vY=position.y;vC=instanceColor;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(vec3(normal.x,0.,normal.z));vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.hbFS = `precision highp float;varying float vY;varying vec3 vC,vN,vV;uniform float uTime,uNight;void main(){float d=length(vV.xz),f=pow(abs(dot(vN,normalize(vec3(vV.x,0.,vV.z)))),1.6);float a=f*pow(1.-vY,1.5)*(.42+.06*sin(uTime*2.-vY*30.))*smoothstep(3.,16.,d);gl_FragColor=vec4(vC*(.9+.9*uNight)+.08,a);}`;

GLSL.bldDF = `precision highp float;varying vec3 vW;varying vec3 vL;flat in vec3 vN;flat in vec3 vS;flat in vec4 vI;flat in float vB;
uniform sampler2D uDmg;flat in vec2 vD9;void gone9(vec3 l,vec3 S,vec3 n){if(vD9.x<.5)return;ivec3 m=max(ivec3(1),ivec3(floor(S/vec3(3.2,4.,3.2)+.5)));ivec3 c=clamp(ivec3(floor((l+vec3(S.x*.5,0.,S.z*.5))/S*vec3(m)-n*.5)),ivec3(0),m-1);if(texelFetch(uDmg,ivec2(c.x+m.x*c.z,(int(vD9.x+.5)-1)*48+c.y),0).r<.5)discard;}
`+GLSL.packFS.replace('precision highp float;','').replace('void main(){','void main(){gone9(vL,vS,vN);');
// the torn insides of a building: rooms open to the air, slab edges with the steel showing, bare floors
GLSL.cutVS = `attribute vec3 iP,iN;attribute vec2 iD;attribute vec4 iC;
uniform vec4 uFal[6],uFalC[6];vec3 fall9(vec3 w,float f){if(f<.5)return w;int i=int(f+.5)-1;vec4 a=uFal[i];vec3 c=vec3(uFalC[i].x,a.w,uFalC[i].y),q=w-c;float s=sin(a.y),k=cos(a.y);q.yz=vec2(q.y*k-q.z*s,q.y*s+q.z*k);s=sin(a.z);k=cos(a.z);q.xy=vec2(q.x*k-q.y*s,q.x*s+q.y*k);return c+q+vec3(0.,a.x,0.);}
varying vec3 vW;varying vec2 vF;flat out vec3 vN;flat out vec2 vD;flat out vec4 vC;
void main(){vN=iN;vD=iD;vC=iC;vF=position.xy+.5;vec3 T=abs(iN.x)>.5?vec3(0,0,1):vec3(1,0,0),B=abs(iN.y)>.5?vec3(0,0,1):vec3(0,1,0);vW=fall9(iP+T*position.x*iD.x+B*position.y*iD.y,iC.w);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
GLSL.cutFS = GLSL.common + GLSL.room + `
varying vec3 vW;varying vec2 vF;flat in vec3 vN;flat in vec2 vD;flat in vec4 vC;uniform sampler2D uConc;
void main(){cut62(vW);vec3 V=normalize(cameraPosition-vW),N=vN;if(dot(V,N)<0.)N=-N;vec3 T=abs(vN.x)>.5?vec3(0,0,1):vec3(1,0,0),B=abs(vN.y)>.5?vec3(0,0,1):vec3(0,1,0);
  vec2 tu=vec2(dot(vW,T),dot(vW,B));vec4 d=texture2D(uConc,tu*.2),n=ns(tu*.11+vC.xy*.13),n2=ns(tu*.4);vec3 Nn=bump(N,T,B,d.rg*2.-1.,1.);
  vec3 alb=vec3(.3,.285,.26)*(.55+.8*n.r);float ro=.9,mt=0.;vec3 col;
  if(abs(vN.y)>.5){float e=min(min(vF.x,1.-vF.x)*vD.x,min(vF.y,1.-vF.y)*vD.y);
    if(vN.y>0.){alb=mix(alb,vec3(.2,.17,.14),smoothstep(.45,.6,n.g));alb*=.6+.6*step(.42,n2.r);}else{alb*=.55;}
    col=light(vW,Nn,N,V,alb,ro,0.,.75,0.,.1);
  }else{float j=(n2.r-.5)*.14,y=vF.y+j*.5,x=min(vF.x,1.-vF.x)+j*.35;float slab=max(step(y,.085),step(.925,y)),wall=step(x,.05);
    if(slab+wall>.5){vec2 r=vec2(fract(tu.x*2.2)-.5,(vF.y<.5?vF.y-.045:vF.y-.96)*vD.y*2.2);float bar=slab*step(length(r),.07);alb=mix(alb,vec3(.2,.09,.045),bar);mt=bar*.6;ro=mix(.92,.55,bar);col=light(vW,Nn,N,V,alb,ro,mt,.8,0.,.1);}
    else{vec3 rd=vec3(dot(-V,T),-V.y,dot(V,N));float sd=vC.z+vC.x*.31;col=room(vF,vC.xy,sd,rd,vD,max(litOn(vC.xy,sd)*.8,.12));float e=min(min(y-.085,.925-y)*4.,(x-.05)*3.);col*=.35+.65*smoothstep(0.,.35,e);col+=alb*(uSkyHor*.12+uKeyCol*.03);}
  }
  col*=1.-.28*smoothstep(.45,.95,ns(tu*.045+3.).b);
  gl_FragColor=vec4(finish(col,vW),1.);}`;

// ---------- guns: each surface wears in its own way ----------
GLSL.gunVS = `uniform float uVmK;uniform mat4 uMv[4],uSp;attribute vec3 aCol;attribute vec4 aMat,aG;varying vec3 vW,vNo,vC,vO,vL;varying vec4 vM,vG;
void main(){float mv=floor((aG.w+.5)/16.);vec4 p=vec4(position,1.);vec3 n=normal;vO=position;vL=normal;vG=vec4(aG.xyz,aG.w-mv*16.);
  if(mv>.5){mat4 M=mv<1.5?uMv[0]:mv<2.5?uMv[1]:mv<3.5?uMv[2]:uMv[3];p=M*p;n=mat3(M)*n;}if(vG.w>.5||mv>.5){p=uSp*p;n=mat3(uSp)*n;}
  vec4 w=modelMatrix*p;vW=w.xyz;vNo=normalize(mat3(modelMatrix)*n);vC=aCol;vM=aMat;gl_Position=projectionMatrix*viewMatrix*w;
  gl_Position.xy*=uVmK;gl_Position.z=(gl_Position.z+gl_Position.w)*.05-gl_Position.w;}`;
GLSL.gunFS = GLSL.common + `varying vec3 vW,vNo,vC,vO,vL;varying vec4 vM,vG;uniform sampler2D uTxt;
void main(){if(!gl_FrontFacing){gl_FragColor=vec4(finish(vec3(.004),vW),1.);return;} // where a stock is cut by the eye it reads as solid
  vec3 V=normalize(cameraPosition-vW),N=normalize(vNo),G=N,alb=vC;float id=floor(vG.w+.5),ro=vM.x,me=vM.y,sss=max(vM.w,0.),rim=.55,ao=.95;
  if(id<.5){vec4 n=ns(vO.xy*3.+vO.z*2.);N=normalize(N+(n.rga-.5)*.22*fxNormal*step(vM.y,.5)*step(vM.z,.01));alb*=.8+.4*n.r;ro*=.7+.6*n.g;}
  else{vec3 L=abs(vL);vec2 q=L.x>.6?vO.zy:L.y>.6?vO.zx:vO.xy;vec2 qx=dFdx(vO.zy+vO.x),qy=dFdy(vO.zy+vO.x);
    vec4 a=ns(q*2.3+.17),b=ns(q*9.+a.rg*.05),s=ns(q*vec2(1.3,31.));float e=vG.z,fine=1.-smoothstep(.0008,.003,max(length(qx),length(qy))); // fine grain fades before it can shimmer
    float w=e*smoothstep(.42,.62,a.b*.45+b.r*.55+.07);rim=.22;
    if(id<1.5){ // blued or phosphated steel: brushed along its length, rubbed back to white metal on the edges
      alb*=.82+.36*a.r;ro+=(s.g-.5)*.2+(a.g-.5)*.16;N=normalize(N+(s.rga-.5)*.05*fxNormal);float sc=smoothstep(.7,.76,s.b)*smoothstep(.5,.7,a.a)*.35;w=max(w*.92,sc);alb=mix(alb,vec3(.47,.455,.43),w);ro=mix(ro,.24,w);}
    else if(id<2.5){ro+=(b.g-.5)*.2;N=normalize(N+(ns(q*46.).rga-.5)*.34*fine*fxNormal*(1.-e));alb=alb*(.86+.28*a.r)+w*.035;ro=mix(ro,.34,w*.7);}
    else if(id<3.5){ // walnut: growth rings cut lengthways, open pores, an oil finish that has worn thin where hands go
      float f=ns(q*vec2(.9,4.5)).r*7.+q.y*150.+a.g*3.,g=.5+.5*sin(f),h=.5+.5*sin(f*2.7+b.r*4.);alb=mix(alb*.42,alb*1.55,g*.65+h*.2);alb*=1.-.5*smoothstep(.62,.75,ns(q*vec2(3.,70.)).g)*fine;alb=mix(alb,vec3(.42,.25,.13)*(.7+.5*g),w*.75);ro=mix(ro+(a.b-.5)*.14,.62,w);rim=.4;}
    else if(id<4.5){ro+=(s.g-.5)*.22+(a.r-.5)*.1;N=normalize(N+(s.rga-.5)*.06*fxNormal);alb=alb*(.9+.2*s.r)+w*.12;alb*=1.-.25*smoothstep(.55,.75,a.b);}
    else if(id<5.5){ // paint over alloy: chips along every edge, a few knocks on the flats
      float c=smoothstep(.45,.5,a.b*.4+b.r*.6)*e;c=max(c,smoothstep(.735,.75,b.r*.72+a.g*.28));alb*=.85+.3*a.r;ro+=(b.g-.5)*.22;N=normalize(N+(ns(q*30.).rga-.5)*.12*fine*fxNormal);alb=mix(alb,vec3(.5,.49,.47),c);ro=mix(ro,.3,c);me=mix(me,.95,c);}
    else if(id<6.5){alb*=mix(vec3(1.),vec3(.62,.5,.42),smoothstep(.45,.75,a.r));ro+=(b.g-.5)*.18;}
    else if(id<7.5){ // chequered rubber
      vec2 k=q*vec2(560.,560.);vec2 d=vec2(k.x+k.y,k.x-k.y);N=normalize(N+(vec3(0.,cos(d.x),cos(d.y))*.22)*fine*fxNormal*(1.-e));ao*=1.-.28*fine*(.5+.25*(sin(d.x)+sin(d.y)));alb*=.85+.3*a.r;alb+=w*.02;}
    else if(id<8.5){float f=1.-max(dot(N,V),0.);alb=mix(vec3(.05,.12,.4),vec3(.45,.12,.5),smoothstep(.0,.55,f));alb=mix(alb,vec3(.1,.45,.3),smoothstep(.5,.95,f));}
    else{vec2 u=vG.xy,tx=vec2(1./1024.);float t=texture2D(uTxt,u).r;if(t<.35)discard;
      if(id<9.5){float hx=texture2D(uTxt,u+vec2(tx.x*1.6,0.)).r-texture2D(uTxt,u-vec2(tx.x*1.6,0.)).r,hy=texture2D(uTxt,u+vec2(0.,tx.y*1.6)).r-texture2D(uTxt,u-vec2(0.,tx.y*1.6)).r; // cut into the metal: walls catch light, floor stays dark
        float wl=sat(abs(hx)+abs(hy));alb=mix(alb,vec3(.42,.4,.37),wl*.8);me=mix(.3,.95,wl);ro=.36;N=normalize(N+vec3(0.,hy,-hx)*.7);}
      else alb*=.55+.6*smoothstep(.3,.5,b.r*.6+a.g*.4);}
    if(id<8.5)alb*=mix(1.,.72+.28*smoothstep(.25,.6,b.a*.5+a.a*.5),.7); // handling grime
    ro=clamp(ro,.06,.98);}
  vec3 c=light(vW,N,G,V,alb,ro,me,ao,sss,rim);if(me<.3){float mx=max(c.r,max(c.g,c.b));c*=(min(mx,.45)+.55*(1.-exp(-max(mx-.45,0.)*1.1)))/max(mx,.001);}c+=vC*max(vM.z,0.);gl_FragColor=vec4(finish(c,vW),1.);}`;

// ---------- the testing room ----------
GLSL.roomVS = `varying vec3 vW,vNo;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vNo=-normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.roomFS = GLSL.common + `varying vec3 vW,vNo;uniform vec4 uPl;
float ln(vec2 q,float s,float w){vec2 g=abs(fract(q/s-.5)-.5)*s,d=fwidth(q)+1e-5;vec2 a=(1.-smoothstep(vec2(w),vec2(w)+d*1.3,g))*clamp(s/(d*7.),0.,1.);return max(a.x,a.y);}
void main(){vec3 N=normalize(vNo),p=vW-vec3(1600.,0.,0.);float up=abs(N.y);vec2 q=up>.5?p.xz:abs(N.x)>.5?p.zy:p.xy;
  #ifndef BASIN
  if(N.y>.5&&vW.x>uPl.x&&vW.x<uPl.y&&vW.z>uPl.z&&vW.z<uPl.w)discard;
  float e=min(min(159.5-abs(p.x)+99.*step(.5,abs(N.x)),159.5-abs(p.z)+99.*step(.5,abs(N.z))),min(vW.y+99.*step(.5,N.y),96.-vW.y+99.*step(.5,-N.y)));
  vec3 c=vec3(.8,.81,.83)*(.66+.34*(1.-exp(-e*.09)));
  c*=up>.5?.8:.92;c*=1.-.16*ln(q,1.,.014)-.42*ln(q,10.,.05);
  if(N.y>.5){c*=mix(vec3(.6,.64,.7),vec3(1.),shadow(vW,N));vec3 V=normalize(cameraPosition-vW);c+=envr(reflect(-V,N),.45,vW)*.09*pow(1.-max(dot(V,N),0.),3.);}
  if(N.y<-.5){vec2 k=abs(fract(p.xz/32.)-.5);float l=smoothstep(.31,.3,k.x)*smoothstep(.07,.06,k.y);c=mix(c*.82,vec3(1.7),l);}
  if(up<.5)c*=.93+.05*N.x;
  #else
  vec3 c=vec3(.55,.75,.82)*(1.-.12*ln(q,1.,.02))*(.6+.1*vW.y);
  #endif
  gl_FragColor=vec4(finish(c,vW),1.);}`;
GLSL.poolFS = GLSL.common + `varying vec3 vW,vNo;void main(){vec3 V=normalize(cameraPosition-vW);vec4 a=ns(vW.xz*.021+uTime*.012),b=ns(vW.zx*.047-uTime*.017);vec3 N=normalize(vec3((a.r+b.g-1.)*.22,1.,(a.g+b.b-1.)*.22));float f=.04+.96*pow(1.-max(dot(N,V),0.),5.);vec3 c=mix(vec3(.05,.3,.42),envr(reflect(-V,N),.08,vW),f);gl_FragColor=vec4(finish(c,vW),.62+.3*f);}`;

// ---------- power-up orbs, and what you see of yourself while invisible ----------
GLSL.orbVS = `varying vec3 vW,vNo,vC,vO;void main(){vO=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.orbFS = GLSL.common + `varying vec3 vW,vNo,vC,vO;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);float f=1.-max(dot(N,V),0.),n=ns(vO.xy*.55+uTime*.07+ns(vO.zy*.5-uTime*.05).rg*.35).r,b=smoothstep(.13,.0,abs(n-.5))*.8;float r=f*f*f;vec3 c=vC*(r*2.6+b*1.2+.1)+vec3(1.)*pow(f,7.)*1.2+envr(reflect(-V,N),.05,vW)*.12;gl_FragColor=vec4(finish(c,vW),clamp(.05+r*1.1+b*.3,0.,.95));}`;

// ---------- the spin ball, safe bubbles and speed strips ----------
GLSL.spinVS = `varying vec3 vN,vV,vO,vC;void main(){vO=normalize(position);vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*normal);vV=cameraPosition-w.xyz;vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.spinFS = `precision highp float;varying vec3 vN,vV,vO,vC;uniform float uTime;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV))),a=atan(vO.y,vO.z);float b=smoothstep(.55,1.,sin(a*3.+vO.x*7.))*(1.-vO.x*vO.x);vec3 c=vC*(f*f*2.4+b*2.2)+vec3(1.)*f*f*f*.8;gl_FragColor=vec4(c,clamp(f*f*.8+b*.55,0.,.85));}`;
GLSL.safeVS = `attribute float aF;varying vec3 vN,vV,vO;varying float vF,vY;void main(){vF=aF;vO=normalize(position);vY=position.y;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.safeFS = `precision highp float;varying vec3 vN,vV,vO;varying float vF,vY;uniform float uTime;float hx(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(fract(p)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));vec2 q=vec2(atan(vO.z,vO.x)*4.5,vO.y*7.);float l=smoothstep(.13,.02,hx(q)),w=.5+.5*sin(uTime*1.6-vO.y*7.),rim=smoothstep(.35,.0,vY);vec3 c=vec3(.18,.95,.75)*(f*f*1.1+l*(.25+.35*w)+rim*1.1)+vF*vec3(.5,.9,1.)*(l+.35);gl_FragColor=vec4(c,clamp(.03+f*f*.45+l*.22+rim*.5+vF*.4,0.,.85));}`;
GLSL.boostVS = `attribute vec4 aL;varying vec2 vU;varying vec3 vW;flat out vec4 vL;void main(){vU=uv-.5;vL=aL;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.boostFS = GLSL.common + `varying vec2 vU;varying vec3 vW;flat in vec4 vL;void main(){vec2 p=vU*vL.xy;float up=vL.z,a=up>.5?p.y:abs(p.x),b=up>.5?abs(p.x):abs(p.y),hb=(up>.5?vL.x:vL.y)*.5;float s=fract((a+b*.9)/2.4-uTime*1.7+vL.w),c=smoothstep(.0,.06,s)*smoothstep(.46,.4,s);vec2 e=vL.xy*.5-abs(p);float ed=smoothstep(.16,.1,min(e.x,e.y));c*=smoothstep(hb,hb-.22,b);vec3 k=up>.5?vec3(1.,.42,.06):vec3(.05,.85,1.);vec3 r=vec3(.02,.025,.03)+k*(c*2.6+ed*1.6+.05);gl_FragColor=vec4(finish(r,vW),1.);}`;
GLSL.brthVS = `attribute float aK;varying vec3 vP,vN,vV;varying float vK;uniform float uTime;void main(){vP=position;vK=aK;vec3 p=position;float y=p.y,a=atan(p.z,p.x);p.xz*=1.+.22*sin(a*3.+y*11.-uTime*17.)*y+.12*sin(a*5.-y*23.+uTime*29.)*y;vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);vN=normalize(mat3(instanceMatrix)*vec3(position.x,0.,position.z));vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.brthFS = `precision highp float;vec3 bb72(float t){float K=mix(8.,27.,clamp(t,0.,1.));vec3 c=vec3(1.,clamp(.39*log(K)-.632,0.,1.),K<19.?0.:clamp(.543*log(K-10.)-1.196,0.,1.));float e=K/27.;return pow(c,vec3(2.2))*e*e*e*(.35+2.1*e);}varying vec3 vP,vN,vV;varying float vK;uniform float uTime;uniform sampler2D uNoise;void main(){float y=vP.y,a=atan(vP.z,vP.x)/6.2832;vec2 q=vec2(a*2.,y*1.1-uTime*1.9);float n=texture2D(uNoise,q*vec2(.5,.35)).r*.6+texture2D(uNoise,q*vec2(1.,.8)+.3).g*.4;float f=abs(dot(normalize(vN),normalize(vV)));float d=smoothstep(.2+.22*y,.62,n+.3*f)*smoothstep(0.,.2,f)*vK*(1.-smoothstep(.8,1.,y)*.7);float h2=texture2D(uNoise,q*vec2(2.2,1.7)-uTime*vec2(.1,.9)).r;vec3 c=bb72(clamp(d*.95+.34*(h2-.5)+.12*(1.-y),0.,1.))*1.5;gl_FragColor=vec4(c*d,clamp(d*1.1,0.,.88));}`;

// ---------- the hill, the laser, and the hologram spheres power-ups live in ----------
GLSL.hillVS = `varying vec3 vW,vN,vP;varying float vI5;void main(){vI5=step(length(cameraPosition-modelMatrix[3].xyz),length(modelMatrix[0].xyz));vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.hillFS = GLSL.common + `uniform float uHill;varying vec3 vW,vN,vP;varying float vI5;void main(){vec3 V=normalize(cameraPosition-vW);float f=1.-abs(dot(normalize(vN),V)),a=atan(vP.z,vP.x)/6.2832,h=vP.y;float sl=uTime*(.35-.27*uHill);
float rg=smoothstep(.05,.0,abs(fract(h*3.5-sl)-.5)-.43),tk=smoothstep(.46,.5,abs(fract(a*60.)-.5))*smoothstep(.02,.0,abs(h-.06)-.035)+smoothstep(.485,.5,abs(fract(a*12.)-.5))*smoothstep(.03,.0,abs(h-.08)-.07);
float hand=smoothstep(.012,.0,abs(fract(a-sl*.25+.5)-.5))*smoothstep(0.,.2,h)*smoothstep(1.,.5,h);float e=pow(f,3.2);vec3 c=mix(vec3(1.,.62,.08),vec3(.32,.55,1.),uHill);vec3 o=c*(e*1.7+rg*(.16+.5*vI5)+tk*1.5+hand*.7)+vec3(1.)*pow(f,9.)*.7;float ins=vI5;gl_FragColor=vec4(finish(o,vW),clamp(e*.7+rg*(.09+.2*ins)+tk*.75+hand*.4+.045+.05*ins,0.,.85));}`;
GLSL.hbmFS = GLSL.common + `varying vec3 vW,vN,vP;void main(){float y=vP.y/120.,f=abs(dot(normalize(vN),normalize(vec3(cameraPosition.x-vW.x,0.,cameraPosition.z-vW.z))));float a=f*f*(1.-y)*(1.-y)*.38*(.8+.2*sin(vP.y*.6-uTime*5.));gl_FragColor=vec4(vec3(1.,.6,.1)*a,1.);}`;
GLSL.lzrVS = `varying vec3 vP,vN,vV;void main(){vP=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(instanceMatrix)*vec3(position.x/max(1e-5,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz)),0.,position.z/max(1e-5,dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz))));vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.lzrFS = `precision highp float;varying vec3 vP,vN,vV;uniform float uTime;void main(){float f=abs(dot(normalize(vN),normalize(vV)));vec3 c=vec3(1.,.02,.015)*(1.2+2.6*f)+vec3(1.,.55,.42)*smoothstep(.72,1.,f)*3.2;gl_FragColor=vec4(c*(.92+.08*sin(vP.y*400.-uTime*90.)),smoothstep(0.,.45,f)*.92);}`;
GLSL.orbVS = `varying vec3 vW,vNo,vC,vO;uniform float uTime;void main(){vO=position;vec3 p=position;float g=step(.965,fract(sin(floor(uTime*9.)+float(gl_InstanceID)*7.)*43.7))*step(.2,fract(position.y*3.+uTime))*.06;p.x+=g;vec4 w=modelMatrix*instanceMatrix*vec4(p*1.32,1.);vW=w.xyz;vNo=normalize(mat3(instanceMatrix)*normal);vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.orbFS = GLSL.common + `varying vec3 vW,vNo,vC,vO;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);float f=1.-abs(dot(N,V)),a=atan(vO.z,vO.x)/6.2832,h=vO.y/.62;float sc=.5+.5*sin(vW.y*95.-uTime*7.),band=smoothstep(.12,.0,abs(fract(h*.5-uTime*.32)-.5)),la=smoothstep(.055,.0,abs(fract(h*3.+.5)-.5)),lo=smoothstep(.035,.0,abs(fract(a*12.)-.5));float gr=max(la,lo)*.55,r=pow(f,2.4);vec3 c=vC*(r*3.2+gr*1.5+band*1.2+.42)*(.62+.38*sc)+mix(vC,vec3(1.),.6)*pow(f,7.)*1.3;gl_FragColor=vec4(finish(c,vW),clamp(.24+r*.8+gr*.4+band*.25,0.,.92)*(.72+.28*sc));}`;
GLSL.gstVS = `attribute vec3 aCol;varying vec3 vW,vN,vC;void main(){vC=aCol;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.gstFS = GLSL.common + `uniform float uOk;varying vec3 vW,vN,vC;void main(){vec3 V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(normalize(vN),V)),1.8),s=.6+.4*sin(vW.y*42.-uTime*8.);vec3 c=mix(vec3(1.,.09,.04),vec3(.12,.8,1.),uOk);gl_FragColor=vec4(finish(c*(.3+f*1.5)*s+vC*.12,vW),(.26+f*.6)*s);}`;

GLSL.icVS34 = `varying vec3 vW,vNo,vO;uniform float uGr;void main(){vec3 p=position+normal*(uGr+uGr*.45*sin(position.y*9.+position.x*7.)*sin(position.z*8.+position.x*3.));mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(p,1.);vW=w.xyz;vO=position;vNo=normalize(mat3(m)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.icFS34 = GLSL.common + `varying vec3 vW,vNo,vO;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vNo);if(!gl_FrontFacing)N=-N;vec4 n1=ns(vO.xy*.23+vO.z*.19),n2=ns(vO.xz*.7-vO.y*.6);vec3 I=normalize(N+(n1.rga-.5)*.8+(n2.rga-.5)*.4);float f=pow(1.-max(dot(I,V),0.),3.),ck=smoothstep(.03,.0,abs(n1.r-.5))+smoothstep(.02,.0,abs(n2.g-.5))*.6;vec3 c=light(vW,I,N,V,mix(vec3(.2,.5,.68),vec3(.7,.9,1.),n2.r)*.6,.06,0.,1.,.5,.45)+vec3(.55,.8,.95)*(f*.7+ck*.4)*(.25+.75*(1.-uNight*.7));gl_FragColor=vec4(finish(c,vW),clamp(.62+f*.3+ck*.25,0.,.97));}`;
GLSL.xrVS34 = `varying vec3 vN,vV;void main(){mat4 m=modelViewMatrix*instanceMatrix;vec4 p=m*vec4(position,1.);vN=normalize(mat3(m)*normal);vV=-p.xyz;gl_Position=projectionMatrix*p;}`;
GLSL.xrFS34 = `precision highp float;varying vec3 vN,vV;uniform vec4 uCx;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(uCx.rgb*(.25+.95*f)*uCx.a,1.);}`;
GLSL.fwVS34 = `attribute vec4 aF;varying vec3 vU;varying vec4 vF;varying float vD;void main(){vF=aF;float r=aF.x;vU=vec3(uv.x*2.-1.,uv.y,position.z);vec4 w=modelMatrix*instanceMatrix*vec4(position.x,position.y,position.z,1.);vD=distance(w.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.fwFS34 = `precision highp float;vec3 bb72(float t){float K=mix(8.,27.,clamp(t,0.,1.));vec3 c=vec3(1.,clamp(.39*log(K)-.632,0.,1.),K<19.?0.:clamp(.543*log(K-10.)-1.196,0.,1.));float e=K/27.;return pow(c,vec3(2.2))*e*e*e*(.35+2.1*e);}varying vec3 vU;varying vec4 vF;varying float vD;uniform float uTime;
float h(vec2 p){p=fract(p*vec2(127.34,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,-3.1);a*=.5;}return s;}
void main(){float y=vU.y,x=vU.x*vF.z,L=vU.z*9.+vF.w*17.,J=step(1.5,vF.y),op=mix(vF.y,1.,J),t=uTime*mix(1.15,2.05,J),H=vF.x;if(H<.01)discard;
vec2 q=vec2(x*.62+L,y*2.1-t*2.7);float w1=fb(q*.75+vec2(0.,-t*.5)),w2=fb(q*1.15+vec2(w1*1.7,-t*.7+L));float n=fb(vec2(x*1.25+(w2-.5)*1.7*y+L,y*2.4-t*3.4)+w1);
float tg=pow(fb(vec2(x*.85+L*.3,-t*1.25+L)),1.25)*1.55;float top=(.32+tg)*H;top=mix(top,(.74+.3*tg)*H,J);float yy=clamp(y/.8,0.,1.);float ax=abs(vU.x+J*(w2-.5)*.5*yy)+(w1-.5)*mix(.35,.22,J);ax/=mix(1.,mix(.2,.86,pow(yy,.75)),J);float ed=smoothstep(op*.98,op*mix(.62,.18,J),ax);top*=.35+.65*ed;
float d=n*1.5+.34-y/max(top,.02)*.98;d+=J*(.2-.24*yy);d*=mix(1.,.72+.62*fb(vec2(x*2.3+L,y*4.2-t*4.1)),J);d=clamp(d*ed*smoothstep(1.,.66,y+(w2-.5)*.3),0.,1.);float core=smoothstep(.12,.95,d);
float lic=fb(vec2(x*3.1+(w1-.5)*2.4+L,y*3.6-t*5.2));float ht=clamp(core*.72+.3*(lic-.38)+.16*(1.-y)-.12*y,0.,1.);vec3 c=bb72(ht)*1.55;c=mix(c,vec3(.10,.035,.012),smoothstep(.55,1.,y)*(1.-core)*.5);
float al=smoothstep(.03,.3,d);al*=.55+.42*core;al*=mix(1.,smoothstep(0.,.055,y)*(.25+.75*smoothstep(.06,.5,core)),J);gl_FragColor=vec4(c*al,al*.9);}`;

GLSL.sbVS34 = `varying vec3 vP,vW,vX34;void main(){vP=position;vX34=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
GLSL.sbFS34 = `precision highp float;varying vec3 vP,vW,vX34;uniform float uTime,uAm;uniform vec3 uC34;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float z=vP.z,r=length(vP.xy)/max(z,.001);vec3 N=normalize(vec3(vP.xy/max(length(vP.xy),1e-4),-.1));vec3 q=vW*.35+vec3(uTime*.4,-uTime*.12,0.);float d=.55+.75*n3(q)+.3*n3(q*2.7);vec3 dx=dFdx(vW),dy=dFdy(vW);vec3 n=normalize(cross(dx,dy));float f=abs(dot(n,normalize(cameraPosition-vW)));float a=pow(f,1.6)*(1.-smoothstep(.55,1.,z))*smoothstep(.0,.1,z)*d*(1.-.85*smoothstep(.55,.95,abs(dot(normalize(cameraPosition-vW),vX34))))*(.35+.65*exp(-z*2.2));gl_FragColor=vec4(uC34*a*uAm*1.6,1.);}`;

// a small fluid simulation, played back frame by frame: red is heat, green is smoke
GLSL.flipVS = `attribute vec4 aP,aF;varying vec2 vQ;varying vec4 vF;varying float vD;void main(){vQ=position.xy+.5;vF=aF;float s=aP.w;if(s<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=normalize(mix(vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),vec3(0.,1.,0.),.6));float c=cos(aF.z),n=sin(aF.z);vec2 q=mat2(c,n,-n,c)*(position.xy+vec2(0.,.28));vec3 p=aP.xyz+(R*q.x+U*q.y)*s;vD=distance(p,cameraPosition);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.flipFS = `precision highp float;vec3 bb72(float t){float K=mix(8.,27.,clamp(t,0.,1.));vec3 c=vec3(1.,clamp(.39*log(K)-.632,0.,1.),K<19.?0.:clamp(.543*log(K-10.)-1.196,0.,1.));float e=K/27.;return pow(c,vec3(2.2))*e*e*e*(.35+2.1*e);}varying vec2 vQ;varying vec4 vF;varying float vD;uniform sampler2D uFlip,uNoise;uniform float uTime,uNight;uniform vec3 uKeyCol,uSkyHor,uSkyTop;
vec2 cell(float f,vec2 q){f=clamp(f,0.,63.);vec2 c=vec2(mod(f,8.),floor(f/8.));return texture2D(uFlip,(c+clamp(q,.012,.988))/8.).rg;}
void main(){float f=vF.x*63.,k=floor(vF.y),a=fract(vF.y)*1.01;vec2 w=(texture2D(uNoise,vQ*.17+vF.w*.37+uTime*.02).rg-.5)*.07,q=vQ+w;if(vF.w>.5)q.x=1.-q.x;vec2 s=mix(cell(floor(f),q),cell(floor(f)+1.,q),fract(f));a*=smoothstep(.35,1.1,vD);float h=s.r,d=s.g;vec3 am=uKeyCol*.35+uSkyHor*.4+uSkyTop*.3;
  if(k<.5){vec3 c=bb72(h*1.05);float e=smoothstep(.05,.6,h);gl_FragColor=vec4((c*e*2.6+vec3(.035,.03,.028)*am*d)*a,clamp(e*.7+d*.5,0.,1.)*a);return;}
  if(k<1.5){float m=clamp(d*.75+h*.3,0.,1.)*a,g=step(.985,texture2D(uNoise,vQ*2.3+vF.w).r)*h;gl_FragColor=vec4((vec3(.72,.9,1.)*am*1.5+vec3(.05,.12,.18))*m+vec3(1.4,1.8,2.2)*g*a,m*.5);return;}
  float z=pow(max(1.-abs(texture2D(uNoise,q*.35+vF.w+uTime*.9).r*2.-1.),0.),9.),m=clamp(d,0.,1.)*a;gl_FragColor=vec4(vec3(.25,.6,1.3)*(z*4.+h*.8)*m*3.,m*.12);}`;
GLSL.waveVS = `attribute vec4 aP,aC;varying vec3 vN,vW;varying vec4 vC;void main(){vC=aC;vN=normal;vec3 p=aP.xyz+position*aP.w;vW=p;gl_Position=aC.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.waveFS = `precision highp float;varying vec3 vN,vW;varying vec4 vC;uniform sampler2D uNoise;void main(){vec3 V=normalize(cameraPosition-vW);float f=1.-abs(dot(normalize(vN),V)),n=texture2D(uNoise,vN.xz*.4+vN.y*.3).r,e=pow(f,5.)*(.5+n)+pow(f,18.)*2.;gl_FragColor=vec4(vC.rgb*e*vC.w,0.);}`;
// marks that spread: 0 burned, 1 frosted, 2 struck by lightning, 3 cut
GLSL.markVS = `attribute vec4 aP,aN,aM;varying vec2 vU;varying vec3 vW,vNo;varying vec4 vM;void main(){vM=aM;vNo=aN.xyz;vec3 T=normalize(abs(aN.y)>.9?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),aN.xyz)),B=cross(aN.xyz,T);float c=cos(aN.w),n=sin(aN.w);vec2 q=mat2(c,n,-n,c)*position.xy;vU=position.xy*2.;vec3 p=aP.xyz+(T*q.x+B*q.y)*aP.w+aN.xyz*.02;vW=p;gl_Position=aP.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
GLSL.markFS = GLSL.common + `varying vec2 vU;varying vec3 vW,vNo;varying vec4 vM;
float rg(vec2 p){return 1.-abs(texture2D(uNoise,p).r*2.-1.);}
void main(){float k=vM.x,t=vM.y,sd=vM.z,L=vM.w,r=length(vU),an=atan(vU.y,vU.x),fade=smoothstep(L,L*.7,t),n=ns(vU*.21+sd).r,n2=ns(vU*.7-sd).g;vec3 V=normalize(cameraPosition-vW),N=normalize(vNo),al,em=vec3(0.);float a,ro=.9;
  if(k<.5){float R=mix(.25,.82,smoothstep(0.,1.6,t))+(n-.5)*.55;a=smoothstep(R,R-.34,r)*(.8+.2*n2);al=mix(vec3(.02),vec3(.09,.07,.06),n2*.6);float ed=smoothstep(.2,.0,abs(r-R+.2))*smoothstep(.5,.72,n2+.06*sin(uTime*3.+an*4.));em=vec3(2.6,.55,.06)*ed*exp(-t*.55)*2.2+vec3(2.4,.42,.04)*smoothstep(.9,1.,rg(vU*.55+sd))*exp(-t*.7)*step(r,R-.12)*1.6;}
  else if(k<1.5){float R=mix(.1,.95,1.-exp(-t*1.4))*mix(.35,1.,fade),b=abs(fract(an*.9549+sd)-.5)*2.,fe=rg(vec2(r*.9-b*.5,b*.6)+sd)*.5+rg(vU*1.5+sd)*.5,e=r+(1.-fe)*.55+b*.14;a=smoothstep(R,R-.16,e)*.9;al=mix(vec3(.2,.34,.44),vec3(.5,.62,.68),smoothstep(.55,.95,fe));ro=.18;N=normalize(N+(vec3(n,n2,fe)-.5)*.6);em=vec3(.05,.1,.14)*smoothstep(.07,.0,abs(e-R+.08));}
  else if(k<2.5){vec2 q=vU+(vec2(n,n2)-.5)*.75;float br=pow(abs(cos(atan(q.y,q.x)*2.5+sd*6.+(n-.5)*3.)),26.)*step(.06,r)+smoothstep(.93,1.,rg(q*.33+sd))*smoothstep(.8,.3,r),R=smoothstep(0.,.13,t)*(.95-.2*n);a=clamp(br,0.,1.)*smoothstep(R,R-.25,r);a=max(a,smoothstep(.17,.04,r)*.8);al=vec3(.03,.025,.03);em=vec3(.35,.75,1.7)*a*exp(-t*2.4)*9.;a*=.85;}
  else{float w=(1.-vU.x*vU.x)*.055*(.6+n),y=abs(vU.y+(n2-.5)*.05);a=smoothstep(w,w*.35,y)*step(abs(vU.x),.99);float ed=smoothstep(w*2.6,w,y)*(1.-a);al=mix(vec3(.05),vec3(.6),ed);em=vec3(2.2,1.,.3)*a*exp(-t*5.)*2.;a=max(a,ed*.45);}
  a*=fade;if(a<.01)discard;vec3 c=light(vW,N,normalize(vNo),V,al,ro,0.,1.,.2,.2)*(k<.5?.35:k<1.5?.5:1.);gl_FragColor=vec4(finish(c,vW)+em*fade,a);}`;
