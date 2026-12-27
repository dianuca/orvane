/* The studio, the road, the camera and the controls. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  $,
  abs,
  C,
  calm,
  clamp,
  cos,
  curve,
  damp,
  exp,
  floor,
  G,
  hypot,
  lerp,
  LIB,
  M,
  max,
  min,
  PI,
  random,
  rnd,
  sin,
  smooth,
  sqrt,
  touch,
  u,
  V2,
  V3,
} from './light.js';
import { nordCar } from './nord.js';
import { coupeCar } from './coupe.js';

/* =============== renderer =============== */
const gl = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
gl.toneMapping = THREE.NoToneMapping;
gl.setClearColor(0, 0);
const scene = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(32, 1, 0.05, 3000),
  car = new THREE.Group(),
  env = new THREE.Group();
scene.add(car, env);
const WR = 0.405;
const cars = [nordCar(), coupeCar()];
let kc = 0,
  K = cars[0];
car.add(K.root);
/* =============== floor, road, tunnel, mountains =============== */
const STONE0 = `vec3 stone(vec2 p){float a=fb(p*.55+2.),b=fb(p*2.6+vec2(a*3.,0.)),v=abs(fb(p*.42+vec2(b*.35,a*.5)+9.)-.5);return vec3(1.,.985,.96)*(.84+.20*a+.06*b)*(1.-.30*smoothstep(.020,.0,v))*(1.-.05*ns(p*42.));}`;
const refl = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
const Rz = { value: new V2(1, 1) },
  px = u(800);
const EV =
  'varying vec3 vP;varying vec2 q;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const ev = (vs, fs, o = {}, x = {}) =>
  new THREE.ShaderMaterial({ uniforms: { ...G, ...x }, vertexShader: vs, fragmentShader: LIB + fs, ...o });
