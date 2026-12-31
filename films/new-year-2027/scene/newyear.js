// New Year layer: glowing years standing in the world, their light on the ground and water, embers and fireworks.
import * as THREE from 'three';
import { frameAt } from './path.js';
import { HEAD, NOISE, ENV } from './glsl.js';
import { variant } from './coast/glsl.js';
const SEA = -3, V = v => ({ value: v });
// digits as straight strokes with mitred corners, cut like the arrow; box 0.62 x 1
const W = .62, T = .15, h = T / 2, L = h, R = W - h, B = h, U1 = 1 - h, M = .5;
const GLYPH = {
  2: { p: [[0, U1], [R, U1], [R, M], [L, M], [L, B], [W, B]] },
  0: { p: [[L, B], [R, B], [R, U1], [L, U1]], loop: true },
  6: { p: [[W, U1], [L, U1], [L, B], [R, B], [R, M], [L, M]] },
  7: { p: [[0, U1], [R - .02, U1], [L + .13, 0]] },
};
const GAP = .20, MID = .42;                        // the arrow flies through the wider gap in the middle
export const X0 = i => { const w = 4 * W + 2 * GAP + MID; return -w / 2 + i * (W + GAP) + (i > 1 ? MID - GAP : 0); }, WIDTH = 4 * W + 2 * GAP + MID;
function outline(pts, off, loop) {                // offset polyline with mitres
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], hasA = loop || i > 0, hasC = loop || i < n - 1;
    const d1 = hasA ? new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize() : null, d2 = hasC ? new THREE.Vector2(c[0] - b[0], c[1] - b[1]).normalize() : null, u = d1 || d2, v = d2 || d1;
    const n1 = new THREE.Vector2(-u.y, u.x), n2 = new THREE.Vector2(-v.y, v.x), m = n1.clone().add(n2).normalize(), k = off / m.dot(n1); out.push(new THREE.Vector2(b[0] + m.x * k, b[1] + m.y * k));
  } return out;
}
function shapes(ch) {
  const g = GLYPH[ch];
  if (g.loop) { const s = new THREE.Shape(outline(g.p, -h, true)); s.holes.push(new THREE.Path(outline(g.p, h, true))); return [s]; }
  // overlapping strokes (the 6 closes on itself) are fine: same colour, opaque
  return [new THREE.Shape([...outline(g.p, h), ...outline(g.p, -h).reverse()])];
}
function yearGeometry(txt) {
  const pos = [], nor = [], idx = [];
  [...txt].forEach((ch, i) => { for (const s of shapes(ch)) { const g = new THREE.ExtrudeGeometry(s, { depth: .10, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelOffset: -.008, bevelSegments: 2 }); const p = g.attributes.position, n = g.attributes.normal; for (let k = 0; k < p.count; k++) { pos.push(p.getX(k) + X0(i), p.getY(k), p.getZ(k) - .05); nor.push(n.getX(k), n.getY(k), n.getZ(k)); idx.push(i); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// flat picture of the year for reflections: blurred mips stand in for rough water
function yearTexture(txt) {
  const w = 1024, hh = 512, c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, w, hh); x.fillStyle = '#fff'; const k = w / 4;      // 4 x 2 units, base at the middle row
  [...txt].forEach((ch, i) => { for (const s of shapes(ch)) { x.beginPath(); const run = P => P.forEach((p, j) => x[j ? 'lineTo' : 'moveTo'](w / 2 + (p.x + X0(i)) * k, hh * .75 - p.y * k)); run(s.getPoints()); x.closePath(); s.holes.forEach(q => { run(q.getPoints()); x.closePath(); }); x.fill('evenodd'); } });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; return t;
}
const LIFE = `
  // how lit a point is: q — position in the year, a — seconds since the arrow went through
  uniform float uAge,uDie;
  float lit(vec2 q){ float a=uAge-abs(q.x)*.34; if(uDie>.5) return 1.-smoothstep(.0,.55,a); return a<0.?0.:smoothstep(0.,.16,a)*(1.+1.3*exp(-a*3.2)); }`;
const PLACE = { // s — metres from the hover point, size — height in metres
  old: { txt: '2026', s: -118, size: 16, die: 1 },
  now: { txt: '2027', s: 300, size: 10.2, die: 0 },
};
export const SPOT = {};
export function spot(path, id) { if (SPOT[id]) return SPOT[id]; const p = PLACE[id], f = frameAt(path, path.s0 + p.s), T0 = new THREE.Vector3(f.T.x, 0, f.T.z).normalize(); return SPOT[id] = { ...p, C: new THREE.Vector3(f.P.x, 0, f.P.z), T: T0 }; }

export class NewYear {
  constructor({ U, coast, shot, path }) {
    this.U = U; this.shot = shot; this.years = []; this.flash = V(new THREE.Vector3());
    for (const id of ['old', 'now']) {
      const s = spot(path, id), eye = id === 'old' ? new THREE.Vector3(4, 0, 17) : s.C.clone().addScaledVector(s.T, -46), z = eye.clone().sub(s.C).setY(0).normalize(), x = new THREE.Vector3(0, 1, 0).cross(z).normalize();   // face the lens
      let lo = 1e9; for (let i = -4; i <= 4; i++) { const q = s.C.clone().addScaledVector(x, i / 4 * WIDTH / 2 * s.size); lo = Math.min(lo, path.ground ? path.ground(q.x, q.z) : 0); }
      const base = id === 'now' ? SEA - .1 : lo + 1.2, m = new THREE.Matrix4().makeBasis(x, new THREE.Vector3(0, 1, 0), z).scale(new THREE.Vector3(s.size, s.size, s.size)).setPosition(s.C.x, base, s.C.z);
      this.hit = this.hit || {}; { let t = 0; const d = path.s0 + s.s; while (t < shot.dur && shot.s(t) < d) t += 1 / 240; this.hit[id] = t; }
      const uni = { ...U, uAge: V(-1), uDie: V(s.die), uM: V(m), uMi: V(m.clone().invert()), uYear: V(yearTexture(s.txt)), uZn: V(z), uC: V(new THREE.Vector3(s.C.x, base, s.C.z)), uSize: V(s.size), uLC: V(id === 'old' ? new THREE.Vector3(1.15, 2.05, 3.5) : new THREE.Vector3(6.2, 3.05, .74)), uFl: this.flash, uX: V(x) };
      const mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, side: THREE.DoubleSide,
        vertexShader: HEAD + `in vec3 position,normal; out vec3 vP,vQ,vL; uniform mat4 uM,viewMatrix,projectionMatrix; void main(){ vec4 w=uM*vec4(position,1.); vP=w.xyz; vQ=position; vL=normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: HEAD + NOISE + ENV + LIFE + `in vec3 vP,vQ,vL; out vec4 o; uniform vec3 cameraPosition,uZn,uX,uLC;
          void main(){ float a=uAge-abs(vQ.x)*.34, on=lit(vQ.xy); vec3 n=normalize(vL); float face=smoothstep(.55,.95,abs(n.z));
            float g=fbm(vQ.xy*vec2(7.,9.)+vec2(3.,uDie),0,4,5)*.5+.5, cut=a*1.25-.12+vQ.y*.10, hot=0.;
            if(uDie>.5&&a>0.){ if(g<cut) discard; hot=smoothstep(.10,.0,g-cut); }
            vec3 N=uX*n.x+vec3(0,1,0)*n.y+uZn*n.z; vec3 stone=vec3(.030,.034,.040)*(.6+.6*g)+envAt(normalize(reflect(normalize(vP-cameraPosition),N)*vec3(1,1,1)+vec3(0,.05,0)),4.)*.10;
            vec3 lamp=uLC*mix(.24,1.,face); vec3 c=stone+lamp*on+vec3(6.,2.6,.8)*hot*.9;
            vec3 r=vP-cameraPosition; float d=length(r); o=enc(air(c,cameraPosition,vP,d,r/d)); }` });
      const mesh = new THREE.Mesh(yearGeometry(s.txt), mat); mesh.frustumCulled = false; mesh.renderOrder = 1; coast.world.add(mesh);
      // light on sand and the picture in the water, one full-screen pass over what the scene depth says is ground
      const fs = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: uni, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
        vertexShader: `precision highp float; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`,
        fragmentShader: HEAD + NOISE + LIFE + `uniform sampler2D uDepth,uYear; uniform mat4 uInvVP,uMi; uniform vec3 uCam,uZn,uC,uX,uLC,uFl; uniform vec2 uRes; uniform float uSize,uW2; out vec4 o;
          void main(){ float z=texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).x; if(z>=.99999) discard; vec4 q=uInvVP*vec4(gl_FragCoord.xy/uRes*2.-1.,z*2.-1.,1.); vec3 p=q.xyz/q.w; float d=length(p.xz-uC.xz); if(d>uSize*9.||p.y>uC.y+uSize*.35) discard;
            float pw=uDie>.5?lit(vec2(.6,.5)):lit(vec2(.6,.5)); vec3 l=(uMi*vec4(p,1.)).xyz; float ex=max(abs(l.x)-1.5,0.), r2=ex*ex+l.z*l.z;
            vec3 c=uLC*pw*.030*exp(-sqrt(r2)*.9)/(.35+r2*1.6)*(.65+.35*fbm(p.xz*1.7,0,3,9))*(1.-smoothstep(0.,uSize*.3,p.y-uC.y));
            float wet=1.-smoothstep(.25,1.3,p.y-(-3.)); vec3 v=normalize(p-uCam); float side=dot(uCam-uC,uZn);
            if(wet>0.&&uDie<.5&&dot(p-uC,uZn)>0.){ vec3 sum=vec3(0); float dist=length(p-uCam);
              for(int i=0;i<6;i++){ float f=float(i); vec2 w=p.xz*vec2(.55,.55); float n1=fbm(w*.8+vec2(uW2*.22,f*.31),0,3,21), n2=fbm(w*2.3-vec2(uW2*.4,f*.17),0,2,33);
                vec3 N=normalize(vec3((n1*.035+n2*.02)*1.0,1.,(n1*.10+n2*.06)+(f-2.5)*.018)); N=normalize(vec3(0,N.y,0)+uX*N.x+uZn*N.z); vec3 r=reflect(v,N); r.y=abs(r.y);
                float k=dot(uC-p,uZn)/dot(r,uZn); if(k<=0.) continue; vec3 hq=(uMi*vec4(p+r*k,1.)).xyz; vec2 uv=vec2(hq.x*.25+.5,hq.y*.5+.25); if(uv.x<0.||uv.x>1.||uv.y<.25||uv.y>1.) continue;
                float px=textureLod(uYear,uv,2.+min(k/uSize*.5,2.5)).x; sum+=px*lit(hq.xy); }
              float fr=.10+.90*pow(1.-clamp(-v.y,0.,1.),4.); c+=(uLC*.42)*sum/6.*fr*wet; }
            if(uDie<.5){ vec3 v2=normalize(p-uCam); float g2=.35+.65*fbm(p.xz*vec2(.9,.35)+uW2*.3,0,3,41); c+=uFl*wet*(.010+.10*pow(1.-clamp(-v2.y,0.,1.),5.))*g2; } o=vec4(c,0.); }` });
      const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(9), 3)), fs); quad.frustumCulled = false; quad.renderOrder = -5; coast.trail.add(quad);
      this.years.push({ id, uni, mesh, quad });
    }
    this.sparks(coast); 
  }
  // embers of the old year and fireworks over the sea: every point is a closed formula of time, so any frame can be drawn on its own
  sparks(coast) {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20270101), old = this.years[0].uni, now = this.years[1].uni, P = [], Vv = [], C = [], K = [];
    const sizeO = old.uSize.value, xo = old.uX.value, co = old.uC.value, so = SPOT.old, t0 = this.hit.old, TAIL = 5;
    for (let i = 0; i < 5200; i++) { const d = Math.floor(rnd() * 4), lx = X0(d) + rnd() * W, ly = rnd(), p = co.clone().addScaledVector(xo, lx * sizeO); p.y += ly * sizeO; const born = t0 + Math.abs(lx) * .34 + .1 + rnd() * .5, v = so.T.clone().multiplyScalar(9 + rnd() * 22).addScaledVector(xo, (rnd() - .5) * 10); v.y = 1 + rnd() * 9;
      P.push(p.x, p.y, p.z); Vv.push(v.x, v.y, v.z); C.push(5, 2.3 + rnd(), .8, .11 + rnd() * .12); K.push(born, 1.1 + rnd() * 1.5, 1.1, 0); }
    // [seconds after 2027 lights up, across in metres, height, metres behind the year, radius, colour]
    const G = [8, 4.1, 1.0], S = [5.5, 6, 6.8], RD = [8.5, 1.5, .9], BL = [1.2, 3.6, 8.5], VI = [5.4, 1.7, 8], TE = [.9, 6.4, 4.6];
    const F = [[.18, -24, 58, 85, 34, G], [.32, 24, 62, 90, 34, G], [.85, 0, 86, 110, 50, S], [1.25, -36, 70, 105, 36, RD], [1.5, 36, 72, 100, 38, BL], [2.0, -12, 58, 85, 30, TE], [2.25, 20, 90, 118, 44, G], [2.7, -32, 86, 112, 42, VI], [3.0, 38, 58, 90, 32, RD], [3.35, 2, 68, 95, 40, G], [3.75, -38, 60, 92, 34, BL], [4.0, 30, 84, 112, 44, S], [4.35, -10, 88, 110, 52, G], [4.6, 34, 62, 92, 36, VI], [4.8, -34, 66, 95, 38, G]];
    this.fires = F.map(f => ({ t: this.hit.now + f[0], c: f[5] }));
    const T = SPOT.now.T, X = now.uX.value, D = SPOT.now.C; 
    F.forEach(([a, x, y, z, r, col], fi) => { const c = D.clone().addScaledVector(X, x).addScaledVector(T, z); c.y = SEA + y; const born = this.hit.now + a;
      for (let i = 0; i < 230; i++) { const u = 1 - 2 * (i + .5) / 230, ph = i * 2.399963 + fi, q = Math.sqrt(1 - u * u), sp = r * 1.7 * (fi % 3 === 2 ? .35 + .68 * Math.sqrt(rnd()) : .88 + .16 * rnd()), life = 1.7 + rnd() * 1.1, b = .75 + rnd() * .5; for (let j = 0; j < 14; j++) { P.push(c.x, c.y, c.z); Vv.push(Math.cos(ph) * q * sp, u * sp, Math.sin(ph) * q * sp); C.push(col[0] * b, col[1] * b, col[2] * b, .52 * (1 - j / 18)); K.push(born, life, 1.7, j * .026); } }
      for (let j = 0; j < 26; j++) { P.push(c.x, c.y, c.z); Vv.push(0, -1, 0); C.push(4, 3, 2, .45 * (1 - j / 30)); K.push(born, -.75, y, j * .012); } });      // rising shell
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(Vv, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4));
    this.uT = V(0); const make = mir => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...this.U, uT: this.uT, uMir: V(mir) }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: HEAD + `in vec3 position,aV; in vec4 aC,aK; out vec4 vC; out float vM; uniform mat4 viewMatrix,projectionMatrix; uniform vec2 uRes; uniform float uT,uMir,uW2;
        void main(){ float a=uT-aK.x-aK.w, L=aK.y; vec3 p=position; float f=0.; vC=vec4(0); vM=0.; gl_Position=vec4(2,2,2,1); gl_PointSize=1.;
          if(L<0.){ if(uMir>.5) return; float u=1.+a/-L; if(u<0.||u>1.) return; p.y-=aK.z*(1.-u)*(1.-u)*.92; f=.30*(1.-u*.7); }
          else { if(a<0.||a>L) return; float k=aK.z; p+=aV*(1.-exp(-k*a))/k; p.y-=2.6*a*a; float u=a/L; f=(1.-u*u)*(1.+2.*exp(-a*7.)); f*=.75+.25*sin(a*41.+position.x*9.+aV.x*7.); }
          if(uMir>.5){ p.y=-6.-p.y; float j=fract(sin(dot(aV,vec3(12.98,78.23,37.7))+aK.w*91.)*43758.5)-.5; p.y+=j*26.; p.x+=sin(p.y*.35+uW2*2.+aV.y)*2.2; f*=.0065*smoothstep(0.,.7,a); }
          else if(p.y<-3.) return;
          vec4 q=projectionMatrix*viewMatrix*vec4(p,1.); float s=aC.w*uRes.y*projectionMatrix[1][1]/q.w*(uMir>.5?4.5:1.); if(q.w<.5) return; float mn=1.6*uRes.y/1920.; f*=min(1.,s/mn*s/mn); vC=vec4(aC.rgb*f,1.); gl_PointSize=clamp(s,mn,60.); gl_Position=q; }`,
      fragmentShader: HEAD + `in vec4 vC; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP; uniform vec2 uRes; uniform float uMir;
        void main(){ float z=texelFetch(uDepth,ivec2(gl_FragCoord.xy),0).x; if(uMir>.5){ if(z>=.99999) discard; vec4 q=uInvVP*vec4(gl_FragCoord.xy/uRes*2.-1.,z*2.-1.,1.); if(q.y/q.w>-2.2) discard; } else if(gl_FragCoord.z>z) discard;
          vec2 d=gl_PointCoord*2.-1.; float r=dot(d,d); if(r>1.) discard; o=vec4(vC.rgb*(1.-r)*(1.-r)*1.5,0.); }` });
    for (const m of [0, 1]) { const pt = new THREE.Points(g, make(m)); pt.frustumCulled = false; pt.renderOrder = -4 + m; coast.trail.add(pt); }
    // fireworks also brush the clouds and water with light through the scene's own halo-free pass: kept subtle on purpose
  }
  frame(t) { this.uT.value = t; { const f = this.flash.value.set(0, 0, 0); for (const b of this.fires) { const a = t - b.t; if (a > 0 && a < 2) { const k = Math.exp(-a * 2.6) * Math.min(a / .04, 1); f.x += b.c[0] * k; f.y += b.c[1] * k; f.z += b.c[2] * k; } } } for (const y of this.years) { const a = t - this.hit[y.id]; y.uni.uAge.value = a; const show = y.id === 'old' ? a < 2.2 : t > 12; y.mesh.visible = show; y.quad.visible = show && (y.id === 'old' ? a < 1.4 : a > 0); } }
}
