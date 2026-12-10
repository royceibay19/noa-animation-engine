// Noa as a big-head stickman: one pure function that returns an SVG string (400 x 600 drawing, 800 x 1200 texture).
// Same skeleton as the approved rig (m3/rig/skeleton.ts), so the V5.5 performer's Pose drives it. No React: testable in Node.
// Brand kept from the approved Noa: white head, swept hair tuft, star on the shirt, blue wardrobe colours.
import {REST, mirror} from '../../m3/rig/skeleton.ts';
import type {Pose} from '../../v55/rig/performer55.ts';

export const DESIGNS = ['a', 'b', 'c'] as const;
export const FACES = ['neutral', 'happy', 'sad', 'worried', 'shocked', 'angry'] as const;
export const VIEWS = ['front', 'side', 'back'] as const;
export type DesignId = typeof DESIGNS[number];
export type Face = typeof FACES[number];
export type View = typeof VIEWS[number];
/** The design the user picked from the three options. */
export const NOA_DESIGN: DesignId = 'b';
export type NoaOpts = {design: DesignId; view: View; face: Face; pose?: Pose; mouthOpen?: number; facing?: 1 | -1};

const INK = '#1C1818', HAIR = '#2E2420', HAIR_LIGHT = '#5A463C', SHIRT = '#4B6587', TRIM = '#8CB4D0', STAR = '#FFE5AA';
const f = (n: number) => +n.toFixed(2);
type Pt = {x: number; y: number};
type Bone = {root: Pt; joint: Pt; end: Pt; ctrl: Pt};

// ---------------------------------------------------------------- pose (rest pose when none is given)
const bone = (root: Pt, ctrl: Pt, end: Pt): Bone => ({root, ctrl, end, joint: {x: (ctrl.x + (root.x + end.x) / 2) / 2, y: (ctrl.y + (root.y + end.y) / 2) / 2}});
const REST_ARMS = {L: bone(REST.shoulderL, REST.armCtrlL, REST.handL), R: bone(mirror(REST.shoulderL), mirror(REST.armCtrlL), mirror(REST.handL))};
const REST_LEGS = {L: bone(REST.hipL, REST.legCtrlL, REST.footL), R: bone(mirror(REST.hipL), mirror(REST.legCtrlL), mirror(REST.footL))};
const curve = (l: Bone) => `M${f(l.root.x)} ${f(l.root.y)} Q${f(l.ctrl.x)} ${f(l.ctrl.y)} ${f(l.end.x)} ${f(l.end.y)}`;
const SIDES = ['L', 'R'] as const;

// ---------------------------------------------------------------- limbs
function legs(pose?: Pose) {
  const ls = pose?.legs ?? REST_LEGS;
  return SIDES.map(s => `<path d="${curve(ls[s])}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`
    + `<ellipse cx="${f(ls[s].end.x + (s === 'L' ? -8 : 8))}" cy="${f(ls[s].end.y + 3)}" rx="18" ry="8" fill="${INK}"/>`).join('');
}
const hand = (p: Pt) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="14" fill="#FFF5E8" stroke="${INK}" stroke-width="6"/>`;
function arms(pose: Pose | undefined, sleeve: string, long: boolean) {
  const as = pose?.arms ?? REST_ARMS;
  return SIDES.map(s => {
    const a = as[s], k = long ? .85 : .45;
    const c = {x: a.root.x + (a.ctrl.x - a.root.x) * k, y: a.root.y + (a.ctrl.y - a.root.y) * k};
    const q = {x: (1 - k) * (1 - k) * a.root.x + 2 * k * (1 - k) * a.ctrl.x + k * k * a.end.x, y: (1 - k) * (1 - k) * a.root.y + 2 * k * (1 - k) * a.ctrl.y + k * k * a.end.y};
    const d = `M${f(a.root.x)} ${f(a.root.y)} Q${f(c.x)} ${f(c.y)} ${f(q.x)} ${f(q.y)}`;
    return `<path d="${curve(a)}" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>`
      + `<path d="${d}" fill="none" stroke="${sleeve}" stroke-width="19" stroke-linecap="round"/>` + hand(a.end);
  }).join('');
}
/** Forearm and hand redrawn over the shirt when the hand is in front of the body. */
function frontHands(pose?: Pose) {
  if (!pose) return '';
  return SIDES.filter(s => pose.handFront[s]).map(s => {
    const a = pose.arms[s];
    return `<path d="M${f(a.joint.x)} ${f(a.joint.y)} L${f(a.end.x)} ${f(a.end.y)}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>` + hand(a.end);
  }).join('');
}