const HAZ = `vec3 hz(vec3 c,vec3 p){vec3 d=p-cP;float l=length(d);float w=tun(p.z+S)*step(length(vec2(p.x,p.y-.6)),7.);vec3 s=sky(normalize(vec3(d.x,max(d.y,0.)+l*.02,d.z)),.3);return mix(mix(c,s,(1.-exp(-pow(l*.0042*(1.+wi*1.5),1.4)))*(1.-w))*wl,bg*2.5,kf(l));}`;
{
  const g = new THREE.PlaneGeometry(400, 1600, 1, 1);
  g.rotateX(-PI / 2);
  g.translate(0, 0, 500);
  const m = new THREE.Mesh(
    g,
    ev(
      EV,
      HAZ +
        STONE0 +
        `varying vec3 vP;uniform sampler2D rT;uniform vec2 rz;
 void main(){if(ph>.004&&dm<.5&&length(vP.xz)>4.15)discard;vec3 v=normalize(cP-vP),n=vec3(0.,1.,0.);vec2 uv=gl_FragCoord.xy/rz;float d=length(vP-cP);float jt=h1(gl_FragCoord.xy+fract(T)*17.);float z=vP.z+S,ax=abs(vP.x+1.85);
  float rr=mix(.004,.012,dm);vec4 rf=vec4(0.);for(int i=0;i<7;i++){float a=(float(i)+jt)*2.4,r=sqrt((float(i)+.5)/7.);rf+=texture(rT,uv+vec2(cos(a),sin(a)*2.2)*r*rr*(1.+dm));}rf/=7.;
  float cs=carS(vP.xz),F=.04+.96*pow(1.-clamp(v.y,0.,1.),5.);
  /* studio */
  float wR=dm*(1.-kf(d));vec3 st=vec3(0.),ro_=vec3(0.);if(wR<.999){float r=length(vP.xz);vec2 dq=abs(vP.xz)-vec2(.70,2.05);float sd=length(max(dq,0.))+min(max(dq.x,dq.y),0.);float ao=(1.-.86*smoothstep(.34,-.22,sd))*(1.-.34*exp(-max(sd,0.)*1.35));vec3 b=bg*2.5*(.92+.08*exp(-r*r*.012))*ao;if(ph>.004)b*=mix(vec3(1.),stone(vP.xz)*.93,ph)*(1.+.06*smoothstep(4.08,4.13,r)*ph);float k=clamp(.10+.75*F,0.,1.);st=b*(1.-k*rf.a*.9)+rf.rgb*k*.9;float fd=smoothstep(7.,30.,d);if(ws>.01){float a=fb(vP.xz*1.6),q=fb(vP.xz*9.);vec3 k=vec3(.80,.86,.96)*bg*2.9*(.80+.34*a+.10*q)*mix(ao,1.,.12);k+=vec3(1.)*step(.985,h1(floor(vP.xz*150.)))*.35*exp(-d*.12);st=mix(st,k,ws*smoothstep(.10,.45,a*.7+.35*smoothstep(-.1,.6,sd)));}st=mix(st,bg*2.5,fd*(1.-ph));st+=HL(vP,n)*(.05+.34*ws)*rl;
   vec2 ty=abs(vP.xz)-vec2(.84,1.5);st*=1.-.55*(1.-ws*.5)*exp(-dot(ty*vec2(5.5,3.4),ty*vec2(5.5,3.4)));}
  if(dm>.001){float w=tun(z);float an=fb(vP.xz*vec2(3.,3.)+vec2(0.,S*3.)),bg2=fb(vec2(vP.x*.3,z*.05));float rd=smoothstep(5.7,5.5,ax);vec3 k=mix(vec3(.085,.075,.062)*(.6+.8*an),vec3(.050,.050,.054)*(.7+.35*an+.35*bg2),rd);float aa=.02+d*.0012;float e=smoothstep(.07+aa,.05-aa*.3,abs(ax-5.15));float c=smoothstep(.065+aa,.045,abs(ax))*step(.5,fract(z/9.));k=mix(k,vec3(.62),max(e,c)*.85*rd);float cv=0.;if(wi>.01){float tk=min(abs(abs(vP.x)-.84),abs(abs(vP.x+3.7)-.84))+(an-.5)*.34;cv=wi*(1.-w)*mix(1.,.16,smoothstep(.46,.16,tk)*rd)*smoothstep(.22,.46,an*.55+bg2*.6);k=mix(k,vec3(.80,.84,.91)*(.80+.36*an),cv*.94);}
   vec3 c0=k*D(vP,n)*(1.-.93*cs)+k*HL(vP,n)*3.2*(1.-cs);float wt=.30*smoothstep(.42,.62,bg2)+.10;float fr_=exp(-d*.05);vec3 rn=normalize(vec3((an-.5)*.05*fr_,1.,(ns(vP.zx*4.+S*4.)-.5)*.05*fr_));c0+=road(vP,reflect(-v,rn),.10+min(d*.006,.35))*F*(wt+.25*w)*(1.-cv)*(1.-rf.a)*rd*(1.-cs);c0+=rf.rgb*(.05+.55*F)*rd*(1.-cv*.85);c0+=vec3(1.,.04,.02)*(.08*lon+.26*brk)*exp(-dot(vP-vec3(0.,0.,-3.1),vP-vec3(0.,0.,-3.1))*.5);
   ro_=hz(c0,vP);}
  gl_FragColor=vec4(mix(st*rl,ro_,wR),1.);}`,
      {},
      { rT: u(refl.texture), rz: Rz },
    ),
  );
  m.frustumCulled = false;
  env.add(m);
}
const bgM = new THREE.Mesh(
  new THREE.SphereGeometry(1500, 40, 24),
  ev(
    EV,
    `varying vec3 vP;void main(){vec3 r=normalize(vP-cP);vec3 a=bg*(2.5-.5*smoothstep(.10,.85,r.y));vec3 c=mix(a*rl,dm>.001?sky(r,0.)*wl:a,dm*(1.-kf(900.)));gl_FragColor=vec4(c,1.);}`,
    { side: THREE.BackSide, depthWrite: false },
  ),
);
bgM.renderOrder = 8;
bgM.frustumCulled = false;
env.add(bgM);
const drv = new THREE.Group();
env.add(drv);
const HGT = `float hg(vec2 w){float x=abs(w.x+1.85),m=mod(w.y,1100.),t=smoothstep(205.,262.,m)*smoothstep(675.,618.,m);float n=fb(w*.011+3.),r=1.-abs(ns(w*.0065+9.)*2.-1.);float h=smoothstep(8.,70.,x)*(n*26.+r*r*36.)+smoothstep(6.5,11.,x)*(ns(w*.16)*.9-.25);h=mix(h,max(h,34.+n*22.),t*smoothstep(7.6,10.5,x));return (h*(x<7.?0.:1.)-smoothstep(9.,6.,x)*.35)*snk-(1.-snk)*.12;}`;
{
  const X = [];
  for (let i = 0; i <= 46; i++) {
    const f = i / 46;
    X.push(6.4 + Math.pow(f, 2.1) * 230);
  }
  const Z = [];
  const cz = 6;
  for (let i = 0; i <= 132; i++) Z.push(-90 + i * cz);
  const p = [],
    ix = [];
  for (const s of [1, -1]) {
    const o = p.length / 3;
    Z.forEach((z, j) =>
      X.forEach((x, i) => {
        p.push(s * x - 1.85, 0, z);
        if (i < 46 && j < 132) {
          const a = o + j * 47 + i;
          ix.push(
            ...(s > 0
              ? [a, a + 47, a + 1, a + 1, a + 47, a + 48]
              : [a, a + 1, a + 47, a + 1, a + 48, a + 47]),
          );
        }
      }),
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const m = new THREE.Mesh(
    g,
    ev(
      `uniform float S,snk;uniform sampler2D nT;varying vec3 vP,vn;float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nT,(i+f+.5)/256.).r;}float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}${HGT}void main(){vec3 p=position;p.z-=mod(S,6.);vec2 w=vec2(p.x,p.z+S);p.y=hg(w);float e=2.;vn=normalize(vec3(p.y-hg(w+vec2(e,0.)),e,p.y-hg(w+vec2(0.,e))));vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      HAZ +
        `varying vec3 vP,vn;void main(){if(dm<.01)discard;vec2 w=vec2(vP.x,vP.z+S);vec3 n=normalize(vn+vec3(ns(w*1.7)-.5,0.,ns(w*1.7+9.)-.5)*.7);float a=fb(w*.35),sn=max(smoothstep(.62,.80,n.y+(a-.5)*.35)*smoothstep(9.,26.,vP.y+a*10.),wi*smoothstep(.50,.72,n.y+(a-.5)*.4));vec3 k=mix(mix(vec3(.10,.075,.060),vec3(.075,.085,.045),smoothstep(.70,.85,n.y))*(.5+.9*a),vec3(.62,.64,.70),sn);vec3 c=k*D(vec3(vP.x,vP.y,1e4),n)*1.25+k*HL(vP,n)*2.;gl_FragColor=vec4(hz(c,vP),dm);}`,
      { side: THREE.DoubleSide },
    ),
  );
  m.frustumCulled = false;
  m.renderOrder = 4;
  drv.add(m);
  /* pines along the road */
  const cn = [];
  for (const [r, h, y] of [
    [1.5, 2.6, 2.0],
    [1.15, 2.3, 3.4],
    [0.75, 2.0, 4.8],
  ])
    cn.push(new THREE.ConeGeometry(r, h, 7, 1, true).translate(0, y, 0));
  const t = mergeGeometries(cn),
    I = new THREE.InstancedBufferGeometry();
  I.index = t.index;
  I.attributes = t.attributes;
  const n = touch ? 260 : 620,
    a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = 9.5 + Math.pow(rnd(), 1.7) * 95;
    a.set([(rnd() < 0.5 ? 1 : -1) * x - 1.85, rnd() * 700, 0.8 + rnd() * 1.0, rnd()], i * 4);
  }
  I.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4));
  I.instanceCount = n;
  const q = new THREE.Mesh(
    I,
    ev(
      `uniform float S,snk;uniform sampler2D nT;attribute vec4 a;varying vec3 vP,vn;varying float I;float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return texture(nT,(i+f+.5)/256.).r;}float fb(vec2 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}${HGT}void main(){float z=mod(a.y-S,700.)-80.;float mt=mod(z+S,1100.),tk=step(195.,mt)*step(mt,685.);vec3 p=position*a.z*(1.-tk)*snk;p+=vec3(a.x,hg(vec2(a.x,z+S))-.4,z);I=a.w;vP=p;vn=normal;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      HAZ +
        `varying vec3 vP,vn;varying float I;void main(){if(dm<.01)discard;vec3 n=normalize(vn);vec3 k=mix(vec3(.030,.055,.040),vec3(.060,.085,.055),I);k=mix(k,vec3(.70,.74,.82),wi*smoothstep(.25,.75,n.y+(fb(vP.xz*2.3+vP.y*3.)-.5)*1.1));vec3 c=k*D(vec3(0.,0.,1e4),n)*1.3+k*HL(vP,n)*2.5;gl_FragColor=vec4(hz(c,vP),dm);}`,
      { side: THREE.DoubleSide },
    ),
  );
  q.frustumCulled = false;
  q.renderOrder = 3;
  drv.add(q);
}
/* tunnel tube, portals, rails, lamps, all wrapped along the distance travelled */
const portals = [];
{
  const g = new THREE.CylinderGeometry(6.245, 6.245, 400, 64, 1, true, 0, 2 * PI);
  g.rotateX(PI / 2);
  const t = new THREE.Mesh(
    g,
    ev(
      EV,
      `varying vec3 vP;void main(){if(dm<.01||vP.y<-.05)discard;float a=atan(vP.y-.6,vP.x);vec3 c=tubeC(a,vP.z+S,min(max(abs(vP.z)-25.,0.)*.0011,.28));float w=smoothstep(.9,1.0,vP.y)*.0;c+=vec3(.012)*step(.92,fract((vP.z+S)/3.));c=mix(c*wl,bg*2.5,kf(length(vP-cP)));gl_FragColor=vec4(c,dm);}`,
      { side: THREE.BackSide },
    ),
  );
  t.position.y = 0.6;
  t.frustumCulled = false;
  t.renderOrder = 2;
  drv.add(t);
  portals.push([t, 440]);
  const s = new THREE.Shape([new V2(-46, -1), new V2(46, -1), new V2(46, 64), new V2(-46, 64)]),
    h = new THREE.Path();
  h.absarc(0, 0.6, 6.2, -0.2, PI + 0.2, false);
  s.holes.push(h);
  const pg = new THREE.ShapeGeometry(s, 48);
  for (const z of [239.8, 640.2]) {
    const m = new THREE.Mesh(
      pg,
      ev(
        EV,
        HAZ +
          `varying vec3 vP;void main(){if(dm<.01)discard;float r=length(vP.xy-vec2(0.,.6)),a=fb(vP.xy*.5);if(vP.y>38.+20.*fb(vec2(vP.x*.07+4.,2.))||abs(vP.x)>14.+8.*fb(vec2(vP.y*.2,7.)))discard;vec3 k=mix(mix(vec3(.10,.08,.072),vec3(.55,.57,.63),max(smoothstep(14.,30.,vP.y+a*14.)*smoothstep(.35,.55,a),wi*smoothstep(.30,.50,a)*.9)),vec3(.20,.19,.19),step(r,8.4))*(.6+.6*a);vec3 c=k*D(vec3(0.,0.,1e4),vec3(0.,.75,-.4))*1.3+k*HL(vP,vec3(0.,0.,-1.))*1.5;c+=vec3(1.,.93,.84)*smoothstep(.09,.05,abs(r-6.5))*3.;gl_FragColor=vec4(hz(c,vP),dm);}`,
        { side: THREE.DoubleSide },
      ),
    );
    m.frustumCulled = false;
    drv.add(m);
    portals.push([m, z]);
  }
  const wrap = (g, n, st, x, fs) => {
    const I = new THREE.InstancedBufferGeometry();
    I.index = g.index;
    I.attributes = g.attributes;
    I.setAttribute(
      'i',
      new THREE.InstancedBufferAttribute(
        new Float32Array(n).map((_, k) => k),
        1,
      ),
    );
    I.instanceCount = n;
    const m = new THREE.Mesh(
      I,
      ev(
        `uniform float S,snk;attribute float i;varying vec3 vP,vn;varying vec2 q;varying float tk;void main(){q=uv;vn=normal;float z=i*${st}.-60.-mod(S,${st}.);vec3 p=position+vec3(${x},0.,z);p.y=p.y*snk-(1.-snk)*.6;float m=mod(p.z+S,1100.);tk=step(236.,m)*step(m,644.);vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        HAZ + 'varying vec3 vP,vn;varying vec2 q;varying float tk;' + fs,
        { side: THREE.DoubleSide },
      ),
    );
    m.frustumCulled = false;
    drv.add(m);
    return m;
  };
  const rg = mergeGeometries([
    new THREE.BoxGeometry(0.05, 0.3, 4).translate(0, 0.62, 0),
    new THREE.BoxGeometry(0.1, 0.8, 0.12).translate(0.08, 0.35, 0),
  ]);
  for (const x of ['4.55', '-8.25'])
    wrap(
      rg,
      touch ? 70 : 120,
      4,
      x,
      'void main(){if(dm<.01||tk>.5)discard;vec3 n=normalize(vn);if(dot(n,cP-vP)<0.)n=-n;vec3 k=vec3(.42);vec3 c=k*D(vP,n)*.6+E(vP,reflect(normalize(vP-cP),n),.35)*.35+k*HL(vP,n);gl_FragColor=vec4(hz(c,vP),dm);}',
    );
  const lg = mergeGeometries([
    new THREE.CylinderGeometry(0.05, 0.09, 7, 8).translate(0, 3.5, 0),
    new THREE.BoxGeometry(2.4, 0.07, 0.12).translate(-1.15, 7, 0),
    new THREE.BoxGeometry(0.9, 0.05, 0.2).translate(-1.95, 6.93, 0),
  ]);
  wrap(
    lg,
    16,
    40,
    '5.6',
    'void main(){if(dm<.01||tk>.5)discard;vec3 n=normalize(vn);vec3 c=vec3(.10)*D(vP,n)+vec3(1.,.80,.55)*step(vP.y,6.92)*step(6.9,vP.y)*mix(3.,9.,nt);gl_FragColor=vec4(hz(c,vP),dm);}',
  );
}
/* beams */
const beamM = ev(
  'varying vec3 vP,vn;varying float l;void main(){l=uv.y;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  'varying vec3 vP,vn;varying float l;void main(){float f=pow(abs(dot(normalize(vn),normalize(cP-vP))),2.4);gl_FragColor=vec4(vec3(1.,.96,.9)*f*HK*exp(-l*4.2)*(1.-l)*(.06+.10*wi)*(1.-inn)*dm*(1.-wo),1.);}',
  {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    side: THREE.DoubleSide,
  },
);
const beams = [];
for (const s of [1, -1]) {
  const g = new THREE.CylinderGeometry(2.6, 0.06, 15, 36, 1, true);
  g.translate(0, 7.5, 0);
  g.rotateX(PI / 2 + 0.03);
  const m = new THREE.Mesh(g, beamM);
  m.position.set(s * 0.69, 0.64, 2.32);
  m.rotation.y = s * 0.05;
  m.frustumCulled = false;
  env.add(m);
  beams.push(m);
}

/* falling snow: each flake stretches along the wind it meets */
const flk = (() => {
  const n = touch ? 1800 : 4200,
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map(rnd), 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    ev(
      `attribute vec4 a;uniform float T,S,spd;uniform vec3 cP;varying vec2 q;varying float al;varying vec3 vP;void main(){q=position.xy;vec3 B=vec3(26.,12.,34.);vec3 p=a.xyz*B+vec3(sin(T*.6+a.w*30.)*.5+T*.25,-T*(.75+a.w*.5),cos(T*.5+a.x*20.)*.4-S);vec3 o=cP+vec3(0.,1.5,0.);p=mod(p-o,B)-B*.5+o;vP=p;vec4 v=viewMatrix*vec4(p,1.);vec3 w=(viewMatrix*vec4(.25,-.95,-spd,0.)).xyz;vec2 d=w.xy-v.xy/v.z*w.z;float l=length(d),z=-v.z;d=l>.001?d/l:vec2(0.,1.);float r=(.011+.021*a.w*a.w*a.w)*(1.+z*.04);float st=r+min(l*.011,.42);v.xy+=vec2(-d.y,d.x)*position.x*r+d*position.y*st;al=smoothstep(.9,2.8,z)*smoothstep(17.,9.,z)*r/mix(r,st,.55);if(abs(p.x)<1.02&&p.y<1.85&&abs(p.z)<2.5)al=0.;gl_Position=projectionMatrix*v;}`,
      `varying vec2 q;varying float al;varying vec3 vP;uniform float k;void main(){float w=dm>.5?1.-tun(vP.z+S):1.;float a=smoothstep(1.,.15,length(q))*al*k*w;vec3 c=mix(vec3(1.7,1.8,1.95)*rl,(vec3(1.35,1.40,1.55)*mix(1.,.16,nt)+HL(vP,vec3(0.,0.,1.))*.55)*wl,dm*(1.-kf(12.)));gl_FragColor=vec4(c,a);}`,
      { transparent: true, depthWrite: false, side: THREE.DoubleSide },
      { k: u(0) },
    ),
  );
  m.frustumCulled = false;
  m.renderOrder = 30;
  env.add(m);
  return m;
})();
/* powder thrown up by the wheels */
const pwd = (() => {
  const n = touch ? 70 : 150,
    g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map(rnd), 4));
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    ev(
      `attribute vec4 a;uniform float T,spd,k;varying vec2 q;varying float al,h;varying vec3 vP;void main(){q=position.xy;h=a.w;float l=fract(a.x+T*(1.1+a.y*.7)),s=a.z>.5?.86:-.86;vec3 p=vec3(s+(a.y-.5)*1.6*l*(.4+l),.12+l*(1.-l*.35)*(.35+1.1*a.w)*min(spd*.035,1.2),(a.w>.45?-1.75:1.15)-l*(2.+spd*.16));vP=p;vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(.12+l*1.1);al=k*(1.-l)*(1.-l)*smoothstep(0.,.10,l)*.34*smoothstep(.6,2.,-v.z);gl_Position=projectionMatrix*v;}`,
      `varying vec2 q;varying float al,h;varying vec3 vP;void main(){float r=length(q),n=fb(q*1.7+h*40.+T*.6);float a=al*smoothstep(1.,.1,r+(n-.5)*1.1);vec3 c=vec3(.84,.88,.96)*D(vP,vec3(0.,1.,0.))+vec3(1.,.05,.03)*brk*.25*smoothstep(-1.8,-3.,vP.z);gl_FragColor=vec4(c*1.1,a);}`,
      { transparent: true, depthWrite: false },
      { k: u(0) },
    ),
  );
  m.frustumCulled = false;
  m.renderOrder = 29;
  env.add(m);
  return m;
})();

/* a low disc of pale stone lifts the car in the studio, and sinks away before the drive */
const PR = 4.15,
  PH = 0.52,
  STONE =
    STONE0; /*`vec3 stone(vec2 p){float a=fb(p*.55+2.),b=fb(p*2.6+vec2(a*3.,0.)),v=abs(fb(p*.42+vec2(b*.35,a*.5)+9.)-.5);*/
const plinth = new THREE.Group();
env.add(plinth);
{
  const g = new THREE.CylinderGeometry(PR, PR, PH, 160, 1, true);
  g.translate(0, -PH / 2, 0);
  const side = new THREE.Mesh(
    g,
    ev(
      'varying vec3 vP,vn;varying float h;void main(){h=uv.y;vn=normal;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      STONE +
        `varying vec3 vP,vn;varying float h;void main(){vec3 n=normalize(vn);float a=atan(n.x,n.z);vec3 k=stone(vec2(a*4.1,vP.y*1.3+4.));float l=.50+.34*max(dot(n,normalize(vec3(-.55,0.,.8))),0.)-.10*max(n.x,0.);l*=mix(.80,1.,smoothstep(0.,.55,h));l+=.30*smoothstep(.955,.985,h);gl_FragColor=vec4(bg*2.5*k*l*rl,1.);}`,
    ),
  );
  side.frustumCulled = false;
  plinth.add(side);
  const f = new THREE.PlaneGeometry(400, 400);
  f.rotateX(-PI / 2);
  const low = new THREE.Mesh(
    f,
    ev(
      EV,
      `varying vec3 vP;void main(){float r=length(vP.xz)-${PR};if(r<-.2&&ph>.02)discard;float ao=1.-.30*exp(-max(r,0.)*1.5)-.10*exp(-max(r,0.)*.45);vec3 c=bg*2.5*mix(1.,ao,ph);float d=length(vP-cP);c=mix(c,bg*2.5,smoothstep(9.,32.,d));gl_FragColor=vec4(c*rl,1.);}`,
    ),
  );
  low.frustumCulled = false;
  low.position.y = -PH;
  plinth.add(low);
}

/* the name stands in the studio, behind the car */
const nameC = document.createElement('canvas');
nameC.width = touch ? 2048 : 3072;
nameC.height = nameC.width / 2;
const nameT = new THREE.CanvasTexture(nameC);
nameT.anisotropy = 16;
const NM = ['Nord', 'Coup\u00e9'];
function drawName() {
  const x = nameC.getContext('2d');
  const h = nameC.width / 2048;
  x.setTransform(h, 0, 0, h, 0, 0);
  x.clearRect(0, 0, 2048, 1024);
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  let z = 860;
  do {
    z -= 20;
    x.font = `400 ${z}px "Bodoni Moda",Didot,"Bodoni MT","Times New Roman",serif`;
  } while (x.measureText(NM[kc]).width > 1960);
  x.fillText(NM[kc], 1024, 790);
  nameT.needsUpdate = true;
}
const nameM = new THREE.ShaderMaterial({
    uniforms: { t: u(nameT), k: u(1) },
    transparent: true,
    depthWrite: false,
    vertexShader:
      'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 q;uniform sampler2D t;uniform float k;void main(){float a=texture2D(t,q).a*k;gl_FragColor=vec4(vec3(.010,.011,.014),a);}',
  }),
  nameP = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.3), nameM);
{
  const a = Math.atan2(4.9, 6.6),
    d = 3.1;
  nameP.position.set(-sin(a) * d - cos(a) * 1.15, 2.25, -cos(a) * d + sin(a) * 1.15);
  nameP.rotation.y = a;
  nameP.renderOrder = 9;
  env.add(nameP);
}

/* =============== picture =============== */
const QV = 'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
sRT.depthTexture = new THREE.DepthTexture(4, 4);
sRT.depthTexture.type = THREE.UnsignedIntType;
class Motion extends Pass {
  constructor() {
    super();
    this.u = {
      tC: u(sRT.texture),
      tD: u(sRT.depthTexture),
      M: u(new THREE.Matrix4()),
      k: u(0),
      T: G.T,
      nf: u(new V2(0.08, 3000)),
      foc: u(6),
      ap: u(0),
      asp: u(1.6),
    };
    this.q = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: QV,
        depthTest: false,
        depthWrite: false,
        fragmentShader: `varying vec2 q;uniform sampler2D tC,tD;uniform mat4 M;uniform vec2 nf;uniform float k,T,foc,ap,asp;float lz(vec2 p){float d=texture2D(tD,p).r;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}float coc(float z){return clamp((1./foc-1./z)*ap,-.016,.016);}
  vec3 dof(vec3 c0){float z=lz(q),c=abs(coc(z));float ang=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;vec3 s=c0;float w=1.;for(int i=0;i<48;i++){float f=sqrt((float(i)+.5)/48.),a=float(i)*2.39996+ang;vec2 o=vec2(cos(a),sin(a)*asp)*f*.016;vec2 p=q+o;float zs=lz(p),cs=abs(coc(zs));if(zs>z)cs=min(cs,c*1.6);float g=smoothstep(f*.016-.0012,f*.016+.0012,cs);vec3 t=min(texture2D(tC,p).rgb,vec3(9.));if(t.r==t.r){s+=t*g;w+=g;}}return s/w;}
  void main(){vec4 c=texture2D(tC,q);if(!(dot(c.rgb,c.rgb)<1e7))c.rgb=vec3(0.);c.rgb=min(c.rgb,vec3(24.));vec4 p=M*vec4(vec3(q,texture2D(tD,q).r)*2.-1.,1.);vec2 v=(q-(p.xy/max(p.w,.001)*.5+.5))*k;float l=length(v);if(l>.085)v*=.085/l;if(ap>.0005){gl_FragColor=vec4(dof(c.rgb),1.);return;}v*=c.a;if(k<.001||l*c.a<.0006){gl_FragColor=vec4(c.rgb,1.);return;}
  float j=fract(sin(dot(gl_FragCoord.xy+fract(T)*37.,vec2(12.9898,78.233)))*43758.5)-.5;vec3 s=c.rgb;float w=1.;for(int i=0;i<13;i++){vec4 a=texture2D(tC,clamp(q+v*((float(i)+.5+j)/13.-.5),.001,.999));if(dot(a.rgb,a.rgb)<1e7){float g=step(.6,a.a);s+=min(a.rgb,vec3(24.))*g;w+=g;}}gl_FragColor=vec4(s/w,1.);}`,
      }),
    );
  }
  render(r, w) {
    const vis = [];
    G.my.value = -1;
    car.scale.y = -1;
    K.cab.visible = false;
    /* the floor never sees the cabin */ car.updateMatrixWorld(true);
    env.visible = false;
    r.setRenderTarget(refl);
    r.clear();
    r.render(scene, cam);
    K.cab.visible = true;
    car.scale.y = 1;
    car.updateMatrixWorld(true);
    G.my.value = 1;
    env.visible = true;
    r.setRenderTarget(sRT);
    r.clear();
    r.render(scene, cam);
    r.setRenderTarget(w);
    this.q.render(r);
  }
}
class Finish extends Pass {
  constructor() {
    super();
    this.u = {
      T: G.T,
      tD: u(null),
      ex: u(1),
      f: u(0),
      fc: u(new THREE.Color(0, 0, 0)),
      bg: G.bg,
      vg: u(0.5),
    };
    this.q = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: QV,
        fragmentShader: `varying vec2 q;uniform sampler2D tD;uniform float T,ex,f,vg;uniform vec3 fc;uniform vec3 bg;void main(){vec2 o=q-.5;float r=dot(o,o);vec3 c=texture2D(tD,q).rgb;if(!(dot(c,c)<1e8))c=vec3(.1);c*=ex*(1.-r*vg);c=mix(c,fc,f);c=c*(2.51*c*.80+.03)/(c*(2.43*c*.80+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));gl_FragColor=vec4(c,1.);}`,
      }),
    );
  }
  render(r, w, rd) {
    this.u.tD.value = rd.texture;
    r.setRenderTarget(this.renderToScreen ? null : w);
    this.q.render(r);
  }
}
/* last step: a clean upscale to the screen's own pixels, then sharpening that backs off where contrast is already high */
class Sharp extends Pass {
  constructor() {
    super();
    this.u = { tD: u(null), px: u(new V2()), k: u(0.55), T: G.T };
    this.q = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: this.u,
        vertexShader: QV,
        fragmentShader: `varying vec2 q;uniform sampler2D tD;uniform vec2 px;uniform float k,T;
  vec3 cr(vec2 uv){vec2 s=uv/px,c=floor(s-.5)+.5,f=s-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,p=(c+w2/w)*px,a=(c-1.)*px,b=(c+2.)*px;vec4 r=vec4(texture2D(tD,p).rgb,1.)*w.x*w.y;r+=vec4(texture2D(tD,vec2(p.x,a.y)).rgb,1.)*w.x*w0.y+vec4(texture2D(tD,vec2(a.x,p.y)).rgb,1.)*w0.x*w.y+vec4(texture2D(tD,vec2(b.x,p.y)).rgb,1.)*w3.x*w.y+vec4(texture2D(tD,vec2(p.x,b.y)).rgb,1.)*w.x*w3.y;return r.rgb/r.a;}
  void main(){vec3 c=cr(q),n=texture2D(tD,q+vec2(0.,px.y)).rgb,s=texture2D(tD,q-vec2(0.,px.y)).rgb,e=texture2D(tD,q+vec2(px.x,0.)).rgb,w=texture2D(tD,q-vec2(px.x,0.)).rgb,lo=min(c,min(min(n,s),min(e,w))),hi=max(c,max(max(n,s),max(e,w)));vec3 a=sqrt(clamp(min(lo,1.-hi)/max(hi,.001),0.,1.));float g=-dot(a,vec3(.3,.5,.2))*mix(.10,.20,k);c=(c+(n+s+e+w)*g)/(1.+4.*g);c=clamp(c,lo*.985,hi*1.015);c+=(fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.005;gl_FragColor=vec4(c,1.);}`,
      }),
    );
  }
  render(r, w, rd) {
    this.u.tD.value = rd.texture;
    this.u.px.value.set(1 / rd.width, 1 / rd.height);
    r.setRenderTarget(this.renderToScreen ? null : w);
    this.q.render(r);
  }
}
const comp = new EffectComposer(
    gl,
    new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }),
  ),
  motion = new Motion(),
  fin = new Finish(),
  bloom = new UnrealBloomPass(new V2(2, 2), 0.24, 0.55, 1.25);
{
  const m = bloom.materialHighPassFilter,
    a = 'texture2D( tDiffuse, vUv );';
  m.fragmentShader = m.fragmentShader.replace(
    a,
    a + ' if(!(dot(texel.rgb,texel.rgb)<1e6)) texel=vec4(0.); texel.rgb=min(texel.rgb,vec3(8.));',
  );
}
const fxaa = new ShaderPass(FXAAShader);
comp.addPass(motion);
comp.addPass(bloom);
comp.addPass(fin);
comp.addPass(fxaa);
comp.addPass(new Sharp());
/* sharpness: the studio and the road each find the finest resolution this device can hold, and keep it */
let full = 1,
  dpr = 1;
