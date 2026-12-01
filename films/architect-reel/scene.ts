// "17 free tools → a full architecture studio inside Claude": the studio as a Cel Stand scene.
// Ashok's clay avatar and the Claude emoji (cels reused from the cel-stand reel), lip-synced to the VO.

import { CharacterLayer, FxLayer, ImageLayer, LOOKS, Scene, defaultRipple, defaultScroll } from '../../components/celstand/types';

const A = (f: string) => new URL(`./assets/${f}`, import.meta.url).href;
const C = (f: string) => new URL(`../celstand-reel/assets/${f}`, import.meta.url).href;
const AU = (f: string) => new URL(`./assets/audio/${f}`, import.meta.url).href;

type Who = 'ashok' | 'claude';
const RAW: { id: string; who: Who; dur: number; text: string }[] = [
  { id: 'a01', who: 'ashok', dur: 4.35, text: '17 free tools తో మీ Claude ని full architecture studio గా మార్చొచ్చు.' },
  { id: 'a02', who: 'ashok', dur: 2.041, text: 'Claude, మొత్తం studio నీ లోపలేనా?' },
  { id: 'c03', who: 'claude', dur: 7.278, text: 'అవును Ashok! Photo నుంచి plan, plan నుంచి 3D, 3D నుంచి BIM. ఒక్కో department ఒక tool.' },
  { id: 'c04', who: 'claude', dur: 6.887, text: 'Survey department: ఒక్క listing photo ఇస్తే, OpenHouse 3D దాన్ని walk చేయగలిగే 3D house గా మారుస్తుంది.' },
  { id: 'c05', who: 'claude', dur: 4.818, text: 'Phone తో room video తీస్తే, SpatialLM walls, doors, windows గుర్తిస్తుంది.' },
  { id: 'c0607', who: 'claude', dur: 7.746, text: 'Drafting department: room photos నుంచి measured plan కి Roomsmith. Dimensions తో plan ని code గా రాయడానికి ArchLang.' },
  { id: 'a08', who: 'ashok', dur: 2.287, text: 'మరి మా Revit, SketchUp, AutoCAD?' },
  { id: 'c0910', who: 'claude', dur: 10.558, text: '3D department: chat లో చెప్తే చాలు. Blender, SketchUp, AutoCAD, FreeCAD అన్నిటికీ MCP tools ఉన్నాయి. Revit, BIM కి BIMwright, IFC-Lite.' },
  { id: 'c11', who: 'claude', dur: 6.52, text: 'Site department: BlenderGIS map నుంచి terrain తెస్తుంది. Ladybug sun, climate study చేస్తుంది.' },
  { id: 'a12', who: 'ashok', dur: 1.606, text: 'అంటే architect అవసరం లేదా?' },
  { id: 'c13', who: 'claude', dur: 4.075, text: 'ఉంది! Studio tools చేస్తాయి. Design మాత్రం మీదే.' },
  { id: 'a14', who: 'ashok', dur: 4.947, text: '17 tools links కావాలంటే comment లో "ARCHITECT" అని రాయండి, మీ DM కి పంపిస్తా.' },
];

/** Lines laid end to end with a 0.3 s breath between them. */
export const LINES = (() => {
  let t = 0.3;
  return RAW.map(l => { const o = { ...l, start: t }; t += l.dur + 0.3; return o; });
})();
export const line = (id: string) => LINES.find(l => l.id === id)!;
export const DURATION = LINES[LINES.length - 1].start + LINES[LINES.length - 1].dur + 1.1;

/** Where the demo screen is on the wall (stage px). */
export const SCREEN = { x: 84, y: 254, w: 912, h: 712 };