// ---------------------------------------------------------------- torso
const BELL = 'M176 218 Q200 210 224 218 Q250 230 257 266 L269 370 Q270 394 200 395 Q130 394 131 370 L143 266 Q150 230 176 218 Z';
const SHADE = 'M246 262 L258 370 Q256 386 204 387 Q246 350 246 262 Z';
const star = (cx: number, cy: number, r: number) => `<path d="${Array.from({length: 10}, (_, i) => {
  const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .46 : r;
  return `${i ? 'L' : 'M'}${f(cx + Math.cos(a) * k)} ${f(cy + Math.sin(a) * k)}`;
}).join(' ')} Z" fill="${STAR}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;

const OUTFIT: Record<DesignId, {sleeve: string; long: boolean; behind: string; body: string}> = {
  a: {sleeve: SHIRT, long: false, behind: '', body:
    `<path d="${BELL}" fill="${SHIRT}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${SHADE}" fill="#000" opacity=".16"/>`
    + `<path d="M174 221 Q200 250 226 221" fill="none" stroke="${INK}" stroke-width="12"/><path d="M174 221 Q200 250 226 221" fill="none" stroke="${TRIM}" stroke-width="6"/>`
    + star(228, 292, 19)
    + `<path d="M140 368 Q200 386 260 368" fill="none" stroke="${INK}" stroke-width="2.5" stroke-dasharray="7 5"/>`},
  b: {sleeve: '#33496B', long: true, behind:
    `<path d="M140 232 Q136 188 200 190 Q264 188 260 232 L236 262 L164 262 Z" fill="#283A57" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`, body:
    `<path d="${BELL}" fill="#33496B" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${SHADE}" fill="#000" opacity=".18"/>`
    + `<path d="M170 222 Q200 262 230 222" fill="none" stroke="${INK}" stroke-width="13"/><path d="M170 222 Q200 262 230 222" fill="none" stroke="${TRIM}" stroke-width="7"/>`
    + `<path d="M188 248 V296 M212 248 V296" stroke="${STAR}" stroke-width="6" stroke-linecap="round"/>`
    + `<path d="M164 336 H236 L252 370 Q200 384 148 370 Z" fill="#283A57" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + star(200, 316, 15)},
  c: {sleeve: '#C9703D', long: true, behind: '', body:
    `<path d="${BELL}" fill="${TRIM}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + star(200, 296, 22)
    + `<path d="M176 218 Q150 230 143 266 L131 370 Q132 390 176 394 L180 300 Z" fill="#C9703D" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
    + `<path d="M224 218 Q250 230 257 266 L269 370 Q268 390 224 394 L220 300 Z" fill="#C9703D" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`
    + `<path d="${SHADE}" fill="#000" opacity=".18"/><path d="M146 340 H168 M232 340 H254" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`},
};

// ---------------------------------------------------------------- head
const HEAD = '<rect x="104" y="60" width="192" height="164" rx="66"';
const TUFT = 'M155 66 Q145 46 117 37 Q151 15 184 48 Q182 24 166 11 Q207 5 221 45 Q246 16 279 36 Q250 48 243 69 Z';
const HAIRDO: Record<DesignId, string> = {
  a: `<path d="${TUFT}" transform="translate(0,2)" fill="url(#hair-a)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
  b: `<path d="M104 130 Q88 54 164 46 Q188 12 252 26 Q236 36 232 44 Q300 44 300 128 Q286 88 262 76 Q214 96 140 78 Q116 92 104 130 Z" fill="url(#hair-b)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`
    + `<path d="M150 66 Q196 44 244 60" fill="none" stroke="${HAIR_LIGHT}" stroke-width="7" stroke-linecap="round"/>`,
  c: `<path d="M105 124 Q102 56 180 56 L190 36 L202 54 L218 28 L224 56 Q298 58 295 124 Q280 84 258 78 L242 90 L222 75 L200 90 L176 75 L156 90 L138 79 Q116 88 105 124 Z" fill="url(#hair-c)" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`,
};

const line = (d: string, w = 8) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = (rx: number, ry: number, blink: number) => [168, 232].map(x =>
  `<ellipse cx="${x}" cy="146" rx="${rx}" ry="${f(Math.max(1.5, ry * blink))}" fill="${INK}"/>`
  + (blink > .5 ? `<circle cx="${x - 3}" cy="${f(146 - ry * .4)}" r="3" fill="#fff"/>` : '')).join('');