const Q = { s: {}, d: {} },
  LO = touch ? 0.9 : 0.8,
  lo = (q) => (q === Q.d ? LO * 0.82 : LO);
function budget() {
  full = min(devicePixelRatio || 1, 2);
  for (const k of ['s', 'd']) {
    const q = Q[k];
    q.d = q.d0 = min(
      full,
      max(LO, sqrt((touch ? 16e5 : k === 's' ? 46e5 : 30e5) / (innerWidth * innerHeight))),
    );
    q.top = full;
    q.miss = 0;
    q.a = 0;
    q.lock = false;
  }
  dpr = Q[G.dm.value > 0.5 ? 'd' : 's'].d;
}
let qn = 0,
  qs = 0,
  qa = 0,
  hold = 30;
function res() {
  const q = G.dm.value > 0.5 ? Q.d : Q.s;
  if (q.d !== dpr) {
    dpr = q.d;
    inner();
    hold = 20;
    qn = qs = qa = 0;
  }
  return q;
}
function tune(r) {
  const q = res();
  if (!ready || sw || intro || (tr && tr.big) || hold-- > 0 || q.lock) return;
  qn++;
  qa += r;
  if (r > 0.0225) qs++;
  if (qn < 70) return;
  const f = qs / qn,
    a = qa / qn;
  qn = qs = qa = 0;
  if (q.a) {
    if (a > q.a * 0.94 && f > 0.6 && ++q.miss > 1) {
      q.d = q.d0;
      q.lock = true;
      return;
    }
    if (a <= q.a * 0.94) q.miss = 0;
    q.a = 0;
  }
  if (f > 0.6 && q.d > lo(q) + 0.01) {
    q.a = a;
    q.top = q.d * 0.93;
    q.d = max(lo(q), q.d * 0.86);
  } else if (f < 0.08 && q.d < q.top - 0.02) q.d = min(q.top, q.d * 1.14);
}
function inner() {
  const w = innerWidth,
    h = innerHeight;
  comp.setPixelRatio(dpr);
  comp.setSize(w, h);
  sRT.setSize(floor(w * dpr), floor(h * dpr));
  refl.setSize(floor((w * dpr) / 2), floor((h * dpr) / 2));
  Rz.value.set(floor(w * dpr), floor(h * dpr));
  bloom.setSize((w * dpr) / 2, (h * dpr) / 2);
  fxaa.uniforms.resolution.value.set(1 / (w * dpr), 1 / (h * dpr));
  motion.u.asp.value = w / h;
}
function size() {
  budget();
  gl.setPixelRatio(full);
  gl.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  inner();
  spans = secs.map((s) => [s.offsetTop, s.offsetTop + s.offsetHeight - innerHeight]);
}

