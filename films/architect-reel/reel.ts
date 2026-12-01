// Reel: "17 free tools తో మీ Claude ని full architecture studio గా మార్చొచ్చు".
// The studio scene is drawn by the Cel Stand engine; the wall screen shows code-drawn
// illustrations of each tool (not the tools' real interfaces). window.__seek(t) draws frame t.

import { renderFrame } from '../../components/celstand/renderer';
import { Scene } from '../../components/celstand/types';
import { decodeAudio, getImage, loadImage } from '../../components/celstand/assets';
import { DURATION, LINES, SCREEN, line, studioScene } from './scene';

const W = 1080, H = 1920;
const ORANGE = '#D97757', ORANGE2 = '#F2A07A', INK = '#1d1a18', CREAM = '#FFF8F0', GREEN = '#2f5d4a';
const BLUE = '#7fc4ff', BLUE2 = '#3d8fe0', GRID = 'rgba(127,196,255,0.10)';
const TEL = '"Baloo Tammudu 2", "Noto Sans Telugu", "Inter", sans-serif';
const CAPTION_Y = 1540;

const cl = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const prog = (t: number, a: number, b: number) => cl((t - a) / (b - a));
const eo = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const eio = (x: number) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const backOut = (x: number) => { const c = 1.7; x = cl(x) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const cv = document.getElementById('cv') as HTMLCanvasElement;
const ov = document.getElementById('ov') as HTMLCanvasElement;
const g = cv.getContext('2d')!;
const o = ov.getContext('2d')!;
const base = studioScene();
const claudeIcon = new URL('../celstand-reel/assets/claude_happy_open.webp', import.meta.url).href;

// ------------------------------------------------------------------ drawing helpers
function rr(x: number, y: number, w: number, h: number, r: number, ctx = o) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
const isLatin = (w: string) => /[A-Za-z0-9"“”]/.test(w);
function rich(text: string, x: number, y: number, size: number, fg: string, accent: string, weight = 800, stroke = 0, align: 'center' | 'left' = 'center') {
  o.font = `${weight} ${size}px ${TEL}`;
  const words = text.split(' '), sp = o.measureText(' ').width, ws = words.map(w => o.measureText(w).width);
  const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let cx = align === 'center' ? x - total / 2 : x;
  o.textAlign = 'left'; o.textBaseline = 'middle';
  words.forEach((w, i) => {
    if (stroke) { o.lineJoin = 'round'; o.lineWidth = stroke; o.strokeStyle = 'rgba(24,14,10,0.92)'; o.strokeText(w, cx, y); }
    o.fillStyle = isLatin(w) ? accent : fg; o.fillText(w, cx, y); cx += ws[i] + sp;
  });
  return total;
}
function txt(s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left') {
  o.font = font; o.fillStyle = color; o.textAlign = align; o.textBaseline = 'middle'; o.fillText(s, x, y);
}
function chip(label: string, x: number, y: number, k: number, bg = ORANGE, fg = '#fff', size = 30) {
  if (k <= 0) return;
  o.save(); o.globalAlpha = cl(k); o.translate(x, y); o.scale(backOut(k), backOut(k));
  o.font = `800 ${size}px Inter, ${TEL}`; const w = o.measureText(label).width + size * 1.2;
  rr(-w / 2, -size * 0.85, w, size * 1.7, size * 0.85); o.fillStyle = bg; o.fill();
  txt(label, 0, 2, `800 ${size}px Inter, ${TEL}`, fg, 'center');
  o.restore();
}
function line2(x1: number, y1: number, x2: number, y2: number, k: number) {
  o.beginPath(); o.moveTo(x1, y1); o.lineTo(lerp(x1, x2, k), lerp(y1, y2, k)); o.stroke();
}

// isometric projection inside the screen
const ISO = { c: Math.cos(Math.PI / 6), s: Math.sin(Math.PI / 6) };
function iso(ox: number, oy: number, sc: number, x: number, y: number, z: number) {
  return [ox + (x - y) * ISO.c * sc, oy + (x + y) * ISO.s * sc - z * sc] as const;
}
function face(pts: readonly (readonly [number, number])[], fill: string, stroke = 'rgba(20,30,40,0.55)') {
  o.beginPath(); pts.forEach(([x, y], i) => (i ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath();
  o.fillStyle = fill; o.fill(); o.lineWidth = 2; o.strokeStyle = stroke; o.stroke();
}
/** A clay-coloured isometric box (x,y on the ground, w×d footprint, h tall). */
function box(ox: number, oy: number, sc: number, x: number, y: number, w: number, d: number, h: number, col: [string, string, string], z0 = 0) {
  const P = (a: number, b: number, c: number) => iso(ox, oy, sc, a, b, c + z0);
  face([P(x + w, y, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x + w, y, h)], col[1]);   // right
  face([P(x, y + d, 0), P(x + w, y + d, 0), P(x + w, y + d, h), P(x, y + d, h)], col[2]);   // front
  face([P(x, y, h), P(x + w, y, h), P(x + w, y + d, h), P(x, y + d, h)], col[0]);           // top
}
function roof(ox: number, oy: number, sc: number, x: number, y: number, w: number, d: number, z: number, rh: number) {
  const P = (a: number, b: number, c: number) => iso(ox, oy, sc, a, b, c);
  face([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh), P(x, y + d / 2, z + rh)], '#d9644a');
  face([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d / 2, z + rh)], '#b8503a');
}
function house(ox: number, oy: number, sc: number, grow: number, floors = 1, floor2 = 0) {
  const P = (a: number, b: number, c: number) => iso(ox, oy, sc, a, b, c);
  const h1 = 60 * eo(grow);
  const walls: [string, string, string] = ['#f4efe6', '#d9cfc0', '#ebe3d6'];
  box(ox, oy, sc, 0, 0, 120, 90, h1, walls);
  if (grow < 0.98) return;
  face([P(50, 90, 0), P(68, 90, 0), P(68, 90, 32), P(50, 90, 32)], '#8a5a3a');
  face([P(14, 90, 22), P(36, 90, 22), P(36, 90, 40), P(14, 90, 40)], '#9fd0f2');
  face([P(84, 90, 22), P(106, 90, 22), P(106, 90, 40), P(84, 90, 40)], '#9fd0f2');
  if (floors > 1 && floor2 > 0) {
    const h2 = 48 * eo(floor2);
    box(ox, oy, sc, 0, 0, 120, 68, h2, walls, 60);
    if (floor2 > 0.95) {
      face([P(20, 68, 78), P(48, 68, 78), P(48, 68, 96), P(20, 68, 96)], '#9fd0f2');
      face([P(72, 68, 78), P(100, 68, 78), P(100, 68, 96), P(72, 68, 96)], '#9fd0f2');
      o.strokeStyle = '#3a332d'; o.lineWidth = 3;
      for (let i = 0; i <= 8; i++) { const [x1, y1] = P(10 + i * 12.5, 88, 60), [x2, y2] = P(10 + i * 12.5, 88, 72); o.beginPath(); o.moveTo(x1, y1); o.lineTo(x2, y2); o.stroke(); }
      const [x1, y1] = P(10, 88, 72), [x2, y2] = P(110, 88, 72); o.beginPath(); o.moveTo(x1, y1); o.lineTo(x2, y2); o.stroke();
      roof(ox, oy, sc, 0, 0, 120, 68, 60 + h2, 30);
    }
  } else roof(ox, oy, sc, 0, 0, 120, 90, h1, 36 * eo(prog(grow, 0.7, 1)));
}

// ------------------------------------------------------------------ the screen
const S = SCREEN;
function screenBg(alpha = 1) {
  o.save(); rr(S.x, S.y, S.w, S.h, 22); o.clip();
  o.globalAlpha = alpha;
  const gr = o.createLinearGradient(0, S.y, 0, S.y + S.h); gr.addColorStop(0, '#16202b'); gr.addColorStop(1, '#0f151c');
  o.fillStyle = gr; o.fillRect(S.x, S.y, S.w, S.h);
  o.strokeStyle = GRID; o.lineWidth = 1;
  for (let x = S.x; x < S.x + S.w; x += 32) { o.beginPath(); o.moveTo(x, S.y); o.lineTo(x, S.y + S.h); o.stroke(); }
  for (let y = S.y; y < S.y + S.h; y += 32) { o.beginPath(); o.moveTo(S.x, y); o.lineTo(S.x + S.w, y); o.stroke(); }
  o.restore();
}
function header(dept: string, tool: string, sub: string, age: number) {
  chip(dept, S.x + 40 + 110, S.y + 50, eo(age / 0.3), 'rgba(255,255,255,0.12)', '#fff', 26);
  if (tool) {
    const k = eo((age - 0.2) / 0.3);
    o.save(); o.globalAlpha = k;
    txt(tool, S.x + S.w - 40, S.y + 50, `900 40px Inter, sans-serif`, ORANGE2, 'right');
    rich(sub, S.x + S.w / 2, S.y + S.h - 46, 34, '#e8f2fb', BLUE, 700);
    o.restore();
  }
  txt('illustration', S.x + S.w - 22, S.y + S.h - 16, '600 15px Inter, sans-serif', 'rgba(255,255,255,0.35)', 'right');
}

// D0: studio title + pipeline
function dTitle(t: number) {
  const a = line('a01').start;
  const k = eo((t - a - 1.1) / 0.4);
  o.save(); o.globalAlpha = k;
  txt('17', S.x + S.w / 2, S.y + 150, `900 150px Inter, sans-serif`, ORANGE2, 'center');
  txt('FREE TOOLS', S.x + S.w / 2, S.y + 250, `900 54px Inter, sans-serif`, '#fff', 'center');
  txt('↓', S.x + S.w / 2, S.y + 315, `900 44px Inter, sans-serif`, BLUE, 'center');
  rich('Architecture Studio', S.x + S.w / 2, S.y + 385, 66, '#fff', '#fff', 800);
  rich('inside Claude', S.x + S.w / 2, S.y + 455, 44, BLUE, ORANGE2, 700);
  o.restore();
  const depts = [['📷', 'Survey'], ['📐', 'Drafting'], ['🧊', '3D / BIM'], ['🌍', 'Site']];
  const c3 = line('c03');
  depts.forEach(([ic, name], i) => {
    const appear = a + 2.2 + i * 0.25;
    const kk = eo((t - appear) / 0.3);
    if (kk <= 0) return;
    const x = S.x + 125 + i * 220, y = S.y + 590;
    // light each department in turn while Claude names the pipeline
    const lit = t >= c3.start && t < c3.start + c3.dur && Math.floor(prog(t, c3.start + 0.8, c3.start + c3.dur - 1.6) * 4) === i;
    o.save(); o.globalAlpha = kk; o.translate(x, y); o.scale(backOut(kk) * (lit ? 1.12 : 1), backOut(kk) * (lit ? 1.12 : 1));
    rr(-95, -70, 190, 140, 26); o.fillStyle = lit ? ORANGE : 'rgba(255,255,255,0.10)'; o.fill();
    txt(ic, 0, -18, `48px "Noto Color Emoji", sans-serif`, '#fff', 'center');
    txt(name, 0, 38, `800 26px Inter, sans-serif`, '#fff', 'center');
    o.restore();
    if (i < 3) { o.strokeStyle = 'rgba(127,196,255,0.6)'; o.lineWidth = 4; line2(x + 98, y, x + 122, y, kk); }
  });
  txt('illustration', S.x + S.w - 22, S.y + S.h - 16, '600 15px Inter, sans-serif', 'rgba(255,255,255,0.35)', 'right');
}

// D1: listing photo → 3D house you can walk through
function dOpenHouse(t: number) {
  const L = line('c04'); const a = L.start;
  header('📷 Survey', 'OpenHouse 3D', 'Listing photo → 3D walkthrough', t - a);
  const p = prog(t, a + 1.3, a + L.dur);
  // the "photo"
  const k1 = eo(prog(t, a + 1.0, a + 1.5));
  o.save(); o.globalAlpha = k1; o.translate(S.x + 210, S.y + 360); o.rotate(-0.06);
  rr(-140, -120, 280, 250, 10); o.fillStyle = '#fff'; o.fill();
  const sky = o.createLinearGradient(0, -105, 0, 60); sky.addColorStop(0, '#8cc9f2'); sky.addColorStop(1, '#e8f4fb');
  o.fillStyle = sky; o.fillRect(-126, -106, 252, 190);
  o.fillStyle = '#7fb069'; o.fillRect(-126, 50, 252, 34);
  o.fillStyle = '#f1e8da'; o.fillRect(-70, -10, 140, 64);
  o.beginPath(); o.moveTo(-82, -10); o.lineTo(0, -70); o.lineTo(82, -10); o.closePath(); o.fillStyle = '#d9644a'; o.fill();
  o.fillStyle = '#8a5a3a'; o.fillRect(-12, 18, 24, 36);
  o.fillStyle = '#9fd0f2'; o.fillRect(-56, 6, 30, 22); o.fillRect(26, 6, 30, 22);
  txt('LISTING PHOTO', 0, 106, '800 20px Inter, sans-serif', '#555', 'center');
  o.restore();
  // arrow
  o.strokeStyle = BLUE; o.lineWidth = 6; line2(S.x + 380, S.y + 360, S.x + 470, S.y + 360, eo(prog(t, a + 1.5, a + 2.0)));
  // the 3D house rising, then the camera walks in
  const grow = prog(t, a + 1.9, a + 3.6);
  const walk = eio(prog(t, a + 4.6, a + L.dur - 0.1));
  o.save(); rr(S.x, S.y, S.w, S.h, 22); o.clip();
  const ox = S.x + 690, oy = S.y + 300;
  o.translate(ox, oy + 80); o.scale(1 + walk * 2.4, 1 + walk * 2.4); o.translate(-ox - walk * 18, -oy - 80 - walk * 30);
  if (grow > 0) house(ox, oy, 1.9, grow);
  o.restore();
  if (walk > 0.15) chip('▶ walkthrough', S.x + S.w - 170, S.y + 130, eo((walk - 0.15) / 0.2), BLUE2, '#fff', 26);
}

// D2: phone video → walls, doors, windows labelled
function dSpatial(t: number) {
  const L = line('c05'); const a = L.start;
  header('📷 Survey', 'SpatialLM', 'Phone video → walls, doors, windows', t - a);
  const cx = S.x + S.w / 2, cy = S.y + 360;
  // one-point-perspective room
  const bw = 360, bh = 230; const bx = cx - bw / 2, by = cy - bh / 2 - 20;
  const R = { tl: [S.x + 60, S.y + 110], tr: [S.x + S.w - 60, S.y + 110], bl: [S.x + 60, S.y + S.h - 110], br: [S.x + S.w - 60, S.y + S.h - 110] };
  o.save(); o.globalAlpha = eo(prog(t, a, a + 0.4));
  face([R.tl as any, [bx, by], [bx, by + bh], R.bl as any], '#cbb79c', 'rgba(0,0,0,0)');
  face([[bx + bw, by], R.tr as any, R.br as any, [bx + bw, by + bh]], '#c2ad90', 'rgba(0,0,0,0)');
  face([[bx, by + bh], [bx + bw, by + bh], R.br as any, R.bl as any], '#a77c55', 'rgba(0,0,0,0)');
  face([R.tl as any, R.tr as any, [bx + bw, by], [bx, by]], '#e8dcc9', 'rgba(0,0,0,0)');
  face([[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]], '#ddcdb4', 'rgba(0,0,0,0)');
  // door (right wall) + window (back wall) + sofa
  face([[bx + bw + 60, by + 60], [bx + bw + 150, by + 30], [bx + bw + 150, by + bh + 120], [bx + bw + 60, by + bh + 30]], '#8a5a3a', 'rgba(0,0,0,0)');
  o.fillStyle = '#9fd0f2'; o.fillRect(bx + 60, by + 40, 150, 100);
  o.fillStyle = '#5f7e9a'; rr(bx + 40, by + bh - 70, 260, 90, 18); o.fill();
  o.restore();
  // scan sweep
  const sweep = prog(t, a + 0.4, a + 1.6);
  if (sweep > 0 && sweep < 1) { const x = S.x + sweep * S.w; o.fillStyle = 'rgba(127,196,255,0.35)'; o.fillRect(x - 6, S.y + 80, 12, S.h - 160); }
  const tags: [string, number, number[][]][] = [
    ['wall', a + 1.7, [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]]],
    ['window', a + 2.2, [[bx + 60, by + 40], [bx + 210, by + 40], [bx + 210, by + 140], [bx + 60, by + 140]]],
    ['door', a + 2.7, [[bx + bw + 60, by + 60], [bx + bw + 150, by + 30], [bx + bw + 150, by + bh + 120], [bx + bw + 60, by + bh + 30]]],
    ['sofa', a + 3.2, [[bx + 40, by + bh - 70], [bx + 300, by + bh - 70], [bx + 300, by + bh + 20], [bx + 40, by + bh + 20]]],
  ];
  const cols = ['#ffd166', '#7fc4ff', '#ff8fa3', '#9be37a'];
  tags.forEach(([name, at, pts], i) => {
    const k = eo((t - at) / 0.3); if (k <= 0) return;
    o.save(); o.globalAlpha = k; o.strokeStyle = cols[i]; o.lineWidth = 5; o.setLineDash([14, 8]);
    o.beginPath(); pts.forEach(([x, y], j) => (j ? o.lineTo(x, y) : o.moveTo(x, y))); o.closePath(); o.stroke(); o.setLineDash([]);
    chip(name, pts[0][0] + 50, pts[0][1] - 4, k, cols[i], INK, 24);
    o.restore();
  });
}

// D3: room photos → measured plan (Roomsmith)
function dRoomsmith(t: number, a: number, end: number) {
  header('📐 Drafting', 'Roomsmith', 'Room photos → measured plan', t - a);
  for (let i = 0; i < 3; i++) {
    const k = eo((t - a - 0.9 - i * 0.2) / 0.3); if (k <= 0) continue;
    o.save(); o.globalAlpha = k; o.translate(S.x + 120 + i * 40, S.y + 190 + i * 30); o.rotate(-0.12 + i * 0.1);
    rr(-80, -60, 160, 130, 8); o.fillStyle = '#fff'; o.fill();
    o.fillStyle = ['#d8c4a8', '#cdb89a', '#e0d0b8'][i]; o.fillRect(-70, -50, 140, 90);
    o.fillStyle = '#8a5a3a'; o.fillRect(-20 + i * 10, -20, 30, 60); o.fillStyle = '#9fd0f2'; o.fillRect(-60, -40, 36, 26);
    o.restore();
  }
  // the plan draws itself
  const p = prog(t, a + 1.6, end - 0.3);
  const ox = S.x + 380, oy = S.y + 130, u = 100;
  const walls: [number, number, number, number][] = [[0, 0, 5, 0], [5, 0, 5, 4], [5, 4, 0, 4], [0, 4, 0, 0], [3, 0, 3, 4], [0, 2.2, 3, 2.2]];
  o.strokeStyle = '#e8f2fb'; o.lineWidth = 8; o.lineCap = 'round';
  walls.forEach(([x1, y1, x2, y2], i) => {
    const k = cl(p * walls.length - i);
    if (k > 0) line2(ox + x1 * u, oy + y1 * u, ox + x2 * u, oy + y2 * u, k);
  });
  if (p > 0.7) {
    const k = eo((p - 0.7) / 0.3);
    o.save(); o.globalAlpha = k; o.strokeStyle = BLUE; o.lineWidth = 2; o.fillStyle = BLUE;
    o.beginPath(); o.moveTo(ox, oy - 30); o.lineTo(ox + 5 * u, oy - 30); o.stroke();
    txt('5.0 m', ox + 2.5 * u, oy - 50, '800 26px Inter, sans-serif', BLUE, 'center');
    o.beginPath(); o.moveTo(ox + 5 * u + 30, oy); o.lineTo(ox + 5 * u + 30, oy + 4 * u); o.stroke();
    txt('4.0 m', ox + 5 * u + 80, oy + 2 * u, '800 26px Inter, sans-serif', BLUE, 'center');
    txt('Living', ox + 1.5 * u, oy + 1.1 * u, '700 24px Inter, sans-serif', '#cfe3f5', 'center');
    txt('Bed', ox + 1.5 * u, oy + 3.1 * u, '700 24px Inter, sans-serif', '#cfe3f5', 'center');
    txt('Kitchen', ox + 4 * u, oy + 2 * u, '700 24px Inter, sans-serif', '#cfe3f5', 'center');
    o.restore();
  }
}

// D4: plan as code → dimensioned plan → 3D (ArchLang)
const CODE = ['plan "Home" {', '  room "Living"  4.2 x 3.6', '  room "Kitchen" 3.0 x 3.0', '  room "Bed"     3.6 x 3.4', '  door Living -> Kitchen', '}'];
function dArchLang(t: number, a: number, end: number) {
  header('📐 Drafting', 'ArchLang', 'Plan = code, dimensions తో', t - a);
  const p = prog(t, a + 0.2, end - 0.6);
  rr(S.x + 40, S.y + 100, 430, 380, 18); o.fillStyle = '#0b0f14'; o.fill();
  let budget = Math.floor(p * 150);
  CODE.forEach((l, i) => {
    const n = Math.max(0, Math.min(l.length, budget)); budget -= l.length;
    o.font = '600 24px "JetBrains Mono", monospace'; o.textAlign = 'left'; o.textBaseline = 'middle';
    o.fillStyle = /room|door|plan/.test(l) ? ORANGE2 : '#e6edf3';
    o.fillText(l.slice(0, n), S.x + 62, S.y + 150 + i * 52);
  });
  // rooms appear as their lines are typed
  const ox = S.x + 500, oy = S.y + 120, u = 54;
  const rooms: [string, number, number, number, number, number][] = [['Living', 0, 0, 4.2, 3.6, 1], ['Kitchen', 4.2, 0, 3.0 * 0.9, 3.0, 2], ['Bed', 0, 3.6, 3.6, 3.4 * 0.7, 3]];
  const typed = CODE.slice(0, CODE.length).reduce((acc, l, i) => { acc.push(acc[i] + l.length); return acc; }, [0]);
  rooms.forEach(([name, x, y, w, h, line], i) => {
    const k = eo((p * 150 - typed[line]) / 20); if (k <= 0) return;
    o.save(); o.globalAlpha = k;
    rr(ox + x * u, oy + y * u, w * u, h * u, 4); o.fillStyle = ['rgba(127,196,255,0.18)', 'rgba(242,160,122,0.2)', 'rgba(155,227,122,0.18)'][i]; o.fill();
    o.strokeStyle = '#e8f2fb'; o.lineWidth = 5; o.stroke();
    txt(name, ox + (x + w / 2) * u, oy + (y + h / 2) * u - 10, '800 22px Inter, sans-serif', '#fff', 'center');
    txt(`${w.toFixed(1)}×${h.toFixed(1)}`, ox + (x + w / 2) * u, oy + (y + h / 2) * u + 18, '600 18px Inter, sans-serif', BLUE, 'center');
    o.restore();
  });
}

// D5 (question): your software?
function dSoftwareQ(t: number) {
  const L = line('a08'); const a = L.start;
  screenBg();
  ['Revit', 'SketchUp', 'AutoCAD'].forEach((s, i) => chip(s, S.x + 200 + i * 255, S.y + 330, eo((t - a - 0.2 - i * 0.35) / 0.3), 'rgba(255,255,255,0.14)', '#fff', 40));
  const k = eo((t - a - 1.3) / 0.3);
  o.save(); o.globalAlpha = k; txt('?', S.x + S.w / 2, S.y + 520, '900 140px Inter, sans-serif', ORANGE2, 'center'); o.restore();
  txt('illustration', S.x + S.w - 22, S.y + S.h - 16, '600 15px Inter, sans-serif', 'rgba(255,255,255,0.35)', 'right');
}

// D6: chat → your software (MCP), the house grows a 2nd floor
function dMcp(t: number, a: number, end: number) {
  header('🧊 3D / BIM', 'MCP tools', 'Chat లో చెప్తే, software చేస్తుంది', t - a);
  const cx = S.x + 260, cy = S.y + 360;
  const ic = getImage(claudeIcon);
  const k0 = eo((t - a - 0.2) / 0.4);
  const apps = ['Blender', 'SketchUp', 'AutoCAD', 'FreeCAD'];
  apps.forEach((s, i) => {
    const ang = -Math.PI * 0.75 + i * (Math.PI * 0.5);
    const x = cx + Math.cos(ang) * 190, y = cy + Math.sin(ang) * 190;
    const k = eo((t - a - 0.6 - i * 0.35) / 0.3);
    if (k > 0) {
      o.save(); o.globalAlpha = k; o.strokeStyle = 'rgba(127,196,255,0.5)'; o.lineWidth = 4; o.setLineDash([10, 8]); o.lineDashOffset = -t * 40;
      o.beginPath(); o.moveTo(cx, cy); o.lineTo(x, y); o.stroke(); o.setLineDash([]); o.restore();
      chip(s, x, y, k, 'rgba(255,255,255,0.16)', '#fff', 26);
    }
  });
  if (ic && k0 > 0) { o.save(); o.globalAlpha = k0; o.drawImage(ic, cx - 75, cy - 75, 150, 150); o.restore(); }
  chip('MCP', cx, cy + 105, eo((t - a - 0.4) / 0.3), BLUE2, '#fff', 22);
  // chat bubble + the model updating
  const kb = eo((t - a - 2.2) / 0.3);
  if (kb > 0) {
    o.save(); o.globalAlpha = kb;
    rr(S.x + 470, S.y + 100, 420, 96, 24); o.fillStyle = CREAM; o.fill();
    o.beginPath(); o.moveTo(S.x + 510, S.y + 194); o.lineTo(S.x + 540, S.y + 194); o.lineTo(S.x + 500, S.y + 222); o.closePath(); o.fill();
    rich('2nd floor + balcony add చేయి', S.x + 680, S.y + 150, 26, INK, ORANGE, 700);
    o.restore();
  }
  const f2 = prog(t, a + 3.2, a + 5.6);
  house(S.x + 700, S.y + 330, 1.6, 1, 2, f2);
}

// D7: BIM check (BIMwright / IFC-Lite)
function dBim(t: number, a: number) {
  header('🧊 3D / BIM', 'BIMwright · IFC-Lite', 'Revit model, .ifc files check', t - a);
  const items = [['Walls', '24'], ['Doors', '8'], ['Windows', '12'], ['Slabs', '3'], ['IFC check', '']];
  items.forEach(([n, c], i) => {
    const k = eo((t - a - 0.2 - i * 0.35) / 0.25); if (k <= 0) return;
    const y = S.y + 150 + i * 92;
    o.save(); o.globalAlpha = k;
    rr(S.x + 90, y - 34, 520, 68, 16); o.fillStyle = 'rgba(255,255,255,0.08)'; o.fill();
    txt(n, S.x + 120, y, '800 32px Inter, sans-serif', '#fff');
    if (c) txt(c, S.x + 520, y, '800 32px Inter, sans-serif', BLUE, 'right');
    txt('✓', S.x + 575, y, '900 36px Inter, sans-serif', '#7ed492', 'center');
    o.restore();
  });
  house(S.x + 760, S.y + 330, 1.25, 1, 2, 1);
}

// D8: site terrain (BlenderGIS) then sun path (Ladybug)
function dSite(t: number) {
  const L = line('c11'); const a = L.start, mid = a + L.dur * 0.55;
  header('🌍 Site', t < mid ? 'BlenderGIS' : 'Ladybug', t < mid ? 'Map → real site terrain' : 'Sun path · climate study', t - a);
  const cx = S.x + S.w / 2, cy = S.y + 400;
  // contour lines rising into terrain
  const p = prog(t, a + 0.6, a + 2.6);
  for (let i = 0; i < 7; i++) {
    const k = cl(p * 7 - i); if (k <= 0) continue;
    o.save(); o.globalAlpha = k; o.strokeStyle = `rgba(155,227,122,${0.35 + i * 0.08})`; o.lineWidth = 3;
    o.beginPath();
    for (let s = 0; s <= 64; s++) {
      const ang = (s / 64) * Math.PI * 2, r = (300 - i * 38) * (1 + 0.12 * Math.sin(ang * 3 + i));
      const x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.45 - i * 14 * eo(prog(t, a + 2.4, a + 3.2));
      s ? o.lineTo(x, y) : o.moveTo(x, y);
    }
    o.closePath(); o.stroke(); o.restore();
  }
  if (t > a + 2.8) house(cx - 30, cy - 120, 0.9, eo(prog(t, a + 2.8, a + 3.4)));
  if (t >= mid) {
    const k = eo((t - mid) / 0.4);
    o.save(); o.globalAlpha = k; o.strokeStyle = '#ffd166'; o.lineWidth = 4; o.setLineDash([12, 10]);
    o.beginPath(); o.ellipse(cx, cy - 60, 330, 240, 0, Math.PI, 2 * Math.PI); o.stroke(); o.setLineDash([]);
    const sp = prog(t, mid + 0.2, a + L.dur);
    const ang = Math.PI + sp * Math.PI, sx = cx + Math.cos(ang) * 330, sy = cy - 60 + Math.sin(ang) * 240;
    const gr = o.createRadialGradient(sx, sy, 0, sx, sy, 60); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.4, '#ffd166'); gr.addColorStop(1, 'rgba(255,209,102,0)');
    o.fillStyle = gr; o.beginPath(); o.arc(sx, sy, 60, 0, Math.PI * 2); o.fill();
    // the house's shadow swings opposite the sun
    const shx = -Math.cos(ang) * 120, shy = 40;
    o.fillStyle = 'rgba(0,0,0,0.35)'; o.beginPath(); o.ellipse(cx - 30 + shx * 0.6, cy - 60 + shy, 110, 34, 0, 0, Math.PI * 2); o.fill();
    o.restore();
  }
}