export function studioScene(): Scene {
  const img = (id: string, name: string, src: string, extra: Partial<ImageLayer> = {}): ImageLayer => ({
    id, kind: 'image', name, src, visible: true, locked: true, opacity: 1,
    x: 540, y: 960, scale: 1, flip: false, parallax: 0.3,
    scroll: defaultScroll(), ripple: defaultRipple(), ...extra,
  });
  const pose = (id: string, name: string, base: string, v: Partial<Record<'closed' | 'half' | 'open' | 'blink', string>>) =>
    ({ id, name, src: C(base), variants: Object.fromEntries(Object.entries(v).map(([k, f]) => [k, C(f!)])) });

  const ashok: CharacterLayer = {
    id: 'ashok', kind: 'character', name: 'Ashok', visible: true, locked: false, opacity: 1,
    x: 330, y: 1500, scale: 0.74, flip: false, parallax: 1,
    poses: [
      pose('seated', 'Seated', 'ashok_seated_closed.webp', { closed: 'ashok_seated_closed.webp', half: 'ashok_seated_half.webp', open: 'ashok_seated_open.webp', blink: 'ashok_seated_blink.webp' }),
      pose('surprised', 'Surprised', 'ashok_surprised_closed.webp', { closed: 'ashok_surprised_closed.webp', half: 'ashok_surprised_half.webp', open: 'ashok_surprised_open.webp', blink: 'ashok_surprised_blink.webp' }),
    ],
    defaultPoseId: 'seated',
    poseCues: [
      { id: 'p1', t: line('a02').start, poseId: 'surprised' },
      { id: 'p2', t: line('c03').start + 0.4, poseId: 'seated' },
      { id: 'p3', t: line('a12').start, poseId: 'surprised' },
      { id: 'p4', t: line('c13').start + 0.6, poseId: 'seated' },
    ],
    mouths: [], autoBlink: true, jacketColor: '', jacketStrength: 0.9, jacketMode: 'tint', jacketHue: 0,
    idleBob: 2.5, idleSpeed: 0.22, faceBox: [445, 225, 300, 243],
  };
  const think = (id: string) => [{ id: `${id}a`, t: line(id).start, poseId: 'think' }, { id: `${id}b`, t: line(id).start + line(id).dur + 0.25, poseId: 'happy' }];
  const claude: CharacterLayer = {
    id: 'claude', kind: 'character', name: 'Claude', visible: true, locked: false, opacity: 1,
    x: 860, y: 1150, scale: 0.36, flip: false, parallax: 0.9,
    poses: [
      pose('happy', 'Happy', 'claude_happy_closed.webp', { closed: 'claude_happy_closed.webp', half: 'claude_happy_half.webp', open: 'claude_happy_open.webp', blink: 'claude_happy_blink.webp' }),
      pose('think', 'Thinking', 'claude_think_closed.webp', { closed: 'claude_think_closed.webp', blink: 'claude_think_blink.webp' }),
    ],
    defaultPoseId: 'happy',
    poseCues: [...think('a02'), ...think('a08'), ...think('a12')],
    mouths: [], autoBlink: true, jacketColor: '', jacketStrength: 0.9, jacketMode: 'tint', jacketHue: 0,
    idleBob: 12, idleSpeed: 0.45, faceBox: [200, 250, 500, 405],
  };
  const motes: FxLayer = {
    id: 'motes', kind: 'fx', fx: 'sparkles', name: 'Light particles', visible: true, locked: true, opacity: 0.45,
    x: 540, y: 960, scale: 1, flip: false, parallax: 0, start: 0, end: DURATION, density: 14, size: 0.8, speed: 0.4, wind: 0.02, color: '#fff2cf', seed: 3,
  };
  return {
    version: 1, title: 'Architecture studio inside Claude', aspect: '9:16', duration: DURATION, fps: 30, background: '#000',
    layers: [
      img('wall', 'Studio wall', A('st_wall.webp'), { parallax: 0.1 }),
      img('board', 'Wall screen', A('st_board.webp')),
      img('lamps', 'Lamps', A('st_lamps.webp')),
      img('props', 'Plant & shelf', A('st_props.webp')),
      img('desk', 'Drafting desk', A('st_desk.webp')),
      ashok, claude, motes,
    ],
    dialogue: LINES.map(l => ({ id: `d_${l.id}`, characterId: l.who, start: l.start, end: l.start + l.dur, text: l.text })),
    audio: LINES.map(l => ({ id: l.id, name: l.id, role: 'voice' as const, src: AU(`${l.id}.wav`), start: l.start, gain: 1, loop: false, characterId: l.who, duration: l.dur })),
    camera: [],
    subtitles: false,
    mouthRate: 12,
    look: { ...LOOKS.find(l => l.id === 'tv')!.look, diffusion: 0.22, punch: 0.1, vignette: 0.16, grade: 0.08 },
  };
}