/* =============== story: one camera stop per section =============== */
const secs = [...document.querySelectorAll('section')],
  tx = secs.map((s) => s.firstElementChild);
let spans = [];
const IN0 = { p: [0.1, 1.345, -0.4], l: [0.095, 1.0, 0.8], s: 0, f: 66, i: 1 };
const stops0 = [
  { p: [4.9, 1.05, 6.6], l: [0, 0.98, 0], s: 0.1, f: 32, ap: 0 },
  { p: [11.2, 1.25, 0.5], l: [0, 0.8, 0], s: 0.17, f: 30, ap: 0 },
  { p: [2.3, 0.92, 6.6], l: [0.1, 0.7, 1.6], s: -0.235, f: 29, ap: 0.026, fz: 5.0 },
  { p: [4.9, 0.72, 2.5], l: [0.92, 0.56, 1.25], s: 0.27, f: 28, ap: 0.036, fz: 4.1 },
  { p: [8.2, 1.9, -3.3], l: [0.2, 0.88, 0], s: -0.23, f: 31, ap: 0, d: 1 },
  { ...IN0, d: 1, ap: 0 },
  { p: [5.9, 1.45, 5.2], l: [0, 0.8, 0], s: 0.18, f: 31, ap: 0 },
  { p: [-5.4, 0.95, 7.0], l: [0, 0.9, 0], s: -0.225, f: 31, ap: 0 },
  { p: [-5.4, 1.45, -6.6], l: [0, 0.86, -0.1], s: -0.19, f: 30, ap: 0 },
];
const N0 = stops0.length - 1,
  cfgV0 = [
    stops0[6],
    { p: [4.3, 0.66, 2.9], l: [0.92, 0.5, 1.42], s: 0.24, f: 27, ap: 0.032, fz: 3.7 },
    { p: [-0.06, 1.4, 0.5], l: [0.26, 0.8, -0.75], s: 0.1, f: 66, i: 1 },
    { p: [0.1, 1.37, -0.3], l: [0.0, 0.9, 0.75], s: 0.2, f: 64, i: 1 },
  ];
const shots0 = [
  { p: [3.9, 0.75, 6.2], l: [0, 0.8, 0.6], f: 34, d: [-1.6, 0.5, 1.2] },
  { p: [-3.4, 1.7, -7.2], l: [0, 0.85, 2], f: 40, d: [1.8, -0.4, 1.0] },
  { p: [2.15, 0.36, 2.9], l: [0.9, 0.46, -0.8], f: 46, d: [0.25, 0.12, -0.8] },
  { p: [0, 1.32, -0.32], l: [0.04, 1.09, 1], f: 68, d: [0, 0, 0.1], i: 1 },
  { p: [-5.6, 0.9, 0.9], l: [0, 0.85, 0.2], f: 34, d: [0, 0.3, -2.4] },
  { p: [0.9, 2.7, 8.6], l: [0, 0.75, 0], f: 30, d: [-1.8, -0.9, -1.6] },
  { p: [1.06, 1.5, -1.7], l: [0.3, 1.06, 6], f: 58, d: [0.25, 0.1, 0.3] },
];
/* the coupe is lower, so every view comes down with it; close-ups of the wheels stay where they are */
const low = (a) =>
  a.i
    ? {
        ...a,
        p: [a.p[0], a.p[1] * 0.81, a.p[2] > 0.3 ? a.p[2] - 0.3 : a.p[2] - 0.12],
        l: [a.l[0], a.l[1] * 0.8, a.l[2] - 0.1],
      }
    : a.l[1] < 0.6
      ? a
      : { ...a, p: [a.p[0], a.p[1] * 0.9, a.p[2]], l: [a.l[0], a.l[1] * 0.8, a.l[2]], f: a.f * 0.96 };
const views = [
  [IN0, stops0, cfgV0, shots0],
  [low(IN0), stops0.map(low), cfgV0.map(low), shots0.map(low)],
];
let [IN, stops, cfgV, shots] = views[0];
let sw = null,
  ready = false,
  swA = 0,
  swL = 1;
let cam2 = 0,
  pos = 0,
  v = 0,
  gas = false,
  doorT = null,
  lightT = true,
  doorV = 0,
  last = 0,
  orbA = 0,
  orbB = 0,
  oa = 0,
  ob = 0,
  drag = null,
  shot = 0,
  shotT = 0,
  cfg = 0,
  first = true,
  cutF = false,
  dim = 0,
  doorG = 0;