// D9: the question, D10: the answer, D11: call to action
function dBig(lines: [string, number, string?][], t: number, a: number) {
  screenBg();
  lines.forEach(([s, size, color], i) => {
    const k = eo((t - a - 0.1 - i * 0.35) / 0.3); if (k <= 0) return;
    o.save(); o.globalAlpha = k; o.translate(S.x + S.w / 2, S.y + 230 + i * 150); o.scale(backOut(k), backOut(k));
    rich(s, 0, 0, size, color ?? '#fff', ORANGE2, 800); o.restore();
  });
}

// ------------------------------------------------------------------ captions
function captionAt(t: number) {
  for (const l of LINES) {
    if (t < l.start || t > l.start + l.dur + 0.15) continue;
    const words = l.text.split(' '), chunks: string[] = [];
    for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3).join(' '));
    const lens = chunks.map(c => c.length), tot = lens.reduce((x, y) => x + y, 0);
    let acc = l.start;
    for (let i = 0; i < chunks.length; i++) {
      const d = (lens[i] / tot) * l.dur;
      if (t < acc + d || i === chunks.length - 1) return { text: chunks[i], age: t - acc, life: acc + d + 0.15 - t, who: l.who };
      acc += d;
    }
  }
  return null;
}
function drawCaption(t: number) {
  const c = captionAt(t); if (!c) return;
  const k = eo(c.age / 0.14) * (c.life < 0.1 ? cl(c.life / 0.1) : 1);
  const pop = 0.92 + 0.08 * backOut(c.age / 0.2);
  o.save(); o.globalAlpha = k; o.translate(540, CAPTION_Y); o.scale(pop, pop);
  let size = 66; o.font = `800 ${size}px ${TEL}`;
  const meas = () => c.text.split(' ').reduce((a, w) => a + o.measureText(w).width, 0) + o.measureText(' ').width * (c.text.split(' ').length - 1);
  while (meas() > 900 && size > 44) { size -= 2; o.font = `800 ${size}px ${TEL}`; }
  o.shadowColor = 'rgba(0,0,0,0.55)'; o.shadowBlur = 26; o.shadowOffsetY = 4;
  rich(c.text, 0, 0, size, '#fff', '#FFD166', 800, size * 0.2);
  o.shadowColor = 'transparent';
  rich(c.text, 0, 0, size, '#fff', '#FFD166', 800);
  const tag = c.who === 'ashok' ? 'Ashok' : 'Claude';
  o.font = '800 28px Inter, sans-serif'; const tw = o.measureText(tag).width + 30;
  rr(-tw / 2, -size * 0.95 - 30, tw, 40, 20); o.fillStyle = c.who === 'ashok' ? GREEN : ORANGE; o.fill();
  txt(tag, 0, -size * 0.95 - 10, '800 28px Inter, sans-serif', '#fff', 'center');
  o.restore();
}

