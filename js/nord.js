/* The Nord: a long, low SUV drawn as one lofted surface, with its cabin and wheels. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  $,
  abs,
  clamp,
  cos,
  curve,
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
  sin,
  smooth,
  sqrt,
  u,
  V2,
  V3,
} from './light.js';

export function nordCar() {
  const car = new THREE.Group(),
    body = new THREE.Group();
  car.add(body);
  const add = (g, m, p = body, x = 0, y = 0, z = 0) => {
    const q = new THREE.Mesh(g, m);
    q.position.set(x, y, z);
    p.add(q);
    return q;
  };
  const HW = curve([
      [-2.3, 0.905],
      [-1.9, 0.965],
      [-1.3, 0.995],
      [0, 0.97],
      [1.2, 0.985],
      [1.8, 0.96],
      [2.3, 0.87],
    ]),
    YB = curve([
      [-2.3, 0.4],
      [-1.9, 0.29],
      [-1.2, 0.23],
      [1.2, 0.23],
      [1.9, 0.25],
      [2.3, 0.3],
    ]),
    YS = curve([
      [-2.3, 1.08],
      [-1.5, 1.105],
      [-0.5, 1.065],
      [0.6, 1.045],
      [1.2, 1.035],
      [1.8, 0.985],
      [2.3, 0.875],
    ]),
    YT = curve([
      [-2.3, 1.15],
      [-2.2, 1.28],
      [-2.05, 1.44],
      [-1.8, 1.56],
      [-1.35, 1.63],
      [-0.8, 1.66],
      [-0.2, 1.66],
      [0.14, 1.625],
      [0.5, 1.465],
      [0.85, 1.26],
      [1.1, 1.125],
      [1.3, 1.095],
      [1.7, 1.06],
      [2.1, 0.98],
      [2.3, 0.9],
    ]),
    WT = curve([
      [-2.3, 0.72],
      [-2, 0.665],
      [-1.4, 0.63],
      [-0.4, 0.64],
      [0.14, 0.645],
      [0.6, 0.71],
      [1.1, 0.8],
      [1.3, 0.79],
      [2.3, 0.66],
    ]),
    DE = curve([
      [-2.3, 0.05],
      [-1.6, 0.075],
      [0, 0.07],
      [0.6, 0.06],
      [1.08, 0.034],
      [2.3, 0.04],
    ]);
  function section(z) {
    const w = HW(z),
      b = YB(z),
      s = YS(z),
      t = YT(z),
      q = WT(z),
      d = DE(z),
      h = s - b,
      x8 = w * 0.915,
      y8 = min(s + 0.035, lerp(s, t - d, 0.6));
    return [
      [0, b],
      [w * 0.72, b],
      [w * 0.905, b + 0.014],
      [w * 0.962, b + 0.1],
      [w * 0.952, b + 0.38 * h],
      [w * 0.982, b + 0.7 * h],
      [w, s - 0.082],
      [w * 0.962, s - 0.004],
      [x8, y8],
      [lerp(x8, q, 0.47) + 0.022 * smooth(1.1, 0.6, z) * smooth(-2.3, -1.9, z), lerp(y8, t - d, 0.5)],
      [q, t - d],
      [q * 0.86, t - d * 0.4],
      [q * 0.5, t - d * 0.07],
      [0, t],
    ];
  }
  const SEG = [3, 3, 3, 8, 12, 11, 6, 6, 8, 8, 6, 6, 6],
    NH = SEG.reduce((a, b) => a + b);
  function ringPts(z) {
    const P = section(z),
      E0 = [-P[1][0], P[1][1]],
      E1 = [-P[12][0], P[12][1]],
      q = (i) => (i < 0 ? E0 : i > 13 ? E1 : P[i]),
      o = [];
    const kn = (a, b) => max(sqrt(hypot(a[0] - b[0], a[1] - b[1])), 1e-4);
    for (let i = 0; i < 13; i++) {
      const a = q(i - 1),
        b = q(i),
        c = q(i + 1),
        d = q(i + 2),
        t1 = kn(a, b),
        t2 = t1 + kn(b, c),
        t3 = t2 + kn(c, d);
      for (let k = 0; k < SEG[i]; k++) {
        const f = k / SEG[i],
          t = lerp(t1, t2, f),
          r = [0, 1].map((j) => {
            const A1 = lerp(a[j], b[j], t / t1),
              A2 = lerp(b[j], c[j], (t - t1) / (t2 - t1)),
              A3 = lerp(c[j], d[j], (t - t2) / (t3 - t2)),
              B1 = lerp(A1, A2, t / t2),
              B2 = lerp(A2, A3, (t - t1) / (t3 - t1));
            return lerp(B1, B2, (t - t1) / (t2 - t1));
          });
        o.push([r[0], r[1], i + f]);
      }
    }
    o.push([0, P[13][1], 13]);
    return o;
  }
  const WZ = 1.5,
    WR = 0.405,
    AR = 0.462;
  const shell = (() => {
    const st = [];
    const NZ = 250,
      NC = 22;
    for (let i = NC; i > 0; i--) {
      const a = ((i / NC) * PI) / 2;
      st.push([-2.3, Math.pow(max(cos(a), 0), 0.36), -0.165 * Math.pow(sin(a), 0.95)]);
    }
    for (let i = 0; i <= NZ; i++) st.push([-2.3 + (4.6 * i) / NZ, 1, 0]);
    for (let i = 1; i <= NC; i++) {
      const a = ((i / NC) * PI) / 2;
      st.push([2.3, Math.pow(max(cos(a), 0), 0.36), 0.17 * Math.pow(sin(a), 0.95)]);
    }
    const pos = [],
      sz = [],
      W = NH * 2 + 1;
    st.forEach(([z0, k, dz]) => {
      const h = ringPts(z0),
        full = [
          ...h,
          ...h
            .slice(0, -1)
            .reverse()
            .map((p) => [-p[0], p[1], p[2]]),
        ];
      const cy = z0 > 0 ? 0.6 : 0.74;
      full.forEach((p) => {
        let x = p[0] * k,
          y = cy + (p[1] - cy) * k,
          z = z0 + dz;
        const ax = abs(x) / 0.97;
        if (k === 1) {
          for (const w of [WZ, -WZ]) {
            const d = hypot(z - w, (y - WR) * 1.0);
            if (abs(x) > 0.6)
              x += Math.sign(x) * 0.03 * exp(-(((d - 0.53) / 0.1) ** 2)) * smooth(0.15, 0.35, y);
          }
        }
        if (z0 > 0) {
          const f = smooth(1.45, 2.42, z);
          z -= 0.24 * f * Math.pow(ax, 2.6);
          z -= 0.2 * (y - 0.55) * smooth(1.9, 2.4, z0 + dz) * (y > 0.55 ? 1 : -0.25);
        } else {
          const f = smooth(-1.5, -2.42, z);
          z += 0.13 * f * Math.pow(ax, 2.8);
          z += 0.1 * max(y - 0.8, 0) * smooth(-2.1, -2.4, z0 + dz);
        }
        pos.push(x, y, z);
        sz.push(p[2], z0 + dz, k);
      });
    });
    const n = st.length,
      nr = new Float32Array(pos.length),
      P = (i, j) => {
        const k = (i * W + j) * 3;
        return [pos[k], pos[k + 1], pos[k + 2]];
      };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < W; j++) {
        const a = P(max(i - 1, 0), j),
          b = P(min(i + 1, n - 1), j),
          c = P(i, j === 0 ? W - 2 : j - 1),
          d = P(i, j === W - 1 ? 1 : j + 1);
        let ux = b[0] - a[0],
          uy = b[1] - a[1],
          uz = b[2] - a[2],
          vx = d[0] - c[0],
          vy = d[1] - c[1],
          vz = d[2] - c[2];
        let x = vy * uz - vz * uy,
          y = vz * ux - vx * uz,
          z = vx * uy - vy * ux,
          l = hypot(x, y, z);
        if (l < 1e-7) {
          x = 0;
          y = 0;
          z = i < n / 2 ? -1 : 1;
          l = 1;
        }
        const k = (i * W + j) * 3;
        nr[k] = x / l;
        nr[k + 1] = y / l;
        nr[k + 2] = z / l;
      }
    return { pos, sz, nr, n, W };
  })();
  /* which door a point belongs to; the same rule is written once for the CPU and once for the GPU */
  const doorOf = (x, y, z, s) => {
    if (s < 2.6 || s > 10.2) return 0;
    const f = 0.93 - max(y - 1.06, 0) * 1.55,
      b = -0.12,
      r = -1.16 + 0.0 * y;
    if (y < 0.345) return 0;
    if (z < f + 0.02 && z > b) return 1;
    const ar = hypot(z + WZ, y - WR);
    if (z <= b && z > r + max(y - 1.06, 0) * 0.0 && ar > 0.545) return 2;
    return 0;
  };
  const DOORG = `float rbx(vec2 p,vec2 c,vec2 b,float r){p=abs(p-c)-b+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
/* how far the tail stands out, point by point: a ledge under the glass, a pocket for the plate, a bumper */
float rH(vec2 p){p.x=abs(p.x);return .034*smoothstep(1.055-.045,1.055+.004,p.y)-.030*smoothstep(.013,-.013,rbx(p,vec2(0.,.705),vec2(.335,.082),.030))+.036*smoothstep(.600,.560,p.y)+0.;}
float dF(vec3 o){return .93-max(o.y-1.06,0.)*1.55;}
int door(vec3 o,float s){if(s<2.6||s>9.93||o.y<.345)return 0;if(o.z<dF(o)&&o.z>-.12)return 1;if(o.z<=-.12&&o.z>-1.16&&length(o.zy-vec2(-1.5,.405))>.545)return 2;return 0;}
/* signed distances to the glass areas: negative is glass */
float gSide(vec3 o,float s){float a=max(8.20-s,s-9.80)*.075,f=o.z-(.80-(o.y-1.09)*1.62),r=(-2.0+(o.y-1.15)*.75)-o.z;f*=.53;r*=.92;vec2 d=vec2(max(f,r),a)+.035;return length(max(d,0.))+min(max(d.x,d.y),0.)-.035;}
float gTop(float s,float z,float z0,float z1,float s0){vec2 d=vec2(max(z0-z,z-z1),(s0-s)*.09)+.05;return length(max(d,0.))+min(max(d.x,d.y),0.)-.05;}
float glassD(vec3 o,vec3 q){return min(gSide(o,q.x),min(gTop(q.x,q.y,0.155,1.06,10.28),min(gTop(q.x,q.y,-2.225,-1.82,10.34),gTop(q.x,q.y,-1.42,0.04,10.62))));}
float ln(float d,float w){float a=min(fwidth(d),.05)*.8+.0004;return clamp((w+a-abs(d))/(2.*a),0.,1.)*min(1.,.35+w/a);}`;
  function shellGeo(sel, off = 0) {
    const { pos, sz, nr, n, W } = shell,
      id = [],
      keep = [];
    for (let i = 0; i < n - 1; i++)
      for (let j = 0; j < W - 1; j++) {
        const q = [i * W + j, i * W + j + 1, (i + 1) * W + j, (i + 1) * W + j + 1];
        if (q.some((k) => sel(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], sz[k * 3], sz[k * 3 + 1])))
          id.push(q[0], q[1], q[2], q[1], q[3], q[2]);
      }
    const p = new Float32Array(pos);
    if (off) for (let k = 0; k < p.length; k++) p[k] -= nr[k] * off;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nr, 3));
    g.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 3));
    g.setIndex(id);
    /* drop unused vertices so each door is a small mesh */
    const map = new Map(),
      np = [],
      nn = [],
      ns2 = [],
      ni = id.map((k) => {
        if (!map.has(k)) {
          map.set(k, np.length / 3);
          np.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]);
          nn.push(nr[k * 3], nr[k * 3 + 1], nr[k * 3 + 2]);
          ns2.push(sz[k * 3], sz[k * 3 + 1], sz[k * 3 + 2]);
        }
        return map.get(k);
      });
    const h = new THREE.BufferGeometry();
    h.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
    h.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    h.setAttribute('sz', new THREE.Float32BufferAttribute(ns2, 3));
    h.setIndex(ni);
    return h;
  }

  /* ---- outside skin ---- */
  const PART = (k) => (k === 0 ? 'if(door(o,vS.x)!=0)discard;' : `if(door(o,vS.x)!=${k})discard;`);
  const PAINT = (k) => `vec3 o=vO;float s=vS.x,zc=vS.y;${PART(k)}bool sd=abs(o.x)>.60;float ax=abs(o.x);
 for(int i=0;i<2;i++){float d=length(o.zy-vec2(i==0?1.5:-1.5,.405));if(sd&&d<${AR})discard;}
 float g=glassD(o,vS);if(g<0.)discard;vec3 b=paint;float mk=0.,gls=0.;/* mk: black trim, gls: gloss black */
 float wd=min(length(o.zy-vec2(1.5,.405)),length(o.zy-vec2(-1.5,.405)));
 gls=max(gls,smoothstep(.016,.014,g));gls=max(gls,sd?smoothstep(.498,.495,wd):0.);
 float low=.345+.055*smoothstep(1.9,2.3,abs(o.z));mk=smoothstep(low+.002,low-.002,o.y)*step(s,6.);
 /* roof panel around the glass and pillars in black */
 gls=max(gls,step(10.02,s)*step(zc,.20)*step(-1.55,zc));
 /* front face */
 if(o.z>1.55){float y=o.y-(.715-.02*ax*ax),e=smoothstep(.46,.60,ax);float bar=ln(y,mix(.0065,.0125,e))*step(ax,.90);gls=max(gls,smoothstep(.002,-.002,abs(y)-mix(.017,.027,e))*step(ax,.915)*step(1.75,o.z));em+=vec3(1.,.97,.93)*bar*step(ax,lsw*.95)*lon*mix(4.6,9.,e*smoothstep(.75,1.,lsw));
   {vec2 h=vec2(ax,o.y-(-.028)*(ax-.690));float hs=rbx(h,vec2(.690,.651),vec2(.155,.035),.035*.62);if(o.z>1.70){gls=max(gls,smoothstep(.002,-.002,hs));if(hs<-.002)for(int i=0;i<3;i++){float lx=i==0?.588:i==1?.682:.776;vec2 q=h-vec2(lx,.651);float d=length(q)/.0265,wake=smoothstep(.74+.08*float(i),.86+.07*float(i),lsw)*lon;
    float ring=smoothstep(.10,.03,abs(d-.90)),bowl=smoothstep(.84,.80,d);em+=vec3(1.,.98,.95)*(ring*(.10*rl+.9*wake)+bowl*((.020+.10*smoothstep(-.7,.8,q.y/.0265))*rl*(1.-wake)*(.55+.45*smoothstep(.55,.15,d))+wake*(1.1+10.*smoothstep(.62,.10,d))));}}} float in1=max(ax-.62-.10*(o.y-.40),abs(o.y-.375)-.040);if(o.z>1.95&&in1<.012){gls=1.;if(in1<0.){gls=0.;mk=1.;ao*=.35+.65*step(.5,fract(o.y*46.));}}}
 /* rear face */
 if(o.z<-1.70){float y=o.y,fz=1.-smoothstep(-2.24,-1.98,o.z);vec2 p=vec2(o.x,y),e=vec2(.004,0.),pa=vec2(ax,y);vec2 gr=vec2(rH(p+e.xy)-rH(p-e.xy),rH(p+e.yx)-rH(p-e.yx))/.008;n=normalize(n-vec3(gr,0.)*fz*.8);
   float pk=rbx(pa,vec2(0.,.705),vec2(.335,.082),.030);ao*=1.-fz*(.55*smoothstep(.012,-.012,pk)*smoothstep(.60,.80,y)+.30*smoothstep(1.055-.12,1.055-.02,y)*smoothstep(1.055+.01,1.055-.02,y));
   float yb=.960-.02*ax*ax;float pn=abs(y-yb)-.058+.030*smoothstep(.50,.93,ax);gls=max(gls,smoothstep(.002,-.002,pn)*step(o.z,-1.98)*step(ax,.935));float yl=yb+.040-.030*smoothstep(.50,.93,ax),w=mix(.0065,.0125,smoothstep(.44,.62,ax));
   em+=vec3(1.,.03,.018)*step(o.z,-1.98)*ln(y-yl,w)*step(ax,.925)*(1.7*lon*step(ax,lsw)+3.4*brk);
   /* bumper runs right round to the wheel arch, with fins in the middle and a slim reflector each side */
   mk=max(mk,smoothstep(.465+.003,.465-.003,y));float fn=rbx(pa,vec2(0.,.465-.075),vec2(.47,.052),.018);if(fn<0.&&o.z<-1.95)ao*=.22+.78*smoothstep(.08,.15,abs(fract(ax*7.4+.5)-.5));
   float rf=rbx(pa,vec2(.68,.465-.040),vec2(.105,.011),.009);if(o.z<-1.95&&rf<0.)em+=vec3(.9,.02,.015)*(.22+.5*lon+1.6*brk);}
 /* shut lines */
 float cr=0.;if(sd&&s>2.6&&s<10.1){float f=dF(o);if(o.y>.345){cr=max(cr,ln((o.z-f)*.8,.0032));if(o.y<1.70)cr=max(cr,ln(o.z+.12,.0032));if(length(o.zy-vec2(-1.5,.405))>.545)cr=max(cr,ln(o.z+1.16,.0032)*step(o.y,1.72));}if(o.z<.93&&o.z>-1.16)cr=max(cr,ln(o.y-.345,.003));cr=max(cr,ln(length(o.zy-vec2(-1.5,.405))-.545,.0032)*step(-1.16,o.z)*step(.345,o.y));}
 if(zc>1.04&&zc<2.28)cr=max(cr,ln((s-7.55)*.07,.0030));if(zc>1.03)cr=max(cr,ln(zc-1.055,.003)*step(7.55,s));cr=max(cr,ln(zc-2.285,.003)*step(7.55,s));
 if(o.z<-1.70){float w=.80-.30*max(o.y-1.10,0.);vec2 q=vec2(ax-w,.605-o.y)+.05;float tg=length(max(q,0.))+min(max(q.x,q.y),0.)-.05;cr=max(cr,ln(tg,.0036)*(1.-smoothstep(-1.92,-1.84,o.z)));}
 /* flush handles */
 if(sd)for(int i=0;i<2;i++){vec2 q=o.zy-vec2(i==0?.08:-.95,.965);float h=length(vec2(max(abs(q.x)-.085,0.),q.y))-.014;cr=max(cr,ln(h,.0022));if(h<0.)n=normalize(n+vec3(0.,.12,0.));}
 b=mix(b,vec3(.012),max(mk,gls));float black=max(mk,gls);ro=.03;metal=0.;
 float nv0=clamp(dot(n,v),0.,1.);vec3 R0=reflect(-v,n);float fl=h1(floor(vO.xy*900.)+floor(vO.z*900.));vec3 nf=normalize(n+(vec3(fl,fract(fl*7.3),fract(fl*13.7))-.5)*(.050-.030*sat)*smoothstep(9.,2.5,length(cP-vP)));
 n=normalize(n+(vec3(ns(o.zy*38.+o.x*9.),ns(o.zy*38.+17.),ns(o.zx*38.+5.))-.5)*.0032);R0=reflect(-v,n);vec3 un=b*(E(vP,reflect(-v,nf),.42)*1.25+D(vP,n)*.55)*(.55+.45*nv0);un=mix(un,b*D(vP,n)*.8,black);ao*=(1.-cr*.92)*mix(.35,1.,smoothstep(.20,.62,o.y));float ff=.045+.955*pow(1.-nv0,5.);vec3 cl=E(vP,R0,mix(sat*.34*(1.-black),.32,mk))*ff*mix(1.,.35,mk)*(1.+sat*.5*(1.-black));
 vec3 c0=(un+cl)*ao+em;float sn=snw(o,n);c0=mix(c0,vec3(.86,.90,.96)*D(vP,n)*(1.+1.9*ws)*(.82+.3*ns(o.xz*240.)),sn);gl_FragColor=vec4(c0,0.);return;`;
  const GLASS = (k) =>
    `vec3 o=vO;${PART(k)}for(int i=0;i<1;i++){float g=glassD(o,vS);if(g>.012)discard;float pil=0.;if(vS.x<9.9){pil=smoothstep(.034,.031,abs(o.z+.12));pil=max(pil,smoothstep(.020,.017,abs(o.z+1.19)));}float fr=smoothstep(-.030,-.004,g);if(vS.x>10.&&vS.y>.9)fr=max(fr,smoothstep(.97,1.03,vS.y));float nv0=clamp(dot(n,v),0.,1.),ff=.04+.96*pow(1.-nv0,5.);vec3 c0=E(vP,reflect(-v,n),0.)*ff*(gl_FrontFacing?1.:.25);float al=mix(vS.x>10.6&&vS.y<.1?(vS.y<-1.6?.93:.62):(vS.y<-.12&&vS.x<9.9||vS.y<-1.6?.91:.34),.10,inn);al=max(al,ff*.8*(1.-inn));al=max(al,max(pil,fr));c0+=vec3(.004)*al;float sn=snw(o,n)*step(10.,vS.x);c0=mix(c0,vec3(.86,.90,.96)*D(vP,n)*(1.+1.9*ws),sn);al=max(al,sn);gl_FragColor=vec4(c0,al);}return;`;
  const LINING = (
    k,
  ) => `vec3 o=vO;${PART(k)}if(vS.y<-2.05||vS.y>1.12)discard;float g=glassD(o,vS);if(g<.004)discard;for(int i=0;i<2;i++)if(abs(o.x)>.60&&length(o.zy-vec2(i==0?1.5:-1.5,.405))<${AR + 0.02})discard;float y=o.y;bool side=vS.x<8.4;
 if(!side){base=vec3(.30,.285,.275);ro=.95;base*=.9+.2*ns(o.xz*260.);}
 else{vec3 dk=vec3(.030,.026,.027),tn=lea;base=dk;ro=.55;float ins=smoothstep(.004,-.004,max(abs(y-.79)-.085,max(o.z-.70,-1.10-o.z)));vec2 q=vec2(o.z*9.,y*9.);float di=min(abs(fract(q.x+q.y)-.5),abs(fract(q.x-q.y)-.5));base=mix(base,tn,ins);ao*=1.-ins*.45*smoothstep(.06,.0,di);
  float wood=smoothstep(.003,-.003,max(abs(y-.945)-.028,max(o.z-.80,-1.12-o.z)));base=mix(base,trimC(vec2(o.z,y)),wood);ro=mix(ro,.18,wood);em+=ac*ln(y-.908,.0045)*step(o.z,.86)*step(-1.2,o.z)*3.4;float sp=length(vec2(o.z-.55,y-.50));em+=ac*ln(sp-.103,.0016)*2.4;if(sp<.095){base=vec3(.10);metal=.7;ro=.4;ao*=.4+.6*step(.0,sin(o.z*620.)*sin(y*620.));}base=mix(base,vec3(.02),step(y,.42));}`;
  const shellM = (code, k, o) => M({ shell: 1, def: DOORG, ...o }, code(k));
  const mk = (sel, k, p) => {
    const a = shellGeo(sel);
    add(a, shellM(PAINT, k, {}), p);
    const c = shellGeo((x, y, z, s, zc) => sel(x, y, z, s, zc) && zc > -2.2 && zc < 1.25 && s > 2.4, 0.05);
    add(c, shellM(LINING, k, { i: 1, side: THREE.BackSide }), p);
    const gm = shellM(GLASS, k, {
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
    });
    const q = add(
      shellGeo((x, y, z, s, zc) => sel(x, y, z, s, zc) && s > 7.9 && zc < 1.2, 0.006),
      gm,
      p,
    );
    q.renderOrder = 20;
    return q;
  };
  mk((x, y, z, s, zc) => true, 0, body);
  add(
    shellGeo((x, y, z, s, zc) => s < 8 || zc > 1.04, 0.004),
    M(
      { shell: 1, side: THREE.BackSide, def: DOORG },
      'if(vS.x>7.6&&vS.y<1.09||door(vO,vS.x)!=0)discard;for(int i=0;i<2;i++)if(abs(vO.x)>.60&&length(vO.zy-vec2(i==0?1.5:-1.5,.405))<.462)discard;gl_FragColor=vec4(.006,.006,.007,0.);return;',
    ),
    body,
  );
  const doors = [];
  for (const sx of [1, -1])
    for (const k of [1, 2]) {
      const h = new THREE.Group(),
        zh = k === 1 ? 0.9 : -0.13,
        xh = sx * 0.93;
      h.position.set(xh, 0, zh);
      body.add(h);
      const p = new THREE.Group();
      p.position.set(-xh, 0, -zh);
      h.add(p);
      const near = (x, y, z, s) =>
        x * sx > 0.3 &&
        [
          [0, 0],
          [0.05, 0],
          [-0.05, 0],
          [0, 0.05],
          [0, -0.05],
        ].some(([a, b]) => doorOf(x, y + b, z + a, min(max(s, 2.7), 10.1)) === k) &&
        s > 2 &&
        s < 10.4;
      mk(near, k, p);
      doors.push({ h, p, sx, k });
    }

  /* ---- trim, mirrors, plate ---- */
  const black = M({ b: [0.012, 0.012, 0.013], r: 0.25 }),
    satin = M({ b: [0.03, 0.03, 0.032], r: 0.6 }),
    alu = M({ b: [0.62, 0.6, 0.58], m: 1, r: 0.22 }),
    paintM = M(
      {},
      'base=paint;float nv0=clamp(dot(n,v),0.,1.);vec3 q0=base*(E(vP,reflect(-v,n),.42)*1.25+D(vP,n)*.55)*(.55+.45*nv0)+E(vP,reflect(-v,n),sat*.34)*(.045+.955*pow(1.-nv0,5.));gl_FragColor=vec4(q0,0.);return;',
    );
  const rbox = (w, h, d, r = 0.02, s = 3) =>
    new RoundedBoxGeometry(w, h, d, s, min(r, w / 2.01, h / 2.01, d / 2.01));
  for (const d of doors)
    if (d.k === 1) {
      const g = new THREE.SphereGeometry(1, 30, 20),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const f =
          1 / Math.pow(Math.pow(abs(x), 3.2) + Math.pow(abs(y), 3.2) + Math.pow(abs(z), 3.2), 1 / 3.2);
        p.setXYZ(
          i,
          x * f * 0.115,
          y * f * 0.07 * (1 - 0.15 * x * d.sx),
          z * f * 0.085 + (z > 0 ? 0.03 * z : 0) - abs(x) * 0.02,
        );
      }
      g.computeVertexNormals();
      add(
        g,
        M(
          {},
          'bool lo=vO.y<-.018;base=lo?vec3(.012):paint;float nv0=clamp(dot(n,v),0.,1.);vec3 q0=base*(E(vP,reflect(-v,n),.42)*1.25+D(vP,n)*.55)*(.55+.45*nv0)+E(vP,reflect(-v,n),sat*.34)*(.045+.955*pow(1.-nv0,5.));em=vec3(1.,.5,.1)*0.;gl_FragColor=vec4(q0,0.);return;',
        ),
        d.p,
        d.sx * 1.055,
        1.135,
        0.6,
      );
      const a = add(rbox(0.12, 0.022, 0.05, 0.01), black, d.p, d.sx * 0.955, 1.08, 0.61);
      a.rotation.z = d.sx * 0.25;
      const m = add(
        new THREE.PlaneGeometry(0.19, 0.105),
        M({ b: [0.8, 0.82, 0.85], m: 1, r: 0.0 }),
        d.p,
        d.sx * 1.055,
        1.135,
        0.518,
      );
      m.rotation.y = PI;
    }
  {
    const under = add(rbox(1.5, 0.1, 3.0, 0.04), satin, body, 0, 0.31, 0);
    for (const z of [WZ, -WZ])
      for (const s of [1, -1]) {
        const g = new THREE.CylinderGeometry(0.475, 0.475, 0.36, 96, 1, true);
        g.rotateZ(PI / 2);
        add(
          g,
          M(
            { b: [0.01, 0.01, 0.01], r: 0.95, side: THREE.DoubleSide },
            'ao=.5;if(vO.y<-.13||my<0.&&vO.y<.0)discard;',
          ),
          body,
          s * 0.78,
          WR + 0.005,
          z,
        );
        add(
          new THREE.CircleGeometry(0.475, 40),
          M({ b: [0.008, 0.008, 0.008], r: 1, side: THREE.DoubleSide }, 'ao=.4;if(vO.y<-.13)discard;'),
          body,
          s * 0.61,
          WR,
          z,
        ).rotation.y = PI / 2;
      }
    for (const s of [1, -1]) {
      const f = add(rbox(0.03, 0.02, 1.9, 0.008), alu, body, s * 0.952, 0.33, -0.12);
    }
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 128;
    const x = cv.getContext('2d');
    x.fillStyle = '#fff';
    x.font = '500 92px Jost,system-ui,sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    try {
      x.letterSpacing = '46px';
    } catch (e) {}
    x.fillText('ORVANE', 535, 70);
    const t = new THREE.CanvasTexture(cv);
    t.anisotropy = 8;
    const tm = (e) =>
      new THREE.ShaderMaterial({
        uniforms: { ...G, t: u(t) },
        transparent: true,
        depthWrite: false,
        vertexShader:
          'varying vec2 q;varying vec3 vP;uniform float my;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz*vec3(1.,my,1.);gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader:
          LIB +
          `varying vec2 q;varying vec3 vP;uniform sampler2D t;void main(){float a=texture(t,q).a;vec3 v=normalize(cP-vP);gl_FragColor=vec4(vec3(.5,.49,.48)*(.25+D(vP,vec3(0.,.3,${e}.)))+E(vP,reflect(-v,vec3(0.,.0,${e}.)),.2)*.5,a);}`,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      });
    const b = add(new THREE.PlaneGeometry(0.5, 0.5 * 0.125), tm('-1'), body, 0, 0.945, -2.455);
    b.rotation.y = PI;
    b.renderOrder = 21;
    const f = add(new THREE.PlaneGeometry(0.3, 0.0375), tm('1'), body, 0, 0.6, 2.479);
    f.renderOrder = 21;
    const pl = add(
      rbox(0.5, 0.105, 0.012, 0.01),
      M(
        { b: [0.75, 0.75, 0.74], r: 0.5 },
        'if(vO.z<-.004){vec2 q=vO.xy;float b=smoothstep(.003,.001,abs(max(abs(q.x)-.238,abs(q.y)-.043)));base*=1.-b*.8;}',
      ),
      body,
      0,
      0.705,
      -2.468,
    );
    {
      const pc = document.createElement('canvas');
      pc.width = 1024;
      pc.height = 216;
      const x = pc.getContext('2d');
      x.fillStyle = '#fff';
      x.font = '500 150px Jost,"DIN Alternate","Arial Narrow",system-ui,sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      try {
        x.letterSpacing = '14px';
      } catch (e) {}
      x.fillText('NORD 01', 519, 116);
      const pt = new THREE.CanvasTexture(pc);
      pt.anisotropy = 16;
      const m = tm('-1');
      m.uniforms = { ...G, t: u(pt) };
      m.fragmentShader = m.fragmentShader.replace(
        /gl_FragColor=.*?;}/s,
        'gl_FragColor=vec4(vec3(.018)*(.3+D(vP,vec3(0.,.3,-1.))),a);}',
      );
      const q = add(new THREE.PlaneGeometry(0.47, 0.099), m, body, 0, 0.705, -2.4765);
      q.rotation.y = PI;
      q.renderOrder = 21;
    }
    /* a lip over the rear glass, with the third brake light in its edge */
    {
      const zr = -1.83,
        w = WT(zr) * 0.95,
        dp = 0.24,
        g = new THREE.BoxGeometry(w * 2, 0.03, dp, 40, 2, 10),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          a = abs(x) / w,
          k = (dp / 2 - z) / dp;
        p.setXYZ(
          i,
          x * (1 - 0.05 * k),
          y * (1 - 0.55 * k) - 0.045 * Math.pow(a, 2.6) - 0.018 * k,
          z + 0.13 * Math.pow(a, 2.6),
        );
      }
      g.computeVertexNormals();
      add(g, paintM, body, 0, YT(zr) + 0.012, zr - dp * 0.32);
      add(
        rbox(0.42, 0.011, 0.01, 0.004),
        M({ b: [0.1, 0.005, 0.005], r: 0.2 }, 'em+=vec3(1.,.03,.02)*(.25+.6*lon+3.4*brk);'),
        body,
        0,
        YT(zr) - 0.012,
        zr - dp * 0.82 - 0.004,
      );
    }
  }

  /* ---- wheels ---- */
  const wheels = [];
  {
    const lathe = (p, s = 112) =>
      new THREE.LatheGeometry(
        p.map((a) => new V2(...a)),
        s,
      ).rotateZ(-PI / 2);
    const tire = lathe([
        [0.292, -0.118],
        [0.318, -0.128],
        [0.365, -0.13],
        [0.392, -0.118],
        [0.403, -0.088],
        [0.405, -0.03],
        [0.405, 0.03],
        [0.403, 0.088],
        [0.392, 0.118],
        [0.365, 0.13],
        [0.318, 0.128],
        [0.292, 0.118],
      ]),
      tM = M(
        { b: [0.018, 0.018, 0.019], r: 0.72 },
        'float r=length(vO.yz),a=atan(vO.y,vO.z);if(r>.397){float g=step(.12,abs(fract(vO.x*26.+.5)-.5)*2.)*(1.-.6*step(.42,abs(fract(a*36.+vO.x*9.)-.5)));ao*=.35+.65*g;}else{ao*=.8+.2*step(.5,fract(r*170.));}',
      );
    const barrel = lathe([
        [0.291, 0.117],
        [0.286, 0.106],
        [0.281, 0.08],
        [0.273, 0.035],
        [0.263, -0.02],
        [0.264, -0.09],
        [0.286, -0.115],
      ]),
      lip = lathe(
        [
          [0.288, 0.108],
          [0.29, 0.117],
          [0.296, 0.1225],
          [0.304, 0.122],
          [0.309, 0.117],
          [0.307, 0.104],
        ].reverse(),
        128,
      ),
      back = new THREE.CircleGeometry(0.272, 48).rotateY(PI / 2);
    /* loft: n spokes, each swept from hub to rim; f(t,i) gives radius, angle, half width, height of the face, depth and tilt */
    const loft = (n, f, K = 1, N = 26) => {
      const p = [],
        ix = [];
      for (let i = 0; i < n; i++) {
        const R = [];
        for (let j = 0; j <= N; j++) {
          const q = f(j / N, i),
            c = q.c ?? 0.0032,
            e = [
              [-q.w, -q.h],
              [-q.w, -c],
            ];
          for (let k = 0; k <= K; k++) e.push([lerp(-q.w + c, q.w - c, k / K), 0]);
          e.push([q.w, -c], [q.w, -q.h]);
          R.push(
            e.map(([x, v]) => {
              const an = q.a + x / q.r;
              return [q.z + v + q.k * x, q.r * sin(an), -q.r * cos(an)];
            }),
          );
        }
        const strip = (u, v) => {
          for (let m = u; m < v; m++) {
            const o = p.length / 3;
            for (let j = 0; j <= N; j++) {
              p.push(...R[j][m], ...R[j][m + 1]);
              if (j < N) {
                const g = o + j * 2;
                ix.push(g, g + 1, g + 2, g + 1, g + 3, g + 2);
              }
            }
          }
        };
        const L = R[0].length - 1;
        strip(0, 1);
        strip(1, 2);
        {
          const o = p.length / 3,
            w = K + 1;
          for (let j = 0; j <= N; j++) for (let m = 2; m <= K + 2; m++) p.push(...R[j][m]);
          for (let j = 0; j < N; j++)
            for (let m = 0; m < K; m++) {
              const g = o + j * w + m;
              ix.push(g, g + 1, g + w, g + 1, g + w + 1, g + w);
            }
        }
        strip(L - 2, L - 1);
        strip(L - 1, L);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      return g;
    };
    const sp = loft(10, (t, i) => ({
        r: lerp(0.046, 0.291, t),
        a: (i * PI) / 5 + 0.62 * Math.pow(t, 1.45),
        w: 0.0105 + 0.0125 * Math.pow(sin(PI * Math.pow(t, 0.8) * 0.93), 1.1),
        z: 0.043 + 0.066 * Math.pow(t, 1.7),
        h: lerp(0.034, 0.022, t),
        k: 0.42 * smooth(0, 0.35, t),
      })),
      star = mergeGeometries(
        [
          loft(10, (t, i) => {
            const m = i % 2 ? 1 : -1;
            return {
              r: lerp(0.044, 0.291, t),
              a: (floor(i / 2) * 2 * PI) / 5 + m * lerp(0.115, 0.205, Math.pow(t, 1.15)),
              w: lerp(0.0122, 0.0102, t) + 0.005 * smooth(0.78, 1, t),
              z: 0.041 + 0.07 * Math.pow(t, 2),
              h: lerp(0.036, 0.026, t),
              k: -m * 0.16,
            };
          }),
          loft(5, (t) => ({
            r: lerp(0.044, 0.118, t),
            a: 0,
            w: lerp(0.007, 0.016, t),
            z: 0.03 + 0.01 * t,
            h: 0.018,
            k: 0,
            c: 0.002,
          })).clone(),
        ].map((g, q) => {
          if (q) {
            const p = g.attributes.position,
              o = [];
            return g;
          }
          return g;
        }),
      ),
      aero = loft(
        7,
        (t, i) => {
          const r = lerp(0.058, 0.289, t);
          return {
            r,
            a: (i * 2 * PI) / 7 + 0.42 * Math.pow(t, 1.3),
            w: r * 0.4488 * 0.905,
            z: 0.05 + 0.05 * Math.pow(t, 1.6),
            h: 0.012,
            k: 0.105 * smooth(0.05, 0.6, t),
            c: 0.0036,
          };
        },
        12,
      );
    /* x: colour and gloss of the faces; edges are always polished, sides always dark */
    const rim = (c, ro) =>
        M(
          { m: 1, r: 0.2, side: THREE.DoubleSide },
          `float fx=n.x*sign(vP.x),r=length(vO.yz);if(fx>.86){base=vec3(${c});ro=${ro}+.05*ns(vec2(r*900.,1.));n=normalize(n+vec3(0.,vO.yz/max(r,.01))*(ns(vec2(r*700.,3.))-.5)*.05);}else if(fx>.42){base=vec3(.86,.85,.83);ro=.07;}else{base=vec3(.050,.050,.054);ro=.34;}ao*=mix(.42,1.,smoothstep(.015,.095,vO.x))*mix(.55,1.,smoothstep(.045,.11,r));`,
        ),
      mats = [rim('.60,.595,.59', '.17'), rim('.135,.136,.142', '.22'), rim('.40,.40,.405', '.24')];
    const hub = lathe(
        [
          [0.0, 0.064],
          [0.018, 0.0638],
          [0.0255, 0.0618],
          [0.0275, 0.057],
          [0.03, 0.057],
          [0.033, 0.0605],
          [0.044, 0.059],
          [0.053, 0.052],
          [0.058, 0.04],
          [0.059, 0.0],
        ].reverse(),
        64,
      ),
      hM = M(
        { b: [0.045, 0.045, 0.048], m: 1, r: 0.28 },
        'float r=length(vO.yz);if(n.x*sign(vP.x)>.5){if(r<.0256){base=vec3(.020);ro=.12;float o=smoothstep(.0012,.0004,abs(r-.0125)-.0012);base=mix(base,vec3(.80),o);}else if(r<.0335){base=vec3(.70);ro=.10;}}ao*=mix(.6,1.,smoothstep(.02,.05,vO.x));',
      ),
      bolts = mergeGeometries(
        [0, 1, 2, 3, 4].map((i) => {
          const g = new THREE.CylinderGeometry(0.0052, 0.0058, 0.01, 6);
          g.rotateZ(PI / 2);
          const a = ((i + 0.5) * 2 * PI) / 5;
          g.translate(0.0585, 0.0425 * sin(a), -0.0425 * cos(a));
          return g;
        }),
      );
    const disc = lathe(
        [
          [0.0, 0.014],
          [0.122, 0.014],
          [0.128, 0.006],
          [0.13, 0.01],
          [0.236, 0.01],
          [0.2375, 0.007],
          [0.2375, -0.019],
          [0.236, -0.022],
          [0.13, -0.022],
        ].reverse(),
        96,
      ),
      dM = M(
        { b: [0.46, 0.45, 0.44], m: 1, r: 0.3 },
        'float r=length(vO.yz),a=atan(vO.y,vO.z);if(r<.1285){base=vec3(.035);ro=.45;}else if(r<.2365&&vO.x>0.){float w=a*5.7296-r*14.;vec2 q=vec2(fract(w+.33*floor((r-.139)/.0185))-.5,fract((r-.139)/.0185)-.5);float d=length(q*vec2(r/5.7296,.0185));float on=step(.141,r)*step(r,.229);ao*=1.-.90*smoothstep(.0031,.0024,d)*on;ro+=.10*ns(vec2(r*1600.,2.));n=normalize(n+vec3(0.,vO.yz/r)*(ns(vec2(r*1100.,5.))-.5)*.10);}else if(r>=.2365){base=vec3(.16);ao*=.35+.65*step(.35,fract(a*11.));}',
      );
    /* caliper: a rounded block bent round the disc, with the name on its face */
    const capG = (() => {
      const g = new THREE.BoxGeometry(2, 2, 2, 8, 8, 40),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        const e = 7,
          l = Math.pow(Math.pow(abs(x), e) + Math.pow(abs(y), e) + Math.pow(abs(z), e), 1 / e);
        x /= l;
        y /= l;
        z /= l;
        const an = z * 0.5 * (1 - 0.1 * y),
          r = 0.197 + y * 0.0485;
        p.setXYZ(i, 0.006 + x * 0.036, r * sin(an), -r * cos(an));
      }
      g.computeVertexNormals();
      return g;
    })();
    const ct = (() => {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 160;
      const x = c.getContext('2d');
      x.fillStyle = '#fff';
      x.font = '500 112px Jost,system-ui,sans-serif';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      try {
        x.letterSpacing = '44px';
      } catch (e) {}
      x.fillText('ORVANE', 534, 84);
      const t = new THREE.CanvasTexture(c);
      t.anisotropy = 8;
      return t;
    })();
    const capM = M(
      { r: 0.2, def: 'uniform sampler2D ct;' },
      'base=paint*1.25+.015;if(n.x*sign(vP.x)>.6){float r=length(vO.yz),a=atan(vO.y,-vO.z);vec2 q=vec2(.5-a*sign(vP.x)*FLIP/.72,.5+(r-.199)/.058);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)base=mix(base,vec3(.85),texture2D(ct,q).a);}'.replace(
        'FLIP',
        '1.',
      ),
      { ct: u(ct) },
    );
    const blur = M(
      {
        m: 1,
        r: 0.3,
        transparent: true,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      },
      'float r=length(vO.yz);float k=smoothstep(12.,30.,spd)*.86;base=mix(vec3(.10),vec3(.34),smoothstep(.05,.28,r))*(.85+.15*sin(r*160.));vec3 q0=E(vP,reflect(-v,normalize(n+vec3(0.,.1,0.))),.35)*base+D(vP,n)*base*.4;gl_FragColor=vec4(q0*k,k);return;',
    );
    for (const sx of [1, -1])
      for (const z of [WZ, -WZ]) {
        const st = new THREE.Group();
        st.position.set(sx * 0.838, WR, z);
        car.add(st);
        const sp0 = new THREE.Group();
        if (sx < 0) sp0.scale.x = -1;
        st.add(sp0);
        add(tire, tM, sp0);
        add(
          barrel,
          M(
            { b: [0.055, 0.055, 0.058], m: 1, r: 0.32, side: THREE.DoubleSide },
            'ao*=mix(.25,1.,smoothstep(-.06,.10,vO.x));',
          ),
          sp0,
        );
        add(back, M({ b: [0.006, 0.006, 0.006], r: 1, side: THREE.DoubleSide }, 'ao=.3;'), sp0, -0.055);
        add(lip, alu, sp0);
        const alt = [add(sp, mats[0], sp0), add(star, mats[1], sp0), add(aero, mats[2], sp0)];
        alt.forEach((m, i) => (m.visible = i === 0));
        add(hub, hM, sp0);
        add(bolts, alu, sp0);
        add(disc, dM, sp0);
        const fix = new THREE.Group();
        if (sx < 0) fix.scale.x = -1;
        st.add(fix);
        const cg = add(capG, capM, fix);
        cg.rotation.x = z > 0 ? 0.16 : PI - 0.16;
        const bd = add(new THREE.CircleGeometry(0.286, 48).rotateY(PI / 2), blur, fix, 0.128);
        bd.renderOrder = 19;
        wheels.push({ st, sp: sp0, f: z > 0, bd, alt });
      }
  }

  /* door edges: a strip that joins the outer skin to the trim, so an open door has thickness */
  {
    const { pos, sz } = shell,
      near = (y, z) => {
        let b = 1e9,
          k = 0;
        for (let i = 0; i < pos.length; i += 3) {
          if (pos[i] < 0.3 || sz[i] < 2.6 || sz[i] > 10.3) continue;
          const d = (pos[i + 1] - y) ** 2 + (pos[i + 2] - z) ** 2;
          if (d < b) {
            b = d;
            k = i;
          }
        }
        return pos[k];
      };
    const em = M({ b: [0.035, 0.034, 0.035], r: 0.5, side: THREE.DoubleSide });
    for (const d of doors) {
      const L = [];
      const f = (y) => 0.93 - max(y - 1.06, 0) * 1.55;
      if (d.k === 1) {
        for (let y = 1.44; y > 0.35; y -= 0.05) L.push([y, f(y) - 0.004]);
        for (let z = 0.92; z > -0.12; z -= 0.06) L.push([0.35, z]);
        for (let y = 0.35; y < 1.49; y += 0.05) L.push([y, -0.116]);
      } else {
        for (let y = 1.48; y > 0.35; y -= 0.05) L.push([y, -0.126]);
        for (let z = -0.13; z > -0.955; z -= 0.05) L.push([0.35, z]);
        for (let a = -0.08; a < 1.0; a += 0.07) L.push([0.405 + 0.552 * sin(a), -1.5 + 0.552 * cos(a)]);
        for (let y = 0.88; y < 1.49; y += 0.05) L.push([y, -1.156]);
      }
      let xs = L.map(([y, z]) => near(y, z));
      for (let k = 0; k < 6; k++)
        xs = xs.map((x, i) => (xs[max(i - 1, 0)] + 2 * x + xs[min(i + 1, xs.length - 1)]) / 4);
      const p = [],
        ix = [];
      L.forEach(([y, z], i) => {
        const x = xs[i] - 0.006,
          w = y > 1.14 ? 0.04 : 0.046;
        p.push(d.sx * x, y, z, d.sx * (x - w), y, z);
        if (i < L.length - 1) {
          const a = i * 2;
          ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      add(g, em, d.p);
    }
  }
  /* =============== cabin =============== */
  const cab = new THREE.Group();
  body.add(cab);
  cab.scale.y = 0.92;
  const leather = (c) =>
    M(
      { b: c, r: 0.52, i: 1 },
      'float g=ns(vO.xy*520.+vO.z*380.),g2=ns(vO.zy*520.+vO.x*380.+31.);n=normalize(n+(vec3(g,g2,ns(vO.xz*520.+7.))-.5)*.20*smoothstep(2.6,.4,length(cP-vP)));ro+=.12*g;base*=.9+.2*g;',
    );
  const LD = [0.03, 0.026, 0.027],
    LT = [0.4, 0.155, 0.085];
  const leatherA = M(
    { r: 0.5, i: 1 },
    'base=lea;float g=ns(vO.xy*520.+vO.z*380.),g2=ns(vO.zy*520.+vO.x*380.+31.);n=normalize(n+(vec3(g,g2,ns(vO.xz*520.+7.))-.5)*.20*smoothstep(2.6,.4,length(cP-vP)));ro+=.12*g;base*=.88+.24*g;',
  );
  const ldk = leather(LD),
    cream = M({ b: [0.3, 0.285, 0.275], r: 0.9, i: 1 }),
    gblack = M({ b: [0.01, 0.01, 0.011], r: 0.06, i: 1 }),
    ialu = M({ b: [0.6, 0.58, 0.56], m: 1, r: 0.25, i: 1 });
  const soft = (w, h, d, e = 4, seg = 34) => {
    const g = new THREE.BoxGeometry(2, 2, 2, seg, seg, 14),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        l = Math.pow(Math.pow(abs(x), e) + Math.pow(abs(y), e) + Math.pow(abs(z), e), 1 / e);
      p.setXYZ(i, ((x / l) * w) / 2, ((y / l) * h) / 2, ((z / l) * d) / 2);
    }
    return g;
  };
  const bend = (g, f) => {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const q = f(p.getX(i), p.getY(i), p.getZ(i));
      p.setXYZ(i, q[0], q[1], q[2]);
    }
    g.computeVertexNormals();
    return g;
  };
  const quilt = M(
    { r: 0.5, i: 1, def: 'uniform vec2 hs;' },
    `vec2 q=vO.xy;bool top=abs(vO.x)<hs.x;float pi=smoothstep(.006,.003,abs(abs(vO.x)-hs.x));base=top?lea:vec3(${LD});vec2 k=vec2(vO.x*11.,(abs(n.y)>.62?vO.z:vO.y)*11.);if(top){float a=abs(fract(k.x+k.y)-.5),b=abs(fract(k.x-k.y)-.5),m=min(a,b);ao*=.55+.45*smoothstep(.0,.13,m);float st=smoothstep(.05,.02,m)*step(.45,fract((k.x+(a<b?-k.y:k.y))*3.));base=mix(base,min(lea*1.9+.08,vec3(.85)),st*.55);}base=mix(base,min(lea*1.7+.06,vec3(.8)),pi);float g=ns(vO.xy*520.+vO.z*380.),g2=ns(vO.zy*520.+vO.x*380.+31.);n=normalize(n+(vec3(g,g2,ns(vO.xz*520.+7.))-.5)*.20*smoothstep(2.6,.4,length(cP-vP)));ro+=.1*g;`,
    { hs: u(new V2(0.145, 0)) },
  );
  function seat(x, z, w = 0.54) {
    const s = new THREE.Group();
    s.position.set(x, 0, z);
    cab.add(s);
    add(
      bend(soft(w, 0.17, 0.56, 5), (a, b, c) => [
        a,
        b +
          0.055 * Math.pow(abs(a) / (w / 2), 3) * (b > 0 ? 1 : 0) +
          0.03 * smooth(0.1, 0.28, c) * (b > 0 ? 1 : 0.2),
        c,
      ]),
      quilt,
      s,
      0,
      0.565,
      0.02,
    );
    const bk = add(
      bend(soft(w, 0.7, 0.15, 5), (a, b, c) => {
        const t = smooth(0.15, 0.36, b);
        return [
          a * (1 - 0.18 * t),
          b,
          c +
            0.075 * Math.pow(abs(a) / (w / 2), 3) * (c > 0 ? 1 : 0.3) * (1 - t * 0.6) -
            0.035 * sin((b + 0.35) * 4.2),
        ];
      }),
      quilt,
      s,
      0,
      0.945,
      -0.285,
    );
    bk.rotation.x = -0.2;
    const h = add(
      bend(soft(0.27, 0.19, 0.1, 4, 20), (a, b, c) => [a, b, c + 0.02 * Math.pow(abs(a) / 0.135, 2)]),
      ldk,
      s,
      0,
      1.375,
      -0.385,
    );
    h.rotation.x = -0.12;
    for (const q of [-0.06, 0.06])
      add(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 8), ialu, s, q, 1.275, -0.365).rotation.x = -0.2;
    add(rbox(w * 0.92, 0.2, 0.46, 0.05), ldk, s, 0, 0.42, 0);
    add(rbox(0.3, 0.42, 0.012, 0.01), M({ b: LD, r: 0.6, i: 1 }), s, 0, 0.92, -0.41).rotation.x = -0.2;
    if (w === 0.54)
      for (const k of [1, -1]) {
        const a = add(
          bend(soft(0.085, 0.5, 0.17, 3.4, 16), (a, b, c) => [
            a - k * 0.03 * smooth(0.02, 0.09, c),
            b,
            c + 0.035 * sin((b + 0.25) * 3.6),
          ]),
          ldk,
          s,
          k * 0.232,
          0.915,
          -0.205,
        );
        a.rotation.x = -0.2;
        add(
          bend(soft(0.08, 0.125, 0.52, 3.4, 16), (a, b, c) => [a - k * 0.012 * smooth(0, 0.05, b), b, c]),
          ldk,
          s,
          k * 0.238,
          0.612,
          0.03,
        );
        const g = add(new THREE.TorusGeometry(0.03, 0.0048, 8, 28), ialu, s, k * 0.125, 1.232, -0.262);
        g.scale.set(1.35, 0.55, 1);
        g.rotation.x = -0.24;
        const h = add(
          new THREE.CircleGeometry(0.029, 24).rotateY(0),
          M({ b: [0.006, 0.006, 0.006], r: 0.9, i: 1, side: THREE.DoubleSide }),
          s,
          k * 0.125,
          1.232,
          -0.264,
        );
        h.scale.set(1.35, 0.55, 1);
        h.rotation.x = -0.24;
      }
    return s;
  }
  seat(0.385, -0.08);
  seat(-0.385, -0.08);
  {
    const b = new THREE.Group();
    b.position.set(0, 0, -1.06);
    cab.add(b);
    for (const x of [0.42, -0.42]) {
      const s = seat(x, -1.06, 0.56);
    }
    add(
      bend(soft(0.3, 0.16, 0.52, 5), (a, c, d) => [a, c, d]),
      ldk,
      b,
      0,
      0.55,
      0.02,
    );
    const m = add(soft(0.27, 0.62, 0.12, 5), ldk, b, 0, 0.92, -0.3);
    m.rotation.x = -0.2;
  }
  for (const [w, h, y, z] of [[1.76, 0.66, 0.66, 0.985]])
    add(rbox(w, h, 0.03, 0.01), M({ b: [0.012, 0.011, 0.012], r: 1, i: 1 }), cab, 0, y, z);
  add(
    rbox(1.8, 0.05, 2.6, 0.02),
    M({ b: [0.018, 0.016, 0.017], r: 1, i: 1 }, 'base*=.7+.6*ns(vO.xz*300.);'),
    cab,
    0,
    0.335,
    -0.28,
  );
  /* dashboard: a profile swept across the car */
  {
    const pf = [
        [0.98, 0.6],
        [0.985, 0.8],
        [0.96, 0.965],
        [0.9, 1.005],
        [0.8, 1.012],
        [0.725, 1.0],
        [0.692, 0.975],
        [0.69, 0.955],
        [0.7, 0.945],
        [0.69, 0.935],
        [0.684, 0.875],
        [0.7, 0.862],
        [0.735, 0.835],
        [0.745, 0.74],
        [0.79, 0.62],
        [0.88, 0.55],
      ],
      N = 56,
      K = pf.length,
      p = [],
      ix = [],
      sv = [];
    const cv = new THREE.CatmullRomCurve3(
        pf.map((q) => new V3(0, q[1], q[0])),
        false,
        'centripetal',
      ),
      Q = cv.getPoints(70);
    for (let i = 0; i <= N; i++) {
      const x = lerp(-0.86, 0.86, i / N),
        c = 0.105 * Math.pow(abs(x) / 0.86, 2.2);
      Q.forEach((q, j) => {
        p.push(x, q.y - 0.02 * Math.pow(abs(x) / 0.86, 3), q.z - c + 0.03);
        sv.push(j / 70);
        if (i < N && j < 70) {
          const a = i * 71 + j;
          ix.push(a, a + 1, a + 71, a + 1, a + 72, a + 71);
        }
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    add(
      g,
      M(
        { r: 0.55, i: 1, side: THREE.DoubleSide },
        `float y=vO.y+.02*pow(abs(vO.x)/.86,3.);base=vec3(${LD});float g=ns(vO.xz*420.);base*=.9+.25*g;float w=step(y,.932)*step(.873,y);float lam=fb(vec2(vO.x*2.2,y*70.));base=mix(base,trimC(vec2(vO.x,y)),w);ro=mix(ro,.16,w);em+=ac*ln2(y-.9445,.0045)*3.6;float vent=step(abs(y-.955),.010)*step(.02,abs(vO.x));base=mix(base,vec3(.004),vent);if(y<.86){base=lea;float st=ln2(y-.80,.0016)*step(.5,fract(vO.x*70.));base=mix(base,vec3(.8,.55,.4),st);}`.replaceAll(
          'ln2(',
          'lnn(',
        ),
        {},
      ),
      cab,
    );
    cab.children[cab.children.length - 1].material.fragmentShader = cab.children[
      cab.children.length - 1
    ].material.fragmentShader.replace(
      'varying vec3 vP,vN,vO;',
      'varying vec3 vP,vN,vO;float lnn(float d,float w){return smoothstep(w+.0015,w-.001,abs(d));}',
    );
  }
  /* =============== cockpit: instruments under a hood, a screen turned to the driver, switches you can feel =============== */
  const SY = cab.scale.y,
    KY = 1 / SY,
    sport = SY < 0.85;
  /* everything small is merged by material; `base` undoes the cabin's vertical scale so that round things stay round */
  const base = (x, y, z, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4()
      .makeTranslation(x, y, z)
      .multiply(new THREE.Matrix4().makeScale(1, KY, 1))
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  const at = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(
      new THREE.Matrix4()
        .makeTranslation(x, y, z)
        .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))),
    );
    if (m) g.applyMatrix4(m);
    return g;
  };
  const bin = { alu: [], blk: [], dk: [], glow: [], red: [], car: [], knurl: [] },
    cyl = (r1, r2, h, n = 28) => new THREE.CylinderGeometry(r1, r2, h, n),
    knob = (r, h) => {
      const g = new THREE.CylinderGeometry(r, r * 1.04, h, 48, 1),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          z = p.getZ(i),
          q = hypot(x, z);
        if (q > r * 0.5) {
          const a = Math.atan2(z, x),
            k = 1 + 0.035 * (Math.round(a / (PI / 24)) % 2 ? 1 : -1);
          p.setX(i, x * k);
          p.setZ(i, z * k);
        }
      }
      g.computeVertexNormals();
      return g;
    };
  const carbonM = M(
      { r: 0.16, i: 1 },
      'vec2 q=(abs(n.y)>.55?vO.xz:abs(n.x)>.6?vO.zy:vO.xy)*155.;vec2 f=fract(q);float w=mod(floor(q.x)+floor(q.y),2.);base=vec3(.012)+vec3(.060)*(w<.5?smoothstep(.0,.5,f.x)*smoothstep(1.,.5,f.x):smoothstep(.0,.5,f.y)*smoothstep(1.,.5,f.y));',
    ),
    glowM = M({ b: [0, 0, 0], r: 0.4 }, 'em=ac*3.4;'),
    redM = M({ b: [0.26, 0.008, 0.007], r: 0.24, i: 1 }, 'em=vec3(1.,.04,.025)*.13;'),
    knurlM = M({ b: [0.34, 0.335, 0.33], m: 1, r: 0.3, i: 1 }),
    shellM2 = sport ? carbonM : ldk;
  /* one canvas holds every display */
  const ui = document.createElement('canvas');
  ui.width = 1536;
  ui.height = 768;
  const ux = ui.getContext('2d'),
    uT = new THREE.CanvasTexture(ui);
  uT.colorSpace = THREE.SRGBColorSpace;
  uT.anisotropy = 8;
  gblack.side = THREE.DoubleSide;
  const dispM = (k = 1.5, add_ = 0) =>
    new THREE.ShaderMaterial({
      uniforms: { ...G, t: u(uT) },
      side: THREE.DoubleSide,
      transparent: !!add_,
      depthWrite: !add_,
      ...(add_
        ? {
            blending: THREE.CustomBlending,
            blendSrc: THREE.OneFactor,
            blendDst: THREE.OneFactor,
            blendSrcAlpha: THREE.ZeroFactor,
            blendDstAlpha: THREE.OneFactor,
          }
        : {}),
      vertexShader:
        'varying vec2 q;varying vec3 vP,vN;uniform float my;void main(){q=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz*vec3(1.,my,1.);vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:
        LIB +
        `varying vec2 q;varying vec3 vP,vN;uniform sampler2D t;void main(){vec3 v=normalize(cP-vP),n=normalize(vN);if(dot(n,v)<0.)n=-n;vec3 c=texture(t,q).rgb*float(${k})${add_ ? '*inn' : '+E(vP,reflect(-v,n),.05)*.02'};gl_FragColor=vec4(c,0.);}`,
    });
  const scr = dispM(),
    panel = (w, h, r, cv = 0, tilt = 0.28, ex = 0) => {
      const N = 28,
        p = [],
        q = [],
        ix = [];
      for (let i = 0; i <= N; i++) {
        const f = i / N,
          x = (0.5 - f) * (w + ex * 2);
        for (const k of [0, 1]) {
          p.push(
            x,
            (k - 0.5) * (h + ex * 2),
            -cv * Math.pow(abs(x) / (w / 2), 2) + (k - 0.5) * (h + ex * 2) * tilt,
          );
          q.push((r[0] + f * r[2]) / 1536, 1 - (r[1] + (1 - k) * r[3]) / 768);
        }
        if (i < N) {
          const a = i * 2;
          ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(q, 2));
      g.setIndex(ix);
      g.computeVertexNormals();
      return g;
    };
  const show = (g, b, m = scr) => {
    const q = add(g, m, cab);
    q.applyMatrix4(b);
    return q;
  };
  /* driver's instruments and the hood above them */
  {
    const b = base(0.385, 1.062, 0.672);
    show(panel(0.4, 0.15, [0, 0, 1000, 375], 0.022), b);
    show(panel(0.4, 0.15, [0, 0, 1, 1], 0.022, 0.28, 0.008), base(0.385, 1.062, 0.677), gblack);
    const arch = (w, h, e = 3.2) => {
        const L = [];
        for (let i = 0; i <= 40; i++) {
          const a = (PI * i) / 40,
            c = cos(a),
            s = sin(a),
            r = 1 / Math.pow(Math.pow(abs(c), e) + Math.pow(abs(s), e), 1 / e);
          L.push(new V2(c * r * w, s * r * h));
        }
        return L;
      },
      o = arch(0.236, 0.108),
      n = arch(0.216, 0.091).reverse(),
      s = new THREE.Shape([
        new V2(0.236, -0.085),
        ...o,
        new V2(-0.236, -0.085),
        new V2(-0.216, -0.085),
        ...n,
        new V2(0.216, -0.085),
      ]);
    const g = new THREE.ExtrudeGeometry(s, {
        depth: 0.135,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.005,
        bevelSegments: 3,
        curveSegments: 8,
      }),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i),
        y = p.getY(i);
      p.setZ(i, z - 0.055 * smooth(-0.02, 0.1, y) * (1 - z / 0.14));
      p.setY(i, y - 0.018 * (z / 0.135) * smooth(0, 0.1, y));
    }
    g.computeVertexNormals();
    bin[sport ? 'car' : 'dk'].push(at(g, base(0.385, 1.062, 0.595)));
    /* thin line of light inside the hood */
    bin.glow.push(
      at(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(arch(0.2175, 0.0925).map((q) => new V3(q.x, q.y, 0))),
          60,
          0.0014,
          6,
        ),
        base(0.385, 1.062, 0.64),
      ),
    );
  }
  /* centre screen, turned towards the driver */
  {
    const b = (z) => base(-0.05, 1.066, z, 0, -0.2, 0);
    show(panel(0.36, 0.19, [0, 384, 728, 384], 0.004, 0.16), b(0.664));
    bin.blk.push(at(rbox(0.376, 0.206, 0.014, 0.012), b(0.676), 0, 0, 0, 0.16));
    bin.alu.push(at(rbox(0.38, 0.006, 0.018, 0.003), b(0.676), 0, -0.106, -0.018, 0.16));
  }
  /* standby horizon beside it */
  {
    const b = base(-0.318, 1.04, 0.668, 0, -0.12, 0),
      g = new THREE.CircleGeometry(0.0365, 48),
      uv = g.attributes.uv,
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(
        i,
        (1010 + 125 + (p.getX(i) / 0.0365) * 122) / 1536,
        1 - (125 - (p.getY(i) / 0.0365) * 122) / 768,
      );
      p.setX(i, -p.getX(i));
    }
    show(g, b);
    bin.alu.push(at(new THREE.TorusGeometry(0.0405, 0.0052, 12, 56), b, 0, 0, -0.002));
    bin[sport ? 'car' : 'dk'].push(at(cyl(0.047, 0.052, 0.06, 48).rotateX(PI / 2), b, 0, 0, 0.033));
  }
  const zs = (x) => 0.714 - 0.105 * Math.pow(abs(x) / 0.86, 2.2);
  /* passenger's strip in the trim */
  {
    const g = panel(0.38, 0.029, [740, 390, 780, 58], 0, 0),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, zs(p.getX(i) - 0.5) - zs(0.5));
    g.computeVertexNormals();
    show(g, base(-0.5, 0.9035, zs(0.5) - 0.009));
  }
  /* turbine vents */
  for (const x of [0.755, 0.05, -0.15, -0.755]) {
    const R = abs(x) > 0.5 ? 0.046 : 0.038,
      b = base(x, sport ? 0.897 : 0.9, zs(x) - 0.008, 0, (x > 0.5 ? 1 : x < -0.5 ? -1 : 0) * 0.24, 0);
    bin.alu.push(
      at(new THREE.TorusGeometry(R, 0.0058, 12, 48), b),
      at(new THREE.SphereGeometry(0.0085, 16, 10), b, 0, 0, -0.004),
    );
    bin.glow.push(at(new THREE.TorusGeometry(R - 0.007, 0.0016, 8, 48), b, 0, 0, -0.0035));
    bin.blk.push(
      at(new THREE.CylinderGeometry(R, R * 0.8, 0.05, 40, 1, true).rotateX(PI / 2), b, 0, 0, 0.024),
      at(new THREE.CircleGeometry(R, 32).rotateY(PI), b, 0, 0, 0.012),
    );
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 2 * PI,
        g = rbox(R - 0.014, 0.0016, 0.017, 0.0007, 1);
      g.rotateX(0.75);
      g.translate((R - 0.006) / 2 + 0.002, 0, 0);
      g.rotateZ(a);
      bin.dk.push(at(g, b, 0, 0, 0.002));
    }
  }
  /* steering wheel: flat at the bottom, thick where the hands go */
  const swl = new THREE.Group();
  {
    const p = new THREE.Group();
    p.position.set(0.385, 0.88, 0.465);
    p.rotation.x = 0.4;
    p.scale.y = KY;
    cab.add(p);
    p.add(swl);
    const W_ = { alu: [], blk: [], dk: [], glow: [], red: [], car: [], knurl: [], lea: [] };
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * 2 * PI,
        e = 2.35,
        c = cos(a),
        s = sin(a),
        r = 0.18 / Math.pow(Math.pow(abs(c), e) + Math.pow(abs(s), e), 1 / e);
      let y = s * r * 0.98;
      if (y < -0.128) y = -0.128 - (-0.128 - y) * 0.18;
      pts.push(new V3(c * r * 1.02, y, 0));
    }
    const cv = new THREE.CatmullRomCurve3(pts, true),
      rg = new THREE.TubeGeometry(cv, 200, 0.015, 18, true);
    {
      const q = rg.attributes.position,
        n = rg.attributes.normal;
      for (let i = 0; i < q.count; i++) {
        const x = q.getX(i),
          y = q.getY(i),
          k = 0.0042 * exp(-(((y - 0.03) / 0.055) ** 2)) * (abs(x) > 0.08 ? 1 : 0);
        q.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, q.getZ(i) + n.getZ(i) * k);
      }
      rg.computeVertexNormals();
    }
    W_.dk.push(at(rg));
    for (const s of [1, -1]) {
      W_.alu.push(
        at(rbox(0.105, 0.03, 0.013, 0.006), 0, s * 0.115, 0.012, 0.004),
        at(rbox(0.017, 0.105, 0.012, 0.005), 0, s * 0.034, -0.086, 0.004, 0, 0, s * 0.2),
      );
      W_.blk.push(at(rbox(0.05, 0.04, 0.012, 0.006), 0, s * 0.106, 0.012, -0.007));
      for (const [a, b] of [
        [-0.014, 0.009],
        [0.014, 0.009],
        [-0.014, -0.009],
        [0.014, -0.009],
      ])
        W_.knurl.push(
          at(cyl(0.0056, 0.0058, 0.005, 18).rotateX(PI / 2), 0, s * 0.106 + a, 0.012 + b, -0.0145),
        );
      W_.alu.push(at(cyl(0.0175, 0.0175, 0.006, 32).rotateX(PI / 2), 0, s * 0.058, -0.052, -0.01));
      W_[s > 0 && sport ? 'red' : 'knurl'].push(
        at(knob(0.014, 0.014).rotateX(PI / 2), 0, s * 0.058, -0.052, -0.018),
      );
      W_.glow.push(at(rbox(0.002, 0.009, 0.001, 0.0004, 1), 0, s * 0.058, -0.047, -0.0258));
      const ps = new THREE.Shape();
      ps.moveTo(0, -0.05);
      ps.quadraticCurveTo(0.04, -0.04, 0.046, 0.004);
      ps.quadraticCurveTo(0.05, 0.05, 0.03, 0.082);
      ps.quadraticCurveTo(0.012, 0.06, 0, 0.03);
      ps.closePath();
      const pg = new THREE.ExtrudeGeometry(ps, {
        depth: 0.004,
        bevelEnabled: true,
        bevelSize: 0.0015,
        bevelThickness: 0.0015,
        bevelSegments: 2,
      });
      if (s < 0) pg.rotateY(PI);
      W_[sport ? 'car' : 'alu'].push(at(pg, 0, s * 0.112, 0.014, 0.03));
    }
    W_.dk.push(
      at(
        bend(soft(0.128, 0.096, 0.046, 4, 18), (a, b, c) => [a, b, c]),
        0,
        0,
        0.004,
        0.004,
      ),
    );
    W_.alu.push(at(new THREE.TorusGeometry(0.0165, 0.0021, 8, 36), 0, 0, 0.006, -0.0195));
    W_.glow.push(at(rbox(0.018, 0.0045, 0.002, 0.001, 1), 0, 0, 0.1805, -0.015));
    for (const k in W_)
      if (W_[k].length)
        add(
          mergeGeometries(W_[k]),
          {
            alu: ialu,
            blk: gblack,
            dk: ldk,
            glow: sport ? redM : glowM,
            red: redM,
            car: carbonM,
            knurl: knurlM,
          }[k],
          swl,
        );
    /* shift lights climb with the revs */
    const sl = [];
    for (let i = 0; i < 9; i++)
      sl.push(
        at(
          rbox(0.0085, 0.005, 0.004, 0.0015, 1),
          0,
          (4 - i) * 0.0125,
          0.044 + 0.0012 * (16 - (i - 4) ** 2) * 0.25,
          -0.0215,
        ),
      );
    add(
      mergeGeometries(sl),
      M(
        { b: [0.03, 0.03, 0.03], r: 0.2, i: 1 },
        'float f=(.0555-vO.x)/.111,k=mod(spd,15.)/15.*step(.5,spd);em=mix(f<.45?vec3(.05,1.,.25):f<.78?vec3(1.,.55,.03):vec3(1.,.04,.03),vec3(0.),step(k,f))*3.2;',
      ),
      swl,
    );
    add(cyl(0.046, 0.06, 0.24).rotateX(PI / 2), gblack, p, 0, 0, 0.14);
    for (const s of [1, -1])
      add(rbox(0.105, 0.012, 0.014, 0.005), gblack, p, s * 0.105, 0.024, 0.072).rotation.z = s * 0.08;
  }
  /* centre console: rises to the dash, framed by two rails */
  const top_ = (z) => 0.712 + 0.115 * smooth(0.24, 0.62, z);
  {
    const g = bend(soft(0.25, 0.3, 1.0, 8, 24), (a, b, c) => [
      a,
      b + (b > 0 ? top_(c + 0.17) - 0.712 : 0),
      c,
    ]);
    add(
      g,
      M(
        { r: 0.4, i: 1 },
        `base=vec3(${LD});float up=smoothstep(.55,.75,vN.y);if(up>.0&&abs(vO.x)<.100){base=${sport ? 'mix(trimC(vec2(vO.z,vO.x)),vec3(.020),.0)' : 'trimC(vec2(vO.z,vO.x))'};ro=.15;}em+=ac*smoothstep(.0050,.0025,abs(abs(vO.x)-.1035))*up*2.2;`,
      ),
      cab,
      0,
      0.562,
      0.17,
    );
    const a = add(soft(0.24, 0.065, 0.36, 5, 20), leatherA, cab, 0, 0.742, -0.19);
    for (const s of [1, -1]) {
      const L = [
        [0.142, 0.7, -0.02],
        [0.15, 0.775, 0.1],
        [0.152, 0.822, 0.3],
        [0.146, 0.848, 0.5],
        [0.14, 0.858, 0.695],
      ].map((q) => new V3(s * q[0], q[1], q[2]));
      bin.knurl.push(at(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 44, 0.0085, 14)));
      for (const [y0, z0, y1] of [
        [0.7, 0.115, 0.785],
        [0.735, 0.42, 0.836],
      ])
        bin.knurl.push(at(cyl(0.0055, 0.0065, y1 - y0, 12), 0, s * 0.149, (y0 + y1) / 2, z0));
      bin.dk.push(at(rbox(0.016, 0.1, 0.62, 0.007), 0, s * 0.131, 0.675, 0.27, -0.16));
    }
    for (const s of [-0.052, 0.052]) {
      const b = base(s, 0.718, 0.045);
      bin.alu.push(at(new THREE.TorusGeometry(0.039, 0.0042, 8, 36).rotateX(PI / 2), b, 0, 0, 0));
      bin.blk.push(at(cyl(0.037, 0.034, 0.004), b, 0, -0.004, 0));
      bin.glow.push(at(new THREE.TorusGeometry(0.035, 0.0012, 6, 36).rotateX(PI / 2), b, 0, -0.001, 0));
    }
    /* power lever in its gate */
    {
      const z = 0.235,
        y = top_(z),
        b = base(0, y, z);
      bin.blk.push(at(rbox(0.062, 0.006, 0.15, 0.003), b, 0, 0.002, 0));
      bin.alu.push(
        at(rbox(0.066, 0.004, 0.154, 0.002), b, 0, 0.0, 0),
        at(rbox(0.012, 0.075, 0.022, 0.004), b, 0, 0.038, -0.012, -0.18),
        at(cyl(0.015, 0.015, 0.006, 28).rotateZ(PI / 2), b, 0.047, 0.082, -0.019),
        at(cyl(0.015, 0.015, 0.006, 28).rotateZ(PI / 2), b, -0.047, 0.082, -0.019),
      );
      bin[sport ? 'car' : 'dk'].push(at(cyl(0.0145, 0.0145, 0.09, 28).rotateZ(PI / 2), b, 0, 0.082, -0.019));
      bin.glow.push(
        at(rbox(0.0022, 0.0012, 0.11, 0.0005, 1), b, 0.0205, 0.0056, 0),
        at(rbox(0.0022, 0.0012, 0.11, 0.0005, 1), b, -0.0205, 0.0056, 0),
      );
      bin.red.push(at(rbox(0.018, 0.005, 0.006, 0.002), b, 0.0, 0.0965, -0.022));
    }
    /* start button, two dials */
    {
      const z = 0.395,
        y = top_(z) + 0.003,
        t = 0.26,
        b = base(0, y, z, -t);
      bin.alu.push(at(cyl(0.0265, 0.0285, 0.01, 40), b, 0, 0.004, 0));
      bin.red.push(at(cyl(0.0195, 0.02, 0.009, 36), b, 0, 0.0085, 0));
      bin.glow.push(at(new THREE.TorusGeometry(0.0222, 0.0014, 8, 40).rotateX(PI / 2), b, 0, 0.0095, 0));
      if (sport)
        for (const s of [1, -1])
          bin.red.push(
            at(rbox(0.0045, 0.02, 0.05, 0.002), b, s * 0.0315, 0.013, 0),
            ...(s > 0 ? [at(rbox(0.0585, 0.0045, 0.0065, 0.002), b, 0, 0.0235, 0.024)] : []),
          );
      for (const s of [1, -1]) {
        const c = base(s * 0.068, y - 0.004, z - 0.002, -t);
        bin.alu.push(at(cyl(0.0205, 0.0215, 0.006, 40), c, 0, 0.003, 0));
        bin.knurl.push(at(knob(0.017, 0.018), c, 0, 0.014, 0));
        bin.glow.push(at(rbox(0.002, 0.001, 0.01, 0.0004, 1), c, 0, 0.0236, 0.008));
      }
    }
    /* a row of guarded switches where the console meets the dash */
    {
      const b = base(-0.0, 0.838, 0.6, -0.92);
      bin.blk.push(at(rbox(0.236, 0.01, 0.076, 0.005), b));
      bin.alu.push(at(rbox(0.242, 0.007, 0.082, 0.004), b, 0, -0.003, 0));
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.044,
          on = i === 1 || i === 3;
        bin.alu.push(
          at(cyl(0.0078, 0.0088, 0.005, 20), b, x, 0.007, -0.004),
          at(cyl(0.0042, 0.0026, 0.024, 12), b, x, 0.018, on ? 0.004 : -0.012, on ? 0.5 : -0.5),
          at(
            new THREE.TorusGeometry(0.015, 0.0017, 6, 18, PI),
            b,
            x + 0.022 * (i < 4 ? 1 : 0),
            0.004,
            -0.004,
            0,
            PI / 2,
            0,
          ),
        );
        bin.glow.push(at(rbox(0.01, 0.001, 0.0022, 0.0004, 1), b, x, 0.0055, 0.026));
      }
    }
  }
  /* overhead panel */
  {
    const z = 0.02 + (sport ? 0.05 : 0),
      y = (YT(z + cab.position.z) - 0.085) / SY,
      b = base(0, y, z, 0.05);
    bin.blk.push(at(rbox(0.25, 0.022, 0.15, 0.009), b));
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.04;
      bin.alu.push(
        at(cyl(0.0085, 0.0075, 0.005, 18), b, x, -0.012, -0.028),
        at(cyl(0.0026, 0.004, 0.022, 12), b, x, -0.022, i % 2 ? -0.021 : -0.035, i % 2 ? -0.5 : 0.5),
      );
      bin.glow.push(at(rbox(0.01, 0.001, 0.0022, 0.0004, 1), b, x, -0.0114, -0.052));
    }
    for (const s of [1, -1]) {
      bin.alu.push(
        at(new THREE.TorusGeometry(0.0165, 0.0025, 8, 28).rotateX(PI / 2), b, s * 0.062, -0.0115, 0.034),
      );
      add(
        at(cyl(0.015, 0.015, 0.003, 24), b, s * 0.062, -0.0115, 0.034),
        M({ b: [0.9, 0.88, 0.82], r: 0.3 }, 'em=vec3(1.,.86,.66)*1.6;'),
        cab,
      );
    }
  }
  /* speed and route float over the bonnet, seen only from inside */
  {
    const q = show(
      panel(0.25, 0.0675, [740, 470, 520, 140], 0.0, 0.3),
      base(0.385, 1.215, sport ? 0.62 : 0.78),
      dispM(1.15, 1),
    );
    q.renderOrder = 40;
  }
  {
    const mt = { alu: ialu, blk: gblack, dk: ldk, glow: glowM, red: redM, car: carbonM, knurl: knurlM };
    for (const k in bin) if (bin[k].length) add(mergeGeometries(bin[k]), mt[k], cab);
  }
  /* armrests and inner handles belong to the doors */
  for (const d of doors) {
    const ay = (SY < 0.85 ? 0.6 : 0.735) + 0.04;
    for (let i = 0; i < (d.k === 1 ? 4 : 2); i++)
      add(
        rbox(0.017, 0.007, 0.02, 0.003),
        ialu,
        d.p,
        d.sx * (0.815 + (i % 2) * 0.026),
        ay,
        (d.k === 1 ? 0.36 : -0.6) - (SY < 0.85 ? 0.15 : 0) - floor(i / 2) * 0.03,
      );
    const z = d.k === 1 ? 0.28 : -0.7;
    add(soft(0.1, 0.075, d.k === 1 ? 0.62 : 0.52, 6, 16), ldk, d.p, d.sx * 0.835, 0.735, z);
    add(rbox(0.018, 0.022, 0.17, 0.008), ialu, d.p, d.sx * 0.862, 0.985, z + 0.16);
  }
  /* rear view mirror and sun visors */
  add(rbox(0.24, 0.062, 0.02, 0.012), gblack, cab, 0, 1.585, 0.4).rotation.x = -0.15;
  add(
    new THREE.PlaneGeometry(0.225, 0.05),
    M({ b: [0.7, 0.72, 0.75], m: 1, r: 0.02, i: 0 }),
    cab,
    0,
    1.585,
    0.387,
  ).rotation.set(0.15, PI, 0);
  function screen(t, v) {
    const x = ux,
      ac = G.ac.value,
      c8 = (c) => Math.round(clamp(Math.pow(c, 0.45)) * 255),
      A = `rgb(${c8(ac.r)},${c8(ac.g)},${c8(ac.b)})`,
      f = (s, X, Y, z, w = 400, c = '#fff', al = 'left') => {
        x.font = `${w} ${z}px Jost,system-ui,sans-serif`;
        x.fillStyle = c;
        x.textAlign = al;
        x.fillText(s, X, Y);
      },
      ln_ = (a, b, c, d, w, s) => {
        x.lineWidth = w;
        x.strokeStyle = s;
        x.beginPath();
        x.moveTo(a, b);
        x.lineTo(c, d);
        x.stroke();
      },
      k = v * 3.6,
      s = G.S.value,
      dim_ = '#8b919d';
    x.textBaseline = 'alphabetic';
    x.lineCap = 'round';
    x.fillStyle = '#04050a';
    x.fillRect(0, 0, 1536, 768);
    /* two dials */
    const dial = (cx, cy, r, q, mx, st, red, big, unit) => {
      const a0 = 2.36,
        a1 = 7.07;
      x.lineWidth = 3;
      x.strokeStyle = '#2a303c';
      x.beginPath();
      x.arc(cx, cy, r, 0, 7);
      x.stroke();
      x.lineWidth = 16;
      x.strokeStyle = '#151922';
      x.beginPath();
      x.arc(cx, cy, r - 20, a0, a1);
      x.stroke();
      if (red) {
        x.strokeStyle = '#d5222a';
        x.beginPath();
        x.arc(cx, cy, r - 20, lerp(a0, a1, red), a1);
        x.stroke();
      }
      x.strokeStyle = A;
      x.beginPath();
      x.arc(cx, cy, r - 20, a0, lerp(a0, a1, clamp(q, 0.003)));
      x.stroke();
      for (let i = 0; i <= st * 5; i++) {
        const a = lerp(a0, a1, i / st / 5),
          m = i % 5 === 0,
          c = cos(a),
          n = sin(a);
        ln_(
          cx + c * (r - 34),
          cy + n * (r - 34),
          cx + c * (r - (m ? 50 : 42)),
          cy + n * (r - (m ? 50 : 42)),
          m ? 4 : 2,
          m ? '#e9edf5' : '#69707d',
        );
        if (m) {
          f(
            String(Math.round((i / st / 5) * mx)),
            cx + c * (r - 70),
            cy + n * (r - 70) + 7,
            20,
            500,
            '#c9ced8',
            'center',
          );
        }
      }
      const a = lerp(a0, a1, clamp(q));
      ln_(
        cx + cos(a) * (r - 96),
        cy + sin(a) * (r - 96),
        cx + cos(a) * (r - 16),
        cy + sin(a) * (r - 16),
        6,
        '#fff',
      );
      f(big, cx, cy + 22, 66, 300, '#fff', 'center');
      f(unit, cx, cy + 50, 21, 400, dim_, 'center');
    };
    dial(188, 190, 178, k / 280, 280, 7, 0, String(Math.round(k)), 'km/h');
    const pw = clamp(v / 62 + 0.02 * sin(t * 3) * (v > 1 ? 1 : 0));
    dial(812, 190, 178, pw, 100, 5, 0.84, Math.round(pw * 100) + '', '% power');
    /* the road ahead between them */
    x.save();
    x.beginPath();
    x.rect(372, 20, 256, 335);
    x.clip();
    const g = x.createLinearGradient(0, 110, 0, 350);
    g.addColorStop(0, '#04050a');
    g.addColorStop(1, '#131823');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(480, 120);
    x.lineTo(520, 120);
    x.lineTo(660, 350);
    x.lineTo(340, 350);
    x.fill();
    ln_(478, 120, 352, 350, 4, A);
    ln_(522, 120, 648, 350, 4, A);
    for (let i = 0; i < 6; i++) {
      const q = ((i - ((s * 0.09) % 1) + 1) % 6) / 6,
        y0 = 120 + 230 * q * q,
        y1 = 120 + 230 * Math.pow(min(q + 0.07, 1), 2);
      ln_(500, y0, 500, y1, 1 + 5 * q, '#aab0bd');
    }
    x.fillStyle = '#dfe3ea';
    x.beginPath();
    x.roundRect(468, 268, 64, 44, 12);
    x.fill();
    x.fillStyle = '#d5222a';
    x.fillRect(472, 288, 56, 5);
    x.restore();
    f(v > 0.4 ? 'D' : 'P', 500, 66, 54, 500, '#fff', 'center');
    f('North Pass', 500, 96, 20, 400, dim_, 'center');
    f('78%  710 km', 500, 345, 20, 500, '#c9ced8', 'center');
    /* centre screen */
    x.save();
    x.beginPath();
    x.rect(0, 384, 728, 384);
    x.clip();
    x.fillStyle = '#0a0d14';
    x.fillRect(0, 384, 728, 384);
    x.strokeStyle = '#1c2331';
    x.lineWidth = 8;
    const o = s * 0.5;
    for (let i = -3; i < 10; i++) {
      const X = ((((i * 92 - o) % 828) + 828) % 828) - 60;
      x.beginPath();
      x.moveTo(X + 150, 384);
      x.lineTo(X + 60, 700);
      x.stroke();
    }
    for (let i = 0; i < 4; i++) ln_(150, 440 + i * 74, 728, 420 + i * 80, 6, '#1c2331');
    x.lineWidth = 16;
    x.strokeStyle = '#2c3547';
    x.beginPath();
    x.moveTo(140, 650);
    x.bezierCurveTo(330, 640 + 14 * sin(s * 0.01), 420, 480, 740, 470);
    x.stroke();
    x.strokeStyle = A;
    x.lineWidth = 9;
    x.beginPath();
    x.moveTo(340, 597);
    x.bezierCurveTo(420, 540, 520, 478, 740, 470);
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(340, 597, 12, 0, 7);
    x.fill();
    x.fillStyle = '#10141de8';
    x.fillRect(0, 384, 132, 384);
    ['Map', 'Drive', 'Air', 'Sound'].forEach((q, i) => {
      if (!i) {
        x.fillStyle = A;
        x.fillRect(0, 408, 5, 48);
      }
      f(q, 28, 442 + i * 74, 25, i ? 400 : 500, i ? dim_ : '#fff');
    });
    x.fillStyle = '#10141de8';
    x.fillRect(132, 690, 596, 78);
    f('21.5\u00b0', 164, 740, 38, 300);
    f('Winter Drive', 300, 726, 22, 500);
    f('Road playlist', 300, 752, 18, 400, dim_);
    for (let i = 0; i < 22; i++) {
      const h = 6 + 38 * abs(sin(i * 1.7 + t * 2.6) * sin(i * 0.6 + t * 1.3));
      x.fillStyle = i < 9 ? A : '#4a5160';
      x.fillRect(500 + i * 9.6, 729 - h / 2, 5, h);
    }
    f('In 4.2 km', 164, 430, 22, 400, dim_);
    f('North Pass', 164, 462, 32, 500);
    x.restore();
    /* standby horizon */
    x.save();
    x.beginPath();
    x.arc(1135, 125, 122, 0, 7);
    x.clip();
    x.translate(1135, 125);
    x.rotate(v > 1 ? 0.05 * sin(t * 0.31) : 0);
    const h0 = v > 1 ? 5 * sin(t * 0.9) : 0;
    x.fillStyle = '#1b3a63';
    x.fillRect(-160, -160, 320, 160 + h0);
    x.fillStyle = '#4a2f1e';
    x.fillRect(-160, h0, 320, 200);
    ln_(-130, h0, 130, h0, 4, '#fff');
    for (const q of [-60, -30, 30, 60])
      ln_(-(abs(q) > 40 ? 34 : 20), h0 + q, abs(q) > 40 ? 34 : 20, h0 + q, 3, '#ffffffc0');
    x.restore();
    ln_(1080, 125, 1112, 125, 7, A);
    ln_(1158, 125, 1190, 125, 7, A);
    x.fillStyle = A;
    x.beginPath();
    x.arc(1135, 125, 5, 0, 7);
    x.fill();
    /* passenger strip and head-up display */
    x.fillStyle = '#07090f';
    x.fillRect(740, 390, 780, 58);
    f('Orvane', 766, 428, 28, 500);
    f(Math.round(k) + ' km/h', 1130, 428, 28, 400, '#fff', 'center');
    f('Arrival 18:42', 1496, 428, 24, 400, dim_, 'right');
    x.fillStyle = '#000';
    x.fillRect(740, 470, 520, 140);
    f(String(Math.round(k)), 900, 574, 112, 300, '#e8f4ff', 'right');
    f('km/h', 914, 574, 28, 400, '#9fb4c8');
    x.lineWidth = 9;
    x.strokeStyle = '#7fd0ff';
    x.beginPath();
    x.moveTo(1040, 574);
    x.lineTo(1040, 528);
    x.quadraticCurveTo(1040, 512, 1058, 512);
    x.lineTo(1086, 512);
    x.moveTo(1072, 496);
    x.lineTo(1088, 512);
    x.lineTo(1072, 528);
    x.stroke();
    f('4.2 km', 1112, 560, 34, 400, '#cfe6f7');
    uT.needsUpdate = true;
  }
  return { root: car, body, doors, wheels, swl, screen, cab };
}