const A = new V3(),
  B = new V3(),
  L = new V3(),
  L2 = new V3(),
  UP = new V3(0, 1, 0),
  pVP = new THREE.Matrix4(),
  nVP = new THREE.Matrix4(),
  iVP = new THREE.Matrix4(),
  TR = new THREE.Matrix4();
const state = { on: false, t: 0, mode: 'studio', a: 0, b: 0, p: 0 },
  inside = (p) => (p > 4.72 && p < 5.3 ? 1 : 0);
function where() {
  const y = scrollY;
  for (let i = 0; i < spans.length; i++) {
    if (y <= spans[i][1]) return i;
    const n = spans[i + 1];
    if (n && y < n[0]) return i + (y - spans[i][1]) / (n[0] - spans[i][1]);
  }
  return spans.length - 1;
}
/* where the camera wants to be right now */
const mkP = () => ({ p: new V3(), l: new V3(), f: 32, sh: 0, sy: 0, inn: 0, ap: 0, fz: 6 }),
  want = mkP(),
  from = mkP(),
  now = mkP(),
  cpP = (a, b) => {
    a.p.copy(b.p);
    a.l.copy(b.l);
    for (const k of ['f', 'sh', 'sy', 'inn', 'ap', 'fz']) a[k] = b[k];
  };
const way = curve;
function aim(dt, t) {
  const o = want,
    nar = smooth(1.15, 0.6, innerWidth / innerHeight);
  o.sh = o.sy = o.inn = o.ap = 0;
  o.fz = 6;
  let key;
  if (state.on) {
    if (cam2 === 0) {
      key = 's' + shot;
      const s = shots[shot],
        k = shotT / 6.4;
      A.fromArray(s.p).addScaledVector(B.fromArray(s.d), k);
      L.fromArray(s.l);
      o.f = s.f;
      o.inn = s.i || 0;
      if (nar > 0 && !o.inn) {
        A.sub(L)
          .multiplyScalar(1 + nar * 0.15)
          .add(L);
        o.f += nar * 20;
      }
    } else if (cam2 === 1) {
      key = 'e';
      A.set(5.7, 1.85, 6.1);
      L.set(0, kc ? 0.66 : 0.82, 0);
      o.f = 34;
      A.set(lerp(5.7, 4.0, nar), 1.85, lerp(6.1, 8.2, nar));
      o.f += nar * 20;
    } else {
      key = 'i';
      A.fromArray(IN.p);
      L.fromArray(IN.l);
      o.f = 68;
      o.inn = 1;
    }
    o.f += smooth(20, 70, v) * (calm ? 0 : 8);
  } else {
    const cf = pos > 5.75 && pos < 6.4 && cfg ? cfg : 0;
    key = 'p' + cf;
    const i = min(floor(pos), N0 - 1),
      fr = pos - i,
      e = fr * fr * (3 - 2 * fr),
      a = stops[i],
      b = stops[i + 1];
    if (cf) {
      const s = cfgV[cf];
      A.fromArray(s.p);
      L.fromArray(s.l);
      o.f = s.f;
      o.sh = s.s * (1 - nar);
      o.sy = nar * (s.i ? 0.13 : 0.2);
      o.inn = s.i || 0;
      o.ap = s.ap || 0;
      o.fz = s.fz || 6;
      if (nar && !s.i)
        A.sub(L)
          .multiplyScalar(1 + nar * 0.6)
          .add(L);
    } else {
      A.fromArray(a.p).lerp(B.fromArray(b.p), e);
      L.fromArray(a.l).lerp(L2.fromArray(b.l), e);
      if (i === 5) {
        A.set(
          lerp(IN.p[0], b.p[0], smooth(0.25, 1, e)),
          lerp(IN.p[1], b.p[1], e) + 1.7 * sin(e * PI),
          lerp(IN.p[2], b.p[2], smooth(0.1, 1, e)),
        );
      } else if (i === 4 && e > 0 && e < 1) {
        const q = IN.p,
          k = kc;
        A.set(
          way([
            [0, a.p[0]],
            [0.42, 3.3],
            [0.66, 1.5],
            [0.82, 0.6],
            [1, q[0]],
          ])(e),
          way([
            [0, a.p[1]],
            [0.42, k ? 1.32 : 1.56],
            [0.66, k ? 1.13 : 1.37],
            [0.82, k ? 1.09 : 1.345],
            [1, q[1]],
          ])(e),
          way([
            [0, a.p[2]],
            [0.42, -0.85],
            [0.66, k ? 0.1 : 0.06],
            [0.82, k ? 0.1 : 0.19],
            [1, q[2]],
          ])(e),
        );
      } else if (i > 5 || i < 4) {
        const w = lerp(hypot(a.p[0], a.p[2]), hypot(b.p[0], b.p[2]), e),
          h = hypot(A.x, A.z);
        if (h > 0.1) {
          A.x *= w / h;
          A.z *= w / h;
        }
      }
      o.f = lerp(a.f, b.f, e);
      o.inn = inside(pos);
      o.sh = lerp(a.s, b.s, e) * (1 - nar);
      o.sy = nar * (0.13 + 0.07 * smooth(0.6, 0.1, abs(pos - 6))) * (1 - o.inn);
      o.ap = lerp(a.ap || 0, b.ap || 0, e);
      o.fz = lerp(a.fz || 6, b.fz || 6, e);
      if (!o.inn)
        A.sub(L)
          .multiplyScalar(1 + nar * 0.75)
          .add(L);
      if (pos < 1.6 && !calm) A.applyAxisAngle(UP, 0.05 * sin(t * 0.22));
    }
  }
  if (o.inn) {
    L2.copy(L).sub(A).applyAxisAngle(UP, -oa);
    B.set(L2.z, 0, -L2.x).normalize();
    L2.applyAxisAngle(B, ob * 0.8);
    L.copy(A).add(L2);
  } else {
    B.copy(A)
      .sub(L)
      .applyAxisAngle(UP, oa + swA);
    const h = hypot(B.x, B.z),
      r = B.length(),
      el = clamp(Math.atan2(B.y, h) + ob, 0.01, 1.3);
    B.multiplyScalar((cos(el) * r) / max(h, 0.01));
    B.y = sin(el) * r;
    A.copy(L).add(B);
  }
  A.y = max(A.y, 0.16);
  o.p.copy(A);
  o.l.copy(L);
  return key;
}
/* every change of view is one of two moves: a glide around the car, or a short dip of light when the camera goes through a wall */
let tr = null,
  lastKey = 'p0';