// ------------------------------------------------------------------ frame
/** The hook: the studio builds itself around Ashok, piece by piece. */
function buildScene(t: number): Scene {
  const drop = (id: string, at: number, fromY: number) => {
    const L = base.layers.find(l => l.id === id)!;
    const k = backOut(prog(t, at, at + 0.55));
    return { ...L, y: L.y + (1 - k) * fromY, opacity: cl((t - at) / 0.15) * L.opacity } as any;
  };
  if (t > 2.6) return base;
  return {
    ...base,
    layers: base.layers.map(l => {
      if (l.id === 'board') return drop('board', 0.25, -1300);
      if (l.id === 'lamps') return drop('lamps', 0.55, -500);
      if (l.id === 'props') return drop('props', 0.85, -600);
      if (l.id === 'desk') return drop('desk', 1.1, 700);
      if (l.id === 'claude') return drop('claude', 1.5, -700);
      return l;
    }),
  };
}

function frame(t: number) {
  g.setTransform(1, 0, 0, 1, 0, 0); o.setTransform(1, 0, 0, 1, 0, 0);
  o.clearRect(0, 0, W, H);
  renderFrame(g, buildScene(t), t, {});
  // ---- the wall screen
  const c4 = line('c04'), c5 = line('c05'), c67 = line('c0607'), a8 = line('a08'), c910 = line('c0910'), c11 = line('c11'), a12 = line('a12'), c13 = line('c13'), a14 = line('a14');
  const split67 = c67.start + 4.95, split910 = c910.start + 7.9;
  if (t > 1.0) {
    screenBg(eo((t - 1.0) / 0.3));
    o.save(); rr(S.x, S.y, S.w, S.h, 22); o.clip();
    if (t < c4.start) dTitle(t);
    else if (t < c5.start) dOpenHouse(t);
    else if (t < c67.start) dSpatial(t);
    else if (t < split67) dRoomsmith(t, c67.start, split67);
    else if (t < a8.start) dArchLang(t, split67, a8.start);
    else if (t < c910.start) dSoftwareQ(t);
    else if (t < split910) dMcp(t, c910.start, split910);
    else if (t < c11.start) dBim(t, split910);
    else if (t < a12.start) dSite(t);
    else if (t < c13.start) dBig([['Architect', 92, '#fff'], ['అవసరం లేదా? 🤔', 80, '#fff']], t, a12.start);
    else if (t < a14.start) dBig([['Studio work → tools ✓', 58], ['Design → మీరు ✓', 72, '#FFD166']], t, c13.start);
    else dBig([['Comment 👇', 56], ['"ARCHITECT"', 96, ORANGE2], ['17 tools links → DM 📩', 48]], t, a14.start);
    o.restore();
  }
  drawCaption(t);
}

