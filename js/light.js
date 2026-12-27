/* Shared ground: maths helpers, the uniforms every surface reads, and the lighting itself.
   There are no light objects in the scene. Each material asks the same GLSL functions what it reflects. */
import * as THREE from 'three';
const $ = (id) => document.getElementById(id),
  V2 = THREE.Vector2,
  V3 = THREE.Vector3,
  { PI, sin, cos, min, max, abs, hypot, exp, floor, sqrt, random } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, x) => {
    x = clamp((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  },
  damp = (a, b, k, dt) => lerp(a, b, 1 - exp(-k * dt));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touch = matchMedia('(pointer:coarse)').matches;
const C = (h, k = 1) => new THREE.Color(h).multiplyScalar(k),
  u = (v) => ({ value: v });
let seed = 5;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const nT = (() => {
  const n = 256,
    d = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) d[i] = rnd() * 255;
  const t = new THREE.DataTexture(d, n, n, THREE.RedFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
})();

/* =============== light: every surface asks the same function what it reflects =============== */
const G = {
  T: u(0),
  S: u(0),
  dm: u(0),
  nt: u(0),
  nT: u(nT),
  cP: u(new V3()),
  my: u(1),
  paint: u(C(0x0b0d12)),
  bg: u(new THREE.Color(1, 0.992, 0.98)),
  lon: u(0),
  lsw: u(0),
  brk: u(0),
  ac: u(C(0xff4a2a)),
  sw: u(0),
  HK: u(0),
  inn: u(0),
  spd: u(0),
  rl: u(1),
  wl: u(1),
  wo: u(0),
  wi: u(0),
  ws: u(0),
  fr: u(0),
  lea: u(new THREE.Color(0.4, 0.155, 0.085)),
  trim: u(0),
  snk: u(1),
  sat: u(0),
  ph: u(0),
  kY: u(1),
};
const LIB = `precision highp float;
uniform float T,S,dm,nt,my,lon,lsw,brk,sw,HK,inn,spd,rl,wl,wo,wi,ws,fr,trim,sat,ph,kY;uniform vec3 cP,paint,bg,ac,lea;uniform sampler2D nT;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nT,(i+f+.5)/256.).r;}
float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
/* on the way back, the studio's white rolls in from the distance */
float kf(float d){return wo<=0.?0.:clamp(wo*2.7-exp(-d*.018)*1.7,0.,1.);}
vec3 trimC(vec2 p){float a=fb(vec2(p.x*3.,p.y*90.)),b=ns(vec2(p.x*6.,p.y*900.));return trim<.5?vec3(.115,.060,.032)*(.6+.8*a):trim<1.5?vec3(.20,.185,.165)*(.55+.9*a):vec3(.34,.335,.33)*(.75+.4*b);}
float bx(vec2 q,vec2 b,float s){vec2 d=abs(q)-b;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
float tun(float z){float m=mod(z,1100.);return smoothstep(238.,240.,m)*smoothstep(642.,640.,m);}
float carS(vec2 p){vec2 d=abs(p)-vec2(.74,2.12);float s=length(max(d,0.))+min(max(d.x,d.y),0.);return smoothstep(.62,-.30,s);}
const vec3 SUN=vec3(.30,.055,.952);
vec3 sky(vec3 r,float ro){float y=max(r.y,0.),s=clamp(dot(normalize(r+vec3(0,.0001,0)),SUN),0.,1.);
  vec3 d=mix(vec3(.95,.36,.20),vec3(.30,.24,.42),smoothstep(0.,.20,y));d=mix(d,vec3(.045,.10,.24),smoothstep(.10,.62,y));d=mix(d,vec3(.32,.26,.40)*(.7+.3*y),smoothstep(.55,-.7,s)*.75*smoothstep(.5,.0,y));d+=vec3(1.4,.50,.18)*(pow(s,10.)*.55+pow(s,90.)*1.3)+vec3(9.,5.4,2.6)*smoothstep(.9994-ro*.02,.9998,s);
  vec3 n=mix(vec3(.060,.085,.165),vec3(.014,.022,.060),smoothstep(0.,.5,y))+vec3(.02,.10,.09)*smoothstep(.55,.9,ns(vec2(atan(r.x,r.z)*3.+T*.02,T*.04+y)))*smoothstep(.05,.3,y)*smoothstep(.9,.3,y);
  d=mix(d,mix(vec3(.60,.56,.62),vec3(.27,.35,.50),smoothstep(0.,.5,y))+vec3(.75,.38,.18)*pow(s,7.)*.55,wi*.85);n+=vec3(.012,.016,.024)*wi;vec3 c=mix(d,n,nt);if(ro<.02&&wi<.5){vec3 q=r*170.,i=floor(q);c+=vec3(.8,.9,1.)*step(.9965,h1(i.xy+i.z*3.1))*smoothstep(.5,.1,length(fract(q)-.5))*smoothstep(.05,.35,y)*mix(.25,1.6,nt);}
  float a=atan(r.x,r.z),m=.035+.115*fb(vec2(a*3.2+20.,2.))+.05*ns(vec2(a*14.,5.));c=mix(c,mix(mix(vec3(.17,.105,.17),vec3(.40,.41,.51),wi*.8),vec3(.008,.012,.028)+wi*.010,nt),smoothstep(m+.004+ro*.1,m-.004-ro*.1,r.y)*.88);return c;}
vec3 tubeC(float a,float z,float s){float k=abs(mod(z+4.5,9.)-4.5),ring=smoothstep(.20+s,.12-s*.4,k)*smoothstep(-.12,.0,sin(a));float l=smoothstep(.030+s*.3,.018,abs(abs(a-1.5708)-1.24));return vec3(.020,.024,.034)*(.6+.4*sin(a))+vec3(1.,.93,.84)*ring*5.2/(1.+s*5.)+mix(vec3(1.,.30,.14),vec3(.2,.5,1.),step(1.5708,a))*l*2.6+vec3(.10,.09,.085)*exp(-k*.55);}
vec3 room(vec3 p,vec3 r,float ro){float up=smoothstep(-.25,.75,r.y);vec3 c=bg*mix(.98,.20,smoothstep(.10-ro*.2,.62+ro*.3,r.y));float s=.05+ro*1.5,g=1./(1.+ro*2.5);
  if(r.y>.015){float t=(4.4-p.y)/r.y;vec2 h=p.xz+r.xz*t;c+=vec3(1.,.97,.94)*g*(bx(h-vec2(sw,0.),vec2(.62,3.7),s)*2.3+bx(h-vec2(-3.1,.2),vec2(.16,4.2),s)*3.4+bx(h-vec2(3.3,.2),vec2(.16,4.2),s)*3.4+bx(h-vec2(0.,-5.6),vec2(3.4,.30),s)*2.+bx(h-vec2(0.,6.4),vec2(3.0,.22),s)*2.2);}
  float t=7.5/max(abs(r.x),.001);vec2 h=vec2(p.y+r.y*t,p.z+r.z*t);/* black flags beside the car keep its outline crisp against white */c*=1.-.86*g*smoothstep(1.24+s*2.2,.10,abs(h.x-1.62))*smoothstep(13.,2.5,abs(h.y));c+=vec3(1.)*g*bx(h-vec2(2.75,0.),vec2(.10,5.4),s*1.4)*1.1;
  if(r.y<0.){float f=p.y/max(-r.y,.001);vec2 q=p.xz+r.xz*f;c=mix(c,bg*.92*(1.-.93*carS(q))*mix(1.,.55,smoothstep(3.,1.,length(q))),smoothstep(0.,.06+ro*.3,-r.y));}return c;}
vec3 road(vec3 p,vec3 r,float ro){float a=r.x*r.x+r.y*r.y+1e-5,b=p.x*r.x+(p.y-.6)*r.y,c0=p.x*p.x+(p.y-.6)*(p.y-.6)-39.,t=(-b+sqrt(max(b*b-a*c0,0.)))/a;float zw=p.z+r.z*t+S;vec3 q=p+r*min(t,400.);vec3 c=mix(sky(r,ro),tubeC(atan(q.y-.6,q.x),zw,ro*1.6),tun(zw)*smoothstep(380.,200.,t));
  if(r.y<0.){float f=p.y/max(-r.y,.001);vec2 g=p.xz+r.xz*f;float w=tun(g.y+S);vec3 gr=mix(mix(vec3(.060,.045,.050),vec3(.008,.010,.016),nt),vec3(.055,.052,.055),w)*(1.-.92*carS(g));c=mix(c,gr,smoothstep(0.,.07+ro*.3,-r.y));}return c;}
vec3 E(vec3 p,vec3 r,float ro){float w=dm*(1.-kf(60.));vec3 c=vec3(0.);if(w<.999)c+=room(p,r,ro)*rl*(1.-w);if(w>.001)c+=road(p,r,ro)*wl*w;return c;}
vec3 D(vec3 p,vec3 n){float up=n.y*.5+.5;vec3 a=bg*(.30+.62*up*up+.16*abs(n.x));float w=tun(p.z+S),k=mod(p.z+S+4.5,9.)-4.5;vec3 o=mix(mix(vec3(.12,.10,.12),vec3(.16,.21,.36),up)+vec3(1.3,.52,.24)*max(dot(n,SUN),0.)*.85,vec3(.030,.042,.078)*(.35+up)+vec3(.05,.07,.12)*max(dot(n,vec3(-.5,.6,-.6)),0.),nt);
  o+=vec3(.14,.165,.21)*wi*(.5+.8*up)*mix(1.,.10,nt);o=mix(o,vec3(1.,.93,.85)*(.10+.55*up)*(.30+1.5*exp(-k*k*.22)),w);return mix(a*rl,o*wl,dm*(1.-kf(8.)));}
vec3 HL(vec3 p,vec3 n){if(HK<.005)return vec3(0.);vec3 c=vec3(0.);for(int i=0;i<2;i++){vec3 l=vec3(i==0?.66:-.66,.70,2.3)-p;float d=length(l);l/=d;float k=dot(-l,normalize(vec3(i==0?.05:-.05,-.055,1.)));c+=smoothstep(.80,.985,k)*(max(dot(n,l),0.)*.75+.25)*42./(9.+d*d*.10);}return vec3(1.,.96,.90)*c*HK*.23;}
/* a dusting of snow on whatever faces the sky */
float snw(vec3 o,vec3 n){return fr<.01?0.:smoothstep(.62,.86,n.y+(fb(o.xz*7.)-.5)*.5)*smoothstep(1.05-fr,1.25-fr,fb(o.xz*3.1+4.)+.35)*step(.8,o.y);}`;
const VS = `varying vec3 vP,vN,vO;uniform float my;
#ifdef SHELL
attribute vec3 sz;varying vec3 vS;
#endif
void main(){vO=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz*vec3(1.,my,1.);vN=mat3(modelMatrix)*normal*vec3(1.,my,1.);
#ifdef SHELL
vS=sz;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
/* one lit material; `code` may change base, metal, ro, em, n, ao, or discard */
function M(o = {}, code = '', x = {}) {
  const { b = [0.5, 0.5, 0.5], m = 0, r = 0.5, i = 0, shell = 0, def = '', a = 0, ...rest } = o;
  return new THREE.ShaderMaterial({
    uniforms: { ...G, ...x },
    defines: shell ? { SHELL: 1 } : {},
    vertexShader: VS,
    fragmentShader:
      LIB +
      (shell ? 'varying vec3 vS;' : '') +
      `varying vec3 vP,vN,vO;${def}
  void main(){vec3 v=normalize(cP-vP),n=normalize(vN);if(!gl_FrontFacing)n=-n;if(my<0.)n=dot(n,v)<0.?-n:n;vec3 base=vec3(${b.join()}),em=vec3(0.);float metal=float(${m}),ro=float(${r}),ao=1.,in_=float(${i});${code}
   float nv=clamp(dot(n,v),0.,1.);vec3 R=reflect(-v,n),F0=mix(vec3(.04),base,metal),F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);vec3 df=D(vP,n)*base*(1.-metal),sp=E(vP,R,ro)*F;
   if(in_>.5){float w=smoothstep(.35,1.35,(vP.y/kY));df*=.22+.38*w;sp*=.16+.30*w;vec3 l=vec3(clamp(abs(vP.x),0.,.84)*sign(vP.x)-vP.x+sign(vP.x)*(.86-abs(vP.x)),.90-(vP.y/kY),0.);float d1=length(vec2(.86-abs(vP.x),.90-(vP.y/kY))),d2=length(vec2(.70-vP.z,.93-(vP.y/kY)));df+=base*ac*(.10/(.06+d1*d1*5.)+.13/(.05+d2*d2*4.))*(.75+.25*dm)*.55;df+=base*vec3(.55,.7,1.)*.05/(.06+d2*d2*6.);vec3 dl=vec3(0.,1.66,-.15)-vec3(vP.x,vP.y/kY,vP.z);float dd=dot(dl,dl);df+=base*vec3(1.,.93,.84)*(1.-dm)*rl*(.16+.84*max(dot(n,dl/sqrt(dd)),0.))*.38/(.25+dd);}
   vec3 c=(df+sp)*ao+em;c+=base*(1.-metal)*HL(vP,n)*(1.-in_);gl_FragColor=vec4(c,${a ? 'float(' + a + ')' : '0.'});}`,
    ...rest,
  });
}

/* =============== body surface: curves along the car, sections across it =============== */
const curve = (p) => (z) => {
  let i = 0;
  while (i < p.length - 2 && z > p[i + 1][0]) i++;
  const a = p[max(i - 1, 0)],
    b = p[i],
    c = p[i + 1],
    d = p[min(i + 2, p.length - 1)],
    h = c[0] - b[0],
    t = clamp((z - b[0]) / h);
  const m = (q, r, s) => {
      const k1 = (r[1] - q[1]) / (r[0] - q[0] || 1),
        k2 = (s[1] - r[1]) / (s[0] - r[0] || 1);
      return q === r ? k2 : r === s ? k1 : (k1 + k2) / 2;
    },
    m0 = m(a, b, c) * h,
    m1 = m(b, c, d) * h,
    t2 = t * t,
    t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m1;
};

export {
  V2,
  V3,
  PI,
  sin,
  cos,
  min,
  max,
  abs,
  hypot,
  exp,
  floor,
  sqrt,
  random,
  clamp,
  lerp,
  smooth,
  damp,
  calm,
  touch,
  C,
  u,
  rnd,
  G,
  LIB,
  M,
  curve,
  $,
};