const dipC = { d: C(0x000000), l: new THREE.Color(2.4, 2.38, 2.35) };
function glide(k) {
  const f = tr.from,
    a0 = Math.atan2(f.p.x, f.p.z),
    a1 = Math.atan2(want.p.x, want.p.z);
  let d = ((((a1 - a0 + PI) % (2 * PI)) + 2 * PI) % (2 * PI)) - PI;
  const a = a0 + d * k,
    r0 = hypot(f.p.x, f.p.z),
    r1 = hypot(want.p.x, want.p.z),
    r = max(lerp(r0, r1, k), min(3.4, lerp(r0, r1, k) + sin(k * PI) * (2.2 + abs(d))));
  now.p.set(sin(a) * r, lerp(f.p.y, want.p.y, k) + sin(k * PI) * 0.12 * abs(d), cos(a) * r);
  now.l.lerpVectors(f.l, want.l, k);
  for (const q of ['f', 'sh', 'sy', 'ap', 'fz']) now[q] = lerp(f[q], want[q], k);
  now.inn = want.inn;
}
function camera(dt, t) {
  const key = aim(dt, t);
  if (key !== lastKey) {
    const big = (key[0] === 'p') !== (lastKey[0] === 'p'),
      sh = key[0] === 's' && lastKey[0] === 's';
    cpP(from, now);
    tr = {
      t: 0,
      T: big ? (state.on ? 3.6 : 3.4) : sh ? 0.55 : from.inn || want.inn ? 0.95 : 1.7,
      dip: sh || !!from.inn !== !!want.inn || (from.inn && want.inn && key !== lastKey),
      from,
      big,
      cut: false,
    };
    if (calm) tr.dip = true;
    lastKey = key;
  }
  let f = 0;
  if (tr) {
    tr.t += dt;
    const x = clamp(tr.t / tr.T);
    if (tr.dip) {
      const h = tr.big ? 0.42 : 0.5,
        w = tr.big ? 0.22 : 0.5;
      f = smooth(h - w, h - 0.02, x) * (1 - smooth(h + 0.02, h + w, x));
      if (x < h) cpP(now, tr.from);
      else {
        if (!tr.cut) {
          tr.cut = true;
          cutF = true;
        }
        cpP(now, want);
      }
    } else glide(x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    if (x >= 1) tr = null;
  } else cpP(now, want);
  {
    const s = state,
      w =
        s.mode === 'studio'
          ? 0
          : s.mode === 'out'
            ? 1 - smooth(0.66, 1, s.b)
            : s.mode === 'road'
              ? 1
              : smooth(0.12, 0.37, s.a);
    now.p.x = lerp(now.p.x, clamp(now.p.x, -7.7, innerWidth < innerHeight ? 4.1 : 5.9), w);
  }
  fin.u.f.value = f;
  fin.u.fc.value.copy(state.on || dim > 0.5 || (G.dm.value > 0.5 && G.wo.value < 0.4) ? dipC.d : dipC.l);
  const j = state.on && !calm ? smooth(8, 60, v) * 0.006 * (now.inn ? 0.35 : 1) : 0;
  cam.position.set(now.p.x + j * sin(t * 47), now.p.y + j * sin(t * 61), now.p.z);
  cam.lookAt(now.l);
  const W = innerWidth,
    Hh = innerHeight;
  cam.fov = W < Hh && now.inn ? now.f * 1.18 : now.f;
  cam.near = now.inn ? 0.03 : 0.08;
  cam.setViewOffset(W, Hh, -now.sh * W, now.sy * Hh, W, Hh);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  G.inn.value = now.inn > 0.5 ? 1 : 0;
  G.cP.value.copy(cam.position);
  motion.u.nf.value.set(cam.near, cam.far);
  motion.u.foc.value = now.fz;
  motion.u.ap.value = touch ? 0 : now.ap * 0.5 * (G.dm.value > 0.01 ? 0 : 1);
}
/* changing cars: the studio goes dark, the stone turns, and the next line of light opens from the centre */
const TC = [0.95, 1.25, 3.0];
let nameA = 1,
  intro = null;
const root = document.documentElement;
function endIntro() {
  intro = null;
  nameA = 1;
  root.classList.remove('intro');
  setTimeout(() => root.classList.remove('fresh'), 1600);
}
function openNow() {
  if (calm) {
    endIntro();
    return;
  }
  intro = { t: 0, fast: false };
  for (const k of ['pointerdown', 'keydown', 'wheel', 'touchstart'])
    addEventListener(
      k,
      () => {
        if (intro) intro.fast = true;
      },
      { once: true, passive: true },
    );
}
/* the opening: one line of light in the dark, then the studio, then the name. Any key, click or scroll hurries it along */
function opening(dt) {
  intro.t += dt * (intro.fast ? 4 : 1);
  const t = intro.t;
  if (t < 0.45) G.lsw.value = 0;
  swL = smooth(1.5, 2.9, t);
  swA = -0.85 * Math.pow(1 - clamp(t / 3.5), 3);
  nameA = smooth(2.5, 3.5, t);
  root.classList.toggle('intro', t < 2.8);
  if (t >= 3.6) endIntro();
}
function swap(dt) {
  swA = 0;
  swL = 1;
  if (intro) {
    opening(dt);
    return;
  }
  if (!sw) return;
  sw.t += dt;
  if (sw.t > TC[1] && !sw.cut) {
    if (!ready) sw.t = TC[1];
    else {
      sw.cut = true;
      put(sw.to);
    }
  }
  const t = sw.t;
  if (!calm && !want.inn)
    swA =
      t < TC[1]
        ? 0.75 * Math.pow(t / TC[1], 2)
        : -0.75 * Math.pow(1 - clamp((t - TC[1]) / (TC[2] - TC[1])), 3);
  swL = sw.cut ? smooth(1.55, 2.75, t) : 1 - smooth(0, TC[0], t);
  document.body.classList.toggle('swap', t < 1.75);
  if (t >= TC[2]) {
    const n = sw.next;
    sw = null;
    if (n != null && n !== kc) turn(n);
  }
}
function turn(k) {
  if (state.on || intro) return;
  if (sw) {
    sw.next = k;
    mark(k);
    return;
  }
  if (k === kc) {
    goTo('nord');
    return;
  }
  sw = { t: 0, to: k, cut: false };
  mark(k);
}
const mark = (k) => ['m0', 'm1'].forEach((id, i) => $(id).setAttribute('aria-pressed', i === k));
function home() {
  scrollTo({ top: 0, behavior: 'instant' });
  pos = 0;
  cfg = 0;
  doorT = null;
  orbA = orbB = oa = ob = 0;
}
function put(k) {
  home();
  dim = doorV = 0;
  lastKey = 'p0';
  kc = k;
  car.remove(K.root);
  K = cars[k];
  car.add(K.root);
  [IN, stops, cfgV, shots] = views[k];
  G.kY.value = k ? 0.8 : 1;
  beams.forEach((b) => {
    b.position.y = k ? 0.574 : 0.64;
  });
  pick = picks[k];
  apply();
  tint(9);
  G.lsw.value = 0;
  K.screen(G.T.value, v);
  drawName();
  words();
  tr = null;
  cutF = true;
}
/* studio to road goes through darkness; road to studio goes through white */
const TI = 3.8,
  TO = 3.3,
  shade = {};
function stage(dt) {
  const s = state;
  if (s.mode === 'in') {
    s.a = min(s.a + dt / TI, 1);
    if (s.a >= 1) s.mode = 'road';
  } else if (s.mode === 'back') {
    s.a -= (dt / TI) * 1.8;
    if (s.a <= 0) {
      s.a = 0;
      s.mode = 'studio';
    }
  } else if (s.mode === 'out') {
    s.b = min(s.b + dt / TO, 1);
    if (s.b >= 1) {
      s.b = 0;
      s.a = 0;
      s.mode = 'studio';
      if (s.next) {
        s.next = false;
        start();
      }
    }
  }
  const a = s.a,
    out = s.mode === 'out';
  swap(dt);
  G.rl.value = (out || s.mode === 'studio' ? 1 : 1 - smooth(0.02, 0.34, a)) * swL;
  G.dm.value = out || s.mode === 'road' || a > 0.37 ? 1 : 0;
  G.wl.value = out || s.mode === 'road' ? 1 : smooth(0.38, 0.95, a);
  G.wo.value = out ? s.b * s.b * (3 - 2 * s.b) : 0;
  G.snk.value = out ? 1 - smooth(0.3, 0.74, s.b) : 1;
}
function sim(dt) {
  dt = min(dt, 0.05);
  G.T.value += dt;
  const t = G.T.value;
  if (!state.on || state.a < 0.3) pos += (where() - pos) * (calm ? 1 : 1 - exp(-dt * 4));
  oa = damp(oa, orbA, 7, dt);
  ob = damp(ob, orbB, 7, dt);
  if (state.on) state.t += dt;
  stage(dt);
  if (state.on && cam2 === 0 && state.mode === 'road') {
    shotT += dt;
    if (shotT > 6.4) {
      shotT = 0;
      shot = (shot + 1) % shots.length;
      orbA = orbB = oa = ob = 0;
    }
  }
  const rolling = state.on && state.t > 1.25,
    target = rolling ? (gas ? 72 : 33) * (state.snow ? 0.86 : 1) : 0;
  v = state.on
    ? v + clamp(target - v, -9 * dt, (gas ? 15 : 8.5) * dt * (1.15 - v / 110))
    : v * exp(-dt * (state.mode === 'out' ? 1.15 : 3)) - min(v, dt * 1.2);
  v = max(v, 0);
  G.S.value += v * dt;
  G.spd.value = v;
  const dE = G.dm.value * (1 - G.wo.value);
  G.nt.value = damp(G.nt.value, state.night ? 1 : 0, 1.6, dt);
  const wSec = state.mode === 'studio' || state.mode === 'out' ? smooth(0.62, 0.05, abs(pos - 7)) : 0;
  G.ws.value = damp(G.ws.value, wSec, 2.4, dt);
  G.wi.value = damp(G.wi.value, state.snow ? 1 : 0, state.a < 0.37 ? 99 : 1.1, dt);
  G.fr.value = damp(
    G.fr.value,
    max(G.ws.value * 0.62, state.snow && state.on ? 0.55 * (1 - smooth(8, 40, v) * 0.75) : 0),
    0.9,
    dt,
  );
  flk.material.uniforms.k.value =
    max(G.ws.value * (1 - G.dm.value), G.wi.value * G.dm.value * (1 - G.wo.value * 0.8)) * 0.9;
  flk.visible = flk.material.uniforms.k.value > 0.01;
  pwd.material.uniforms.k.value = G.wi.value * dE * smooth(4, 22, v) * (1 - tunJ(G.S.value));
  pwd.visible = pwd.material.uniforms.k.value > 0.01 && !G.inn.value;
  const lw = state.on || lightT || !!sw;
  G.lon.value = damp(G.lon.value, lw ? 1 : 0, lw ? 7 : 5, dt);
  G.lsw.value = clamp(G.lsw.value + (lw ? dt * 0.8 : -dt * 2.2));
  G.HK.value =
    G.lon.value * smooth(0.75, 1, G.lsw.value) * lerp(0.3, lerp(0.75, 1.7, G.nt.value), G.dm.value);
  G.brk.value = damp(G.brk.value, (state.on && target < v - 1) || (!state.on && v > 0.5) ? 1 : 0, 9, dt);
  G.sw.value = calm ? 0.6 : 0.6 + 1.5 * sin(t * 0.32);
  const dw =
    state.on || state.mode !== 'studio'
      ? 0
      : (doorT ?? ((stops[clamp(Math.round(pos), 0, N0)].d || 0) && pos < 5.2 ? 1 : 0));
  doorG = dw;
  doorV = damp(doorV, dw, state.on ? 5 : 3.0, dt);
  K.doors.forEach((d) => (d.h.rotation.y = -d.sx * doorV * (kc ? 0.98 : d.k === 1 ? 1.1 : 1.02)));
  const ac = target - v > 1 ? 1 : target < v - 1 ? -1 : 0;
  state.p = damp(state.p, -ac * 0.012 * (v > 1 ? 1 : 0), 2.4, dt);
  const b = smooth(3, 30, v) * (calm ? 0 : 1);
  K.body.rotation.x = state.p + b * 0.0016 * sin(t * 7.3) + b * 0.001 * sin(t * 13.1);
  K.body.rotation.z = b * 0.0022 * sin(t * 3.1) + b * 0.0012 * sin(t * 8.7);
  K.body.position.y =
    b * (0.004 * sin(t * 8.1) + 0.003 * sin(t * 14.3)) +
    (state.on && state.t > 0.7 && v < 1 ? 0.0012 * sin(t * 62) * exp(-(state.t - 0.7) * 1.2) : 0);
  const st = sin(t * 0.31) * 0.02 * b;
  car.position.x = b * 0.25 * sin(t * 0.31);
  K.wheels.forEach((w) => {
    w.sp.rotation.x += (v / WR) * dt;
    w.st.rotation.y = w.f ? st : 0;
    w.bd.visible = v > 10;
  });
  K.swl.rotation.z = -st * 14;
  portals.forEach(([m, z]) => {
    let q = (((z - G.S.value) % 1100) + 1100) % 1100;
    if (q > 800) q -= 1100;
    m.position.z = q;
  });
  drv.visible = G.dm.value > 0.005;
  beams.forEach((b2) => {
    b2.visible = G.HK.value > 0.02 && G.dm.value > 0.5;
    b2.position.x = (b2.userData.x ??= b2.position.x) + car.position.x;
  });
  G.ph.value = damp(
    G.ph.value,
    state.mode === 'studio' && pos < 6.42 ? 1 : 0,
    state.mode === 'in' ? 4.2 : 2.4,
    dt,
  );
  if (state.mode !== 'studio' && state.a > 0.36) G.ph.value = 0;
  if (G.ph.value < 0.004) G.ph.value = 0;
  plinth.visible = G.ph.value > 0 && G.dm.value < 0.5;
  plinth.children[0].scale.y = max(G.ph.value, 0.001);
  plinth.children[1].position.y = -PH * G.ph.value - 0.002;
  camera(dt, t);
  dim = damp(
    dim,
    !state.on && state.mode === 'studio' && (tr && tr.dip && !tr.cut ? tr.from.inn : want.inn) ? 1 : 0,
    4.5,
    dt,
  );
  {
    const q = lerp(1, 0.004, dim),
      w = G.ws.value;
    G.bg.value.setRGB(q * lerp(1, 0.04, w), q * lerp(0.992, 0.062, w), q * lerp(0.98, 0.102, w));
  }
  bloom.threshold = lerp(4.2, 1.25, dE);
  bloom.strength = lerp(0.1, 0.24, dE);
  fin.u.vg.value = lerp(0.1, 0.55, dE);
  nameM.uniforms.k.value =
    (1 - smooth(0.15, 0.85, pos)) *
    (state.mode === 'studio'
      ? 1
      : state.mode === 'out'
        ? smooth(0.86, 1, state.b)
        : 1 - smooth(0, 0.1, state.a)) *
    (innerWidth > 820 ? 1 : 0) *
    swL *
    swL *
    nameA;
  nameP.visible = nameM.uniforms.k.value > 0.01;
  tx.forEach((d, i) => {
    const o =
      (i ? 1 - smooth(0.28, 0.55, abs(pos - i)) : 1 - smooth(0.15, 0.5, pos)) *
      (i === 5 ? smooth(0.35, 0.85, dim) : 1);
    if (d.o !== o) {
      d.o = o;
      d.style.opacity = o;
      d.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    }
  });
  {
    const nr = innerWidth <= 820,
      o = (i) => tx[i]?.o ?? 0,
      k = max(dim, nr ? smooth(0.25, 0.7, G.ws.value) : 0),
      w = nr ? tx.reduce((m, d, i) => (i ? max(m, d.o ?? 0) : m), 0) : max(o(5), o(6)),
      a = (w * k).toFixed(3),
      b = (nr ? w * (1 - k) : 0).toFixed(3);
    if (shade.a !== a) $('sd').style.opacity = shade.a = a;
    if (shade.b !== b) $('sl').style.opacity = shade.b = b;
  }
  if (G.inn.value || state.on || pos > 3.5) {
    sim.n = (sim.n || 0) + 1;
    if (sim.n % (G.inn.value ? 5 : 24) === 0) K.screen(t, v);
  }
  const ex = G.inn.value
    ? lerp(2.2, lerp(1.5, 2.4, G.nt.value) * lerp(1, 0.82, G.wi.value), dE)
    : lerp(lerp(1, 1.12, G.ws.value), lerp(1, 1.75, G.nt.value) * lerp(1, 0.86, G.wi.value), dE);
  fin.u.ex.value = cutF ? ex : damp(fin.u.ex.value, ex, 5, dt);
  nVP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  iVP.copy(nVP).invert();
  if (first || cutF) {
    pVP.copy(nVP);
    first = cutF = false;
  }
  TR.makeTranslation(0, 0, v * dt);
  motion.u.M.value.multiplyMatrices(pVP, TR).multiply(iVP);
  pVP.copy(nVP);
  motion.u.k.value = calm ? 0 : dE * 0.6 * clamp(1 / 60 / dt, 0.4, 1.6);
  sfx && sfx.tick();
}
const tunJ = (z) => {
  const m = z % 1100;
  return smooth(236, 242, m) * (1 - smooth(638, 644, m));
};

/* =============== controls =============== */
const paints = [
    ['Obsidian', 0x0c0f15],
    ['Claret', 0x6a0716],
    ['Atlantic', 0x0b2a66],
    ['Satin Stone', 0x74767a, 1],
  ],
  ambs = [
    ['Amber', 0xff7a32],
    ['Glacier', 0x3fc4ff],
    ['Violet', 0x9a4dff],
  ],
  leas = [
    ['Saddle', 0xaa6e52],
    ['Slate', 0x4d5661],
    ['Chalk', 0xe9e5dd],
  ],
  rims = ['Blade', 'Star', 'Aero'],
  trims = ['Walnut', 'Ash', 'Aluminium'];
const goal = { p: C(paints[3][1]), a: C(ambs[2][1]), l: C(leas[2][1]) },
  picks = [
    { p: 3, w: 0, l: 2, t: 1 },
    { p: 1, w: 1, l: 2, t: 2 },
  ];
/* choices saved from the longer palette move to their nearest neighbour */ try {
  const n = localStorage.getItem('orvane3'),
    o = JSON.parse(n || localStorage.getItem('orvane2') || '[]');
  o.forEach((q, i) =>
    Object.assign(picks[i], n ? q : { ...q, p: [0, 1, 2, 3, 3, 3][q.p] ?? 3, l: [0, 2, 0, 1, 2][q.l] ?? 2 }),
  );
} catch (e) {}
let pick = picks[0];
const groups = [];
function group(id, list, k, f) {
  const el = $(id),
    dot = Array.isArray(list[0]);
  list.forEach((o, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.id = id + i;
    if (dot) {
      b.style.setProperty('--c', '#' + o[1].toString(16).padStart(6, '0'));
      b.setAttribute('aria-label', o[0]);
      b.title = o[0];
    } else b.textContent = o;
    b.onclick = () => f(i, true);
    el.append(b);
  });
  groups.push([el, k]);
}
let amb = 2;
function apply() {
  pick.p = clamp(pick.p | 0, 0, 3);
  pick.w = clamp(pick.w | 0, 0, 2);
  pick.l = clamp(pick.l | 0, 0, 2);
  pick.t = clamp(pick.t | 0, 0, 2);
  goal.p.set(paints[pick.p][1]);
  goal.l.set(leas[pick.l][1]);
  G.trim.value = pick.t;
  K.wheels.forEach((w) => w.alt.forEach((m, i) => (m.visible = i === pick.w)));
  groups.forEach(([el, k]) =>
    [...el.children].forEach((b, i) => b.setAttribute('aria-pressed', i === (k === 'a' ? amb : pick[k]))),
  );
  $('sum').textContent =
    `${paints[pick.p][0]} paint, ${rims[pick.w]} wheels, ${leas[pick.l][0].toLowerCase()} leather and ${trims[pick.t].toLowerCase()} trim.`;
}
const choose = (k, view) => (i) => {
  pick[k] = i;
  if (view != null) {
    cfg = view;
    orbA = orbB = 0;
  }
  apply();
  try {
    localStorage.setItem('orvane3', JSON.stringify(picks));
  } catch (e) {}
};
group('pt', paints, 'p', choose('p'));
group('cp', paints, 'p', choose('p', 0));
group('cw', rims, 'w', choose('w', 1));
group('cl', leas, 'l', choose('l', 2));
group('ct', trims, 't', choose('t', 3));
group('am', ambs, 'a', (i) => {
  amb = i;
  goal.a.set(ambs[i][1]);
  apply();
});
$('m0').onclick = () => turn(0);
$('m1').onclick = () => turn(1);
/* words for each car; the Nord's are the ones already on the page */
const W2 = {
    '#nord h1': 'Coup\u00e9',
    '#nord p': 'The second Orvane. Lower and wider, with only two doors and a longer way home.',
    '#exterior h2': 'One breath, nose to tail',
    '#exterior p': 'The roof leaves the windscreen and takes its time coming down. Nothing interrupts it.',
    '#light h2': 'First, a line',
    '#light p':
      'One thread of light opens from the centre. Then two slim lamps on each side wake beneath it to find the road.',
    '#wheels h2': 'Twenty\u2011two inches, five twin spokes',
    '#wheels p': 'Open enough to show the brakes, because in this one you will use them.',
    '#doors h2': 'Two long doors',
    '#doors p': 'Each one opens well past your shoulder. You sit low, legs forward, with the road close by.',
    '#interior h2': 'Drawn in closer',
    '#interior p':
      'Carbon over the dials, a guarded start button, and everything within reach of one hand. Drag to look around.',
    '#winter h2': 'Low, and still sure-footed',
    '#winter p':
      'Power reaches all four wheels, and the snow hardly notices. Take it out while it is still falling.',
  },
  FG = ['3.4 s', '640 hp', '620 km', '380 l'],
  W1 = {},
  F1 = [...document.querySelectorAll('dd')].map((d) => d.textContent);
for (const q in W2) W1[q] = document.querySelector(q).textContent;
function words() {
  const w = kc ? W2 : W1;
  for (const q in w) document.querySelector(q).textContent = w[q];
  document.querySelectorAll('dd').forEach((d, i) => (d.textContent = (kc ? FG : F1)[i]));
  $('c').setAttribute('aria-label', '3D model of the Orvane ' + NM[kc]);
}
const setD = (o) => {
    doorT = o;
  },
  isOpen = () => doorG > 0.5;
let doorL = null;
function doorLabel() {
  const o = isOpen();
  if (o === doorL) return;
  doorL = o;
  for (const i of ['ds', 'dd']) $(i).setAttribute('aria-pressed', o);
  $('ds').textContent = o ? 'Close the doors' : 'Open the doors';
}
$('ds').onclick = $('dd').onclick = () => setD(isOpen() ? 0 : 1);
const setL = (o) => {
  lightT = o;
  $('lt').textContent = o ? 'Lights off' : 'Lights on';
  for (const i of ['lt', 'dl']) $(i).setAttribute('aria-pressed', o);
};
$('lt').onclick = $('dl').onclick = () => setL(!lightT);
const goTo = (id) => {
  doorT = null;
  orbA = orbB = 0;
  cfg = 0;
  $(id).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
};
$('dx').onclick = () => goTo('exterior');
$('di').onclick = () => goTo('interior');
$('dc').onclick = () => goTo('configure');
const setS = (o) => {
  state.snow = o;
  $('sn').setAttribute('aria-pressed', o);
};
$('sn').onclick = () => setS(!state.snow);
function start() {
  if (state.on) return;
  if (intro) endIntro();
  if (state.mode === 'out') {
    state.next = true;
    return;
  }
  Object.assign(state, { on: true, t: 0, mode: 'in', a: state.mode === 'back' ? state.a : 0 });
  if (!lightT) setL(true);
  G.lsw.value = 0;
  shot = 0;
  shotT = 0;
  orbA = orbB = 0;
  cam2 = 0;
  press(0);
  document.body.classList.add('drive');
  sound(true);
  $('stop').focus({ preventScroll: true });
}
function halt() {
  if (!state.on) return;
  state.on = false;
  gas = false;
  state.mode = state.mode === 'in' && state.a < 0.36 ? 'back' : 'out';
  state.b = 0;
  document.body.classList.remove('drive');
  home();
  $('play').focus({ preventScroll: true });
}
$('play').onclick = $('dplay').onclick = () => {
  setS(pos > 6.6 && pos < 7.4);
  start();
};
$('wd').onclick = () => {
  setS(true);
  start();
};
$('stop').onclick = halt;
const cb = [...$('cams').children],
  press = (i) => cb.forEach((b, j) => b.setAttribute('aria-pressed', i === j));
cb.forEach(
  (b, i) =>
    (b.onclick = () => {
      cam2 = i;
      press(i);
      orbA = orbB = 0;
      shotT = 0;
    }),
);
$('nt').onclick = () => {
  state.night = !state.night;
  $('nt').setAttribute('aria-pressed', state.night);
};
const go = $('go');
go.onpointerdown = (e) => {
  go.setPointerCapture(e.pointerId);
  gas = true;
};
go.onpointerup = go.onpointercancel = () => (gas = false);
addEventListener('keydown', (e) => {
  if (!state.on) return;
  if (e.code === 'Escape') halt();
  else if (
    e.code === 'ShiftLeft' ||
    e.code === 'ShiftRight' ||
    e.code === 'KeyW' ||
    e.code === 'ArrowUp' ||
    (e.code === 'Space' && e.target.tagName !== 'BUTTON') ||
    (e.code === 'Space' && e.target === go)
  ) {
    gas = true;
    e.preventDefault();
  }
});
addEventListener('keyup', (e) => {
  if (['ShiftLeft', 'ShiftRight', 'KeyW', 'ArrowUp', 'Space'].includes(e.code)) gas = false;
});
addEventListener('blur', () => (gas = false));
/* drag anywhere that isn't a control to look around */
addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,a')) return;
  if (e.pointerType === 'touch' && !state.on && !inside(pos)) return;
  drag = [e.clientX, e.clientY];
});
addEventListener('pointermove', (e) => {
  if (!drag) return;
  const inn = G.inn.value;
  orbA -= (e.clientX - drag[0]) * (inn ? -0.0035 : 0.006) * (inn ? 1 : 1);
  orbB = clamp(orbB + (e.clientY - drag[1]) * (inn ? 0.003 : 0.004), inn ? -0.7 : -0.3, inn ? 0.6 : 1.1);
  drag = [e.clientX, e.clientY];
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => (drag = null));
addEventListener(
  'scroll',
  () => {
    if (!drag) {
      orbA *= 0.9;
      orbB *= 0.9;
    }
  },
  { passive: true },
);

/* =============== sound =============== */
let sfx = null;
async function sound(on) {
  try {
    if (!sfx) sfx = audio();
    await sfx.ac.resume();
    sfx.on = on;
    if (on && state.on && state.t < 1) sfx.crank();
    for (const i of ['snd', 'sn2']) $(i).setAttribute('aria-pressed', on);
  } catch (e) {}
}
$('snd').onclick = $('sn2').onclick = () => sound(!(sfx && sfx.on));
function audio() {
  const ac = new AudioContext(),
    out = ac.createGain(),
    cp = ac.createDynamicsCompressor(),
    N = ac.sampleRate * 3,
    buf = ac.createBuffer(1, N, ac.sampleRate),
    d = buf.getChannelData(0);
  let q = 0;
  for (let i = 0; i < N; i++) {
    q = q * 0.9 + (random() * 2 - 1) * 0.1;
    d[i] = q * 3;
  }
  out.gain.value = 0;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 16000;
  out.connect(lp).connect(cp).connect(ac.destination);
  const ns = (t, f, Q) => {
      const s = ac.createBufferSource(),
        b = ac.createBiquadFilter(),
        g = ac.createGain();
      s.buffer = buf;
      s.loop = true;
      b.type = t;
      b.frequency.value = f;
      b.Q.value = Q;
      g.gain.value = 0;
      s.connect(b).connect(g).connect(out);
      s.start(0, random() * 2);
      return { b, g };
    },
    wind = ns('bandpass', 600, 0.5),
    road = ns('lowpass', 200, 0.4),
    ef = ac.createBiquadFilter(),
    eg = ac.createGain();
  ef.type = 'lowpass';
  eg.gain.value = 0;
  ef.connect(eg).connect(out);
  const os = [
    [1, 'sawtooth', 0.34],
    [1.5, 'triangle', 0.34],
    [2, 'sine', 0.3],
    [0.5, 'sine', 0.5],
    [3.01, 'sine', 0.1],
  ].map(([m, t, g]) => {
    const o = ac.createOscillator(),
      v = ac.createGain();
    o.type = t;
    v.gain.value = g;
    o.connect(v).connect(ef);
    o.start();
    return [o, m];
  });
  const S = (p, x, k = 0.09) => p.setTargetAtTime(x, ac.currentTime, k);
  return {
    ac,
    on: true,
    tick() {
      const r = ((v % 15) / 15) * 0.55 + min(v / 70, 1) * 0.45,
        run = state.on && state.t > 0.9 ? 1 : 0;
      S(out.gain, this.on ? 0.6 : 0);
      const f = 46 + r * 92 + (gas ? 10 : 0);
      os.forEach(([o, m]) => S(o.frequency, f * m));
      S(ef.frequency, 240 + r * 900 + (gas ? 700 : 0));
      S(eg.gain, run * (0.13 + 0.1 * r + (gas ? 0.08 : 0)), state.on ? 0.09 : 0.7);
      S(wind.g.gain, v * v * 0.00022);
      S(wind.b.frequency, 420 + v * 10);
      S(road.g.gain, min(v * 0.014, 0.6));
      S(lp.frequency, G.inn.value ? 1500 : 16000);
    },
    crank() {
      const t = ac.currentTime;
      [
        [440, 0],
        [660, 0.12],
        [880, 0.24],
      ].forEach(([f, k]) => {
        const o = ac.createOscillator(),
          g = ac.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + k);
        g.gain.linearRampToValueAtTime(0.12, t + k + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + k + 0.9);
        o.connect(g).connect(out);
        o.start(t + k);
        o.stop(t + k + 1);
      });
      const o = ac.createOscillator(),
        g = ac.createGain(),
        b = ac.createBiquadFilter();
      o.type = 'sawtooth';
      b.type = 'lowpass';
      b.frequency.value = 500;
      o.frequency.setValueAtTime(28, t + 0.7);
      o.frequency.exponentialRampToValueAtTime(150, t + 1.15);
      o.frequency.exponentialRampToValueAtTime(48, t + 1.9);
      g.gain.setValueAtTime(0.0001, t + 0.7);
      g.gain.linearRampToValueAtTime(0.5, t + 1.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      o.connect(b).connect(g).connect(out);
      o.start(t + 0.7);
      o.stop(t + 2.3);
    },
  };
}

/* =============== start and loop =============== */
/* always open on the first screen, not where the last visit ended */
{
  try {
    history.scrollRestoration = 'manual';
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {}
  let own = false;
  for (const k of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
    addEventListener(k, () => (own = true), { once: true, passive: true });
  const top = () => {
    if (!own) scrollTo({ top: 0, behavior: 'instant' });
  };
  top();
  addEventListener('load', () => {
    top();
    requestAnimationFrame(top);
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) {
      own = false;
      if (state.on) halt();
      top();
    }
  });
  document.querySelectorAll('header a[href^="#"]').forEach(
    (a) =>
      (a.onclick = (e) => {
        e.preventDefault();
        goTo(a.getAttribute('href').slice(1));
      }),
  );
}
size();
addEventListener('resize', size);
let stopL = false,
  sdt = 1 / 60,
  pn = 0;
cars.forEach((q) => q.screen(0, 0));
document.fonts
  ?.load('400 100px "Bodoni Moda"')
  .then(() => {
    drawName();
    size();
  })
  .catch(() => {});
document.fonts?.ready.then(size);
async function warm() {
  apply();
  tint(9);
  sim(1 / 60);
  G.dm.value = 0.5;
  const hid = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hid.push(o);
      o.visible = true;
    }
  });
  gl.setRenderTarget(sRT);
  try {
    await gl.compileAsync(scene, cam);
  } catch (e) {}
  gl.setRenderTarget(null);
  comp.render();
  hid.forEach((o) => (o.visible = false));
  apply();
  G.dm.value = 0;
  $('load').remove();
  window.orvaneReady = true;
  /* the second car is prepared while you look at the first */ const o = cars[1].root;
  setTimeout(async () => {
    gl.setRenderTarget(sRT);
    try {
      const p = gl.compileAsync(o, cam, scene);
      gl.setRenderTarget(null);
      await p;
    } catch (e) {}
    ready = true;
  }, 400);
}
function tint(dt) {
  G.paint.value.lerp(goal.p, 1 - exp(-dt * 5));
  G.ac.value.lerp(goal.a, 1 - exp(-dt * 5));
  G.lea.value.lerp(goal.l, 1 - exp(-dt * 5));
  G.sat.value = damp(G.sat.value, paints[pick.p][2] || 0, 5, dt);
}
function hud() {
  doorLabel();
  const k = String(Math.round(v * 3.6)),
    b = $('spd').firstElementChild;
  if (b.textContent !== k) b.textContent = k;
  document.body.classList.toggle(
    'look',
    dim > 0.5 ||
      swL < 0.45 ||
      (G.ws.value > 0.45 && !state.on) ||
      (state.on && state.a > 0.16) ||
      (state.mode === 'out' && state.b < 0.45),
  );
}
function loop(ms) {
  if (stopL) return;
  requestAnimationFrame(loop);
  const r = (ms - last) / 1000;
  last = ms;
  sdt += (clamp(r, 0.004, 0.05) - sdt) * 0.2;
  if (r < 0.25) tune(r);
  tint(sdt);
  sim(sdt);
  comp.render();
  const cv = $('c');
  if (!cv.classList.contains('on')) cv.classList.add('on');
  if (++pn % 3 === 0) hud();
}
warm().then(() => {
  openNow();
  requestAnimationFrame((t) => {
    last = t;
    loop(t);
  });
});