// ------------------------------------------------------------------ audio cues + boot
export const CUES = [
  ...base.audio.map(c => ({ file: c.src.split('/').pop()!, at: c.start, gain: 1 })),
  { file: 'sfx_whoosh.wav', at: 0.2, gain: 0.5 },
  { file: 'sfx_pop_lo.wav', at: 0.55, gain: 0.4 }, { file: 'sfx_pop_lo.wav', at: 0.85, gain: 0.4 }, { file: 'sfx_pop_lo.wav', at: 1.1, gain: 0.4 },
  { file: 'sfx_shimmer.wav', at: 1.5, gain: 0.45 },
  ...[0, 1, 2, 3].map(i => ({ file: 'sfx_pop.wav', at: line('a01').start + 2.2 + i * 0.25, gain: 0.35 })),
  ...['c04', 'c05', 'c0607', 'c0910', 'c11'].map(id => ({ file: 'sfx_whoosh.wav', at: line(id).start - 0.15, gain: 0.35 })),
  { file: 'sfx_typing.wav', at: line('c0607').start + 5.1, gain: 0.4 },
  { file: 'sfx_pop.wav', at: line('c13').start + 0.1, gain: 0.45 },
  { file: 'sfx_shimmer.wav', at: line('a14').start + 0.2, gain: 0.45 },
];

async function boot() {
  const srcs = base.layers.flatMap(l => l.kind === 'image' ? [l.src] : l.kind === 'character' ? l.poses.flatMap(p => [p.src, ...Object.values(p.variants ?? {})]) : []) as string[];
  await Promise.all([...srcs, claudeIcon].map(s => loadImage(s)));
  for (const c of base.audio) await decodeAudio(c.src);
  const allText = LINES.map(l => l.text).join(' ') + ' అవసరం లేదా మీరు చేయి';
  for (const fam of ['Baloo Tammudu 2', 'Noto Sans Telugu']) for (const wt of [600, 700, 800]) await document.fonts.load(`${wt} 60px "${fam}"`, allText).catch(() => null);
  await document.fonts.load('900 60px Inter'); await document.fonts.load('600 24px "JetBrains Mono"');
  await document.fonts.ready;
  Object.assign(window as any, { __duration: DURATION, __cues: CUES, __scene: base, __seek: (t: number) => { frame(t); return true; }, __ready: true });
  const q = new URLSearchParams(location.search);
  if (q.has('t')) frame(parseFloat(q.get('t')!));
  else if (!q.has('still')) { const t0 = performance.now(); const loop = () => { frame(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); }; loop(); }
}
boot();
