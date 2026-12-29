import * as THREE from "three";
import { R_EARTH } from "../core/constants";

/**
 * Sky, Earth and clouds in one full-screen pass. The planet is an exact
 * sphere solved in the shader, so the horizon drops and curves correctly from
 * standing height to orbit without any terrain mesh.
 */
const FRAG = /* glsl */ `
precision highp float;
uniform mat4 uInv; uniform float uH; uniform vec2 uXZ; uniform vec3 uSun; uniform float uTime; uniform int uSteps;
varying vec2 vUv;
const float R = ${(R_EARTH / 1000).toFixed(1)};
const vec3 BR = vec3(5.802e-3, 13.558e-3, 33.1e-3);
const float BM = 4.4e-3; const float HR = 8.0; const float HM = 1.2;
const vec3 BO = vec3(0.65e-3, 1.881e-3, 0.085e-3);
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p,float px){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*mix(noise(p),.5,smoothstep(.25,.9,px)); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; px*=2.; a*=.5; } return s; }
float air(float mu){ mu=max(mu,-.07); return 1./(mu+.15*pow(max(93.885-degrees(acos(clamp(mu,-1.,1.))),.6),-1.253)); }
float altAt(float t,float b,float c){ float q=c+2.*b*t+t*t; return q/(sqrt(max(R*R+q,1.))+R); }
vec3 sunT(float h,float mu){
  float m=air(mu); float dip=sqrt(2.*max(h,0.)/R); float vis=smoothstep(-dip-.03,-dip+.02,mu);
  return vis*exp(-m*(BR*HR*exp(-h/HR)+BM*1.1*HM*exp(-h/HM)+BO*15.*exp(-max(h-25.,0.)/8.)));
}
// Distance to a shell at altitude a. Uses the numerically stable root.
float shell(float a,float b,float c,bool far){ float cc=c-a*(2.*R+a); float d=b*b-cc; if(d<0.) return -1.; d=sqrt(d);
  float q=-(b+(b>0.?d:-d)); float t0=q, t1=cc/q; float lo=min(t0,t1),hi=max(t0,t1); return far?hi:(lo>0.?lo:hi); }
void main(){
  vec4 p=uInv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w);
  float h=max(uH,.0015); float r0=R+h; float b=r0*d.y; float c=h*(2.*R+h);
  float disc=b*b-c; float tg=-1.; if(b<0.&&disc>0.) tg=c/(-b+sqrt(disc));
  float px=.0011;
  vec3 col=vec3(0.); float cs=dot(d,uSun);
  float tEnd=tg;
  if(tg>0.){
    vec2 w=uXZ+d.xz*tg; float foot=tg*px/max(.08,-d.y+.02);
    float land=fbm(w*.021+vec2(3.7,1.9),foot*.021)+.30*exp(-dot(w-vec2(6.,-4.),w-vec2(6.,-4.))/420.);
    float n=fbm(w*.9,foot*.9), f=fbm(w*28.+n*3.,foot*28.), g=fbm(w*900.,foot*900.);
    float coast=smoothstep(.485,.495,land+.01*(n-.5));
    vec3 veg=mix(vec3(.055,.085,.03),vec3(.20,.17,.10),smoothstep(.35,.65,n+.5*(land-.55)));
    veg*=.65+.45*f+.3*g; veg=mix(vec3(.42,.37,.26),veg,smoothstep(.49,.512,land));
    vec3 sea=mix(vec3(.02,.09,.11),vec3(.006,.022,.045),smoothstep(.49,.45,land));
    vec3 nrm=normalize(vec3(w.x/R,1.,w.y/R)); float mu=dot(nrm,uSun);
    vec3 st=sunT(0.,mu);
    vec3 alb=mix(sea,veg,coast);
    col=alb*(st*max(mu,0.)*6.+vec3(.12,.2,.34)*smoothstep(-.12,.25,mu)*1.6);
    vec3 hv=normalize(uSun-d); float rough=mix(180.,90.,smoothstep(.0,60.,tg));
    col+=(1.-coast)*st*pow(max(dot(normalize(nrm+.02*(vec3(noise(w*40.),0.,noise(w*40.+9.))-.25)*(1.-smoothstep(1.,40.,tg))),hv),0.),rough)*4.;
    float city=smoothstep(.72,.9,noise(w*1.7))*smoothstep(.5,.8,noise(w*9.))*coast;
    col+=vec3(1.,.66,.3)*city*.10*smoothstep(.02,-.10,mu);
  } else {
    float top=shell(110.,b,c,true); tEnd=max(top,0.);
    if(h>110.&&(b>0.||disc<0.)) tEnd = shell(110.,b,c,false)>0.? shell(110.,b,c,true):0.;
    vec3 q=abs(d); vec2 uv=q.x>q.y&&q.x>q.z?d.yz/d.x:(q.y>q.z?d.xz/d.y:d.xy/d.z); uv+=q.x>q.y&&q.x>q.z?11.*sign(d.x):(q.y>q.z?23.*sign(d.y):37.*sign(d.z));
    vec2 cell=floor(uv*160.); float hs=hash(cell); vec2 off=fract(uv*160.)-.5-.6*(vec2(hash(cell+3.),hash(cell+8.))-.5);
    col+=vec3(.8,.88,1.)*smoothstep(.985,1.,hs)*smoothstep(.16,.0,length(off))*(.3+hash(cell+1.)*.9);
    float disk=smoothstep(.999985,.99999,cs); col+=disk*300.*sunT(h,uSun.y);
  }
  // Clouds: a thin shell at 3 km.
  float tc=shell(3.,b,c,h>3.?false:true); 
  if(tc>0.&&(tg<0.||tc<tg)){ vec2 w=uXZ+d.xz*tc+uTime*vec2(.006,.002); float foot=tc*px/max(.05,abs(d.y));
    float k=fbm(w*.055,foot*.055); float k2=fbm(w*.55+k*4.,foot*.55); float cov=smoothstep(.55,.76,k*.62+k2*.42)*(1.-smoothstep(250.,900.,tc)*.5);
    vec3 nrm=normalize(vec3(w.x/R,1.,w.y/R)); float mu=dot(nrm,uSun);
    vec3 cl=sunT(3.,mu)*(h>3.?4.2:2.6)*smoothstep(-.05,.3,mu)*(.75+.4*k2)+vec3(.25,.35,.5)*smoothstep(-.12,.2,mu)*.8;
    col=mix(col,cl,cov*.85); }
  // Single scattering with an analytic air mass towards the sun.
  float t0=0.; if(h>110.){ float e=shell(110.,b,c,false); t0=(e>0.&&tEnd>0.)?e:0.; }
  float len=max(tEnd-t0,0.); vec3 T=vec3(1.), L=vec3(0.);
  if(len>0.){
    float pr=.0597*(1.+cs*cs); float gg=.76; float pm=.1194*(1.-gg*gg)*(1.+cs*cs)/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*cs,1.5));
    float prev=0.; float pw=h<30.&&tg<0.?2.2:1.2;
    for(int i=0;i<24;i++){ if(i>=uSteps) break;
      float x=pow(float(i+1)/float(uSteps),pw)*len; float ds=x-prev; float t=t0+prev+ds*.5; prev=x;
      float a=altAt(t,b,c); float dr=exp(-a/HR), dm=exp(-a/HM), dz=max(0.,1.-abs(a-25.)/15.);
      vec3 up=vec3(d.x*t,r0+d.y*t,d.z*t); float mu=dot(up,uSun)/(R+a);
      vec3 ext=BR*dr+BM*1.1*dm+BO*dz; vec3 Ts=exp(-ext*ds);
      vec3 s=sunT(max(a,0.),mu);
      vec3 S=s*(BR*dr*pr+BM*dm*pm)*22.+ (BR*dr)*smoothstep(-.2,.3,mu)*.55*s.g;
      L+=T*S*(1.-Ts)/max(ext,vec3(1e-6)); T*=Ts; }
  }
  gl_FragColor=vec4(col*T+L,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Sky {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly rot = new THREE.Matrix4();

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }",
        fragmentShader: FRAG,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uInv: { value: new THREE.Matrix4() },
          uH: { value: 0 },
          uXZ: { value: new THREE.Vector2() },
          uSun: { value: new THREE.Vector3(0, 1, 0) },
          uTime: { value: 0 },
          uSteps: { value: 16 },
        },
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
  }

  update(cam: THREE.PerspectiveCamera, sun: THREE.Vector3, time: number, steps: number): void {
    const u = this.mesh.material.uniforms;
    this.rot.extractRotation(cam.matrixWorld);
    // Rebuild the inverse projection from the angles alone, so a huge far plane costs no precision.
    const t = Math.tan((cam.fov * Math.PI) / 360);
    const inv = new THREE.Matrix4().set(t * cam.aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1);
    (u.uInv!.value as THREE.Matrix4).multiplyMatrices(this.rot, inv);
    u.uH!.value = cam.position.y / 1000;
    (u.uXZ!.value as THREE.Vector2).set(cam.position.x / 1000, cam.position.z / 1000);
    (u.uSun!.value as THREE.Vector3).copy(sun);
    u.uTime!.value = time;
    u.uSteps!.value = steps;
  }
}