const FEATURES: Record<Face, (blink: number) => {eyes: string; brows: string; mouth: string}> = {
  neutral: b => ({eyes: eyes(9, 13, b), brows: line('M150 119 Q166 111 182 117') + line('M218 117 Q234 111 250 119'), mouth: line('M187 187 Q200 194 213 187', 6)}),
  happy: () => ({eyes: line('M156 150 Q168 134 180 150') + line('M220 150 Q232 134 244 150'), brows: line('M150 112 Q166 100 182 110') + line('M218 110 Q234 100 250 112'),
    mouth: `<path d="M178 178 Q200 184 222 178 Q218 206 200 207 Q182 206 178 178 Z" fill="#702626" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M188 200 Q200 190 212 200 Q200 207 188 200 Z" fill="#D8605A"/>`}),
  sad: b => ({eyes: eyes(8, 11, b), brows: line('M150 124 Q168 120 182 108') + line('M218 108 Q232 120 250 124'), mouth: line('M186 196 Q200 182 214 196', 6)}),
  worried: b => ({eyes: eyes(9, 13, b), brows: line('M148 114 Q170 112 180 98') + line('M220 98 Q230 112 252 114'), mouth: line('M182 192 Q189 184 196 191 Q203 198 210 191 Q215 186 219 190', 5)}),
  shocked: () => ({eyes: [168, 232].map(x => `<circle cx="${x}" cy="146" r="17" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${x}" cy="147" r="5.5" fill="${INK}"/>`).join(''),
    brows: line('M150 110 Q166 92 182 106') + line('M218 106 Q234 92 250 110'), mouth: `<ellipse cx="200" cy="193" rx="12" ry="16" fill="#702626" stroke="${INK}" stroke-width="5"/>`}),
  angry: b => ({eyes: eyes(9, 9, b), brows: line('M148 108 L182 128', 10) + line('M218 128 L252 108', 10),
    mouth: `<path d="M182 197 Q184 182 200 182 Q216 182 218 197 Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` + line('M200 183 V196', 3)}),
};

function head(o: NoaOpts) {
  const pose = o.pose, d = o.design;
  const x = FEATURES[o.face](pose?.blink ?? 1), open = o.mouthOpen ?? 0;
  const mouth = open > .05
    ? `<ellipse cx="200" cy="190" rx="${f(10 + 5 * open)}" ry="${f(3 + 13 * open)}" fill="#702626" stroke="${INK}" stroke-width="5"/>`
    : x.mouth;
  return `<g transform="rotate(${f(pose?.headTilt ?? 0)},200,215)">`
    + `${HEAD} fill="url(#face-${d})" stroke="${INK}" stroke-width="9"/>`
    + `<path d="M116 168 Q136 220 214 220 Q140 232 116 168 Z" fill="#B49A86" opacity=".22"/>`
    + `<path d="M278 104 Q294 140 280 182" fill="none" stroke="#FFC978" stroke-width="7" stroke-linecap="round" opacity=".85"/>`
    + HAIRDO[d]
    + `<g transform="translate(${f((pose?.yaw ?? 0) * 24)},0)">${x.brows}${x.eyes}${mouth}`
    + `<ellipse cx="143" cy="174" rx="13" ry="7" fill="#F29C8A" opacity=".45"/><ellipse cx="257" cy="174" rx="13" ry="7" fill="#F29C8A" opacity=".45"/></g></g>`;
}

const defs = (d: DesignId) => `<defs><radialGradient id="face-${d}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".62" stop-color="#FFF5E8"/><stop offset="1" stop-color="#E2D0BC"/></radialGradient>`
  + `<linearGradient id="hair-${d}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${HAIR_LIGHT}"/><stop offset=".5" stop-color="${HAIR}"/><stop offset="1" stop-color="#171110"/></linearGradient></defs>`;

export function noaSvg(o: NoaOpts): string {
  const outfit = OUTFIT[o.design], p = o.pose;
  const xf = p ? `translate(${f(p.xf.dx)},${f(p.xf.dy)}) rotate(${f(p.xf.lean)},200,550)` : '';
  const squash = p ? `translate(200,0) scale(${f(p.xf.bs)},1) translate(-200,0)` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">${defs(o.design)}`
    + `<g transform="${xf}"><g transform="${squash}">${legs(p)}${outfit.behind}${arms(p, outfit.sleeve, outfit.long)}${outfit.body}${frontHands(p)}</g>${head(o)}</g></svg>`;
}
