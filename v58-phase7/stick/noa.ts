// Noa as a big-head stickman: one pure function that returns an SVG string (400 x 600 drawing, 800 x 1200 texture).
// Same skeleton as the approved rig (m3/rig/skeleton.ts), so the V5.5 performer's Pose drives it. No React: testable in Node.
// Brand kept from the approved Noa (skin changed to moreno at the user's request): swept hair tuft, star on the shirt, blue wardrobe colours.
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
/** The people of a story. All are the same stick figure; they differ in size, hair and clothes. */
export const WHO = ['noa', 'baby', 'child', 'teen', 'woman', 'man', 'lola', 'jun', 'liza', 'bea', 'nena', 'rico'] as const;
export type Who = typeof WHO[number];
export type NoaOpts = {design: DesignId; view: View; face: Face; pose?: Pose; mouthOpen?: number; facing?: 1 | -1; prop?: string | null; who?: Who; shirt?: string;
  /** Front view seen a little from the side: -1 looking to screen left, 1 to screen right, 0 straight at you. */
  turn?: number};

const SKIN = '#BA7A4E', SKIN_LIGHT = '#D39A6C', SKIN_DARK = '#975D38';   // Filipino moreno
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
/** The rig draws legs as bowed curves and keeps the knees slightly slack when standing. Here each leg is thigh + shin:
 *  a small bend (under SLACK) is drawn straight, a real bend (walking, sitting) fades in fully by twice that. */
const SLACK = 15;
function kneeOf(l: Bone): Pt {
  const mid = {x: (l.root.x + l.end.x) / 2, y: (l.root.y + l.end.y) / 2}, dx = l.joint.x - mid.x, dy = l.joint.y - mid.y;
  const k = Math.max(0, Math.min(1, (Math.hypot(dx, dy) - SLACK) / SLACK));
  return {x: mid.x + dx * k, y: mid.y + dy * k};
}
type Bottom = 'shorts' | 'pants' | 'skirt' | 'diaper';
type Feet = 'tsinelas' | 'sneakers' | 'shoes' | 'bare';
type Wear = {bottom: Bottom; color: string; feet: Feet; shoe: string};
/** A rounded piece of cloth around a bone: dark outline, colour, then a light stripe so it looks round. */
const tube = (d: string, w: number, color: string) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 10}" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  + `<path d="${d}" fill="none" stroke="#fff" stroke-width="${f(w * .22)}" stroke-linecap="round" stroke-linejoin="round" opacity=".22" transform="translate(${f(-w * .2)},0)"/>`;
const toward = (a: Pt, b: Pt, k: number): Pt => ({x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k});
function shoe(s: string, end: Pt, point: number, side: boolean, w: Wear) {
  const cx = end.x + point * (side ? 11 : 8), cy = end.y + 3;
  const fill = w.feet === 'bare' ? SKIN : w.shoe;
  let extra = '';
  if (w.feet === 'tsinelas') extra = `<ellipse cx="${f(cx)}" cy="${f(cy - 5)}" rx="14" ry="6" fill="${SKIN}" stroke="${INK}" stroke-width="3"/>`
    + `<path d="M${f(cx - 8)} ${f(cy - 3)} L${f(cx + point * 4)} ${f(cy - 11)} L${f(cx + 8)} ${f(cy - 3)}" fill="none" stroke="${w.shoe}" stroke-width="4" stroke-linecap="round"/>`;
  if (w.feet === 'sneakers') extra = `<path d="M${f(cx - 17)} ${f(cy + 4)} H${f(cx + 17)}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
    + `<path d="M${f(cx - 5)} ${f(cy - 6)} l7 6 M${f(cx + 2)} ${f(cy - 7)} l7 6" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
  if (w.feet === 'shoes') extra = `<path d="M${f(cx - 10)} ${f(cy - 4)} Q${f(cx)} ${f(cy - 8)} ${f(cx + 10)} ${f(cy - 4)}" fill="none" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>`;
  return `<ellipse data-shoe="${s}" cx="${f(cx)}" cy="${f(cy)}" rx="19" ry="9.5" fill="${fill}" stroke="${INK}" stroke-width="4"/>${extra}`;
}
/** `toe`: which way the shoes point. From the side both point the same way; from the front they point outward. */
function legs(pose: Pose | undefined, toe: 0 | 1 | -1, w: Wear) {
  const ls = pose?.legs ?? REST_LEGS, exact = (pose as {exact?: boolean} | undefined)?.exact;
  const drawn = SIDES.map(s => {
    const l = ls[s], knee = exact ? l.joint : kneeOf(l), point = toe || (s === 'L' ? -1 : 1);
    let cloth = '';
    if (w.bottom === 'shorts') cloth = tube(`M${f(l.root.x)} ${f(l.root.y - 4)} L${f(toward(l.root, knee, .72).x)} ${f(toward(l.root, knee, .72).y)}`, 25, w.color);
    if (w.bottom === 'pants') cloth = tube(`M${f(l.root.x)} ${f(l.root.y - 4)} L${f(knee.x)} ${f(knee.y)} L${f(toward(knee, l.end, .82).x)} ${f(toward(knee, l.end, .82).y)}`, 21, w.color);
    return `<path data-leg="${s}" d="M${f(l.root.x)} ${f(l.root.y)} L${f(knee.x)} ${f(knee.y)} L${f(l.end.x)} ${f(l.end.y)}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<circle data-knee="${s}" cx="${f(knee.x)}" cy="${f(knee.y)}" r="8.5" fill="${INK}"/>`
      + cloth + shoe(s, l.end, point, !!toe, w);
  }).join('');
  return `<g data-bottom="${w.bottom}" data-feet="${w.feet}">${drawn}</g>`;
}
/** Skirt or diaper, drawn over the bottom of the shirt. It follows the hips. */
function hips(pose: Pose | undefined, w: Wear) {
  if (w.bottom !== 'skirt' && w.bottom !== 'diaper') return '';
  const ls = pose?.legs ?? REST_LEGS, x = (ls.L.root.x + ls.R.root.x) / 2, y = (ls.L.root.y + ls.R.root.y) / 2;
  const d = w.bottom === 'skirt'
    ? `M${f(x - 62)} ${f(y - 16)} Q${f(x)} ${f(y - 2)} ${f(x + 62)} ${f(y - 16)} L${f(x + 86)} ${f(y + 58)} Q${f(x)} ${f(y + 80)} ${f(x - 86)} ${f(y + 58)} Z`
    : `M${f(x - 55)} ${f(y - 14)} Q${f(x)} ${f(y - 4)} ${f(x + 55)} ${f(y - 14)} Q${f(x + 44)} ${f(y + 30)} ${f(x)} ${f(y + 34)} Q${f(x - 44)} ${f(y + 30)} ${f(x - 55)} ${f(y - 14)} Z`;
  const folds = w.bottom === 'skirt' ? `<path d="M${f(x - 22)} ${f(y + 2)} L${f(x - 34)} ${f(y + 58)} M${f(x + 24)} ${f(y + 2)} L${f(x + 38)} ${f(y + 56)}" stroke="#000" stroke-width="5" opacity=".18" stroke-linecap="round"/>` : '';
  return `<path d="${d}" fill="${w.color}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="url(#vol)"/>${folds}`;
}
const hand = (p: Pt, thumb = 1) => `<ellipse data-thumb="1" cx="${f(p.x - thumb * 12)}" cy="${f(p.y - 7)}" rx="6" ry="9" fill="${SKIN}" stroke="${INK}" stroke-width="5" transform="rotate(${-thumb * 35},${f(p.x - thumb * 12)},${f(p.y - 7)})"/>`
  + `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="14" fill="${SKIN}" stroke="${INK}" stroke-width="6"/>`
  + `<circle cx="${f(p.x - 4)}" cy="${f(p.y - 5)}" r="5" fill="${SKIN_LIGHT}"/>`;
function arms(pose: Pose | undefined, sleeve: string, long: boolean, bare = false) {
  const as = pose?.arms ?? REST_ARMS;
  return SIDES.map(s => {
    const a = as[s], k = bare ? .12 : long ? .85 : .45;
    const c = {x: a.root.x + (a.ctrl.x - a.root.x) * k, y: a.root.y + (a.ctrl.y - a.root.y) * k};
    const q = {x: (1 - k) * (1 - k) * a.root.x + 2 * k * (1 - k) * a.ctrl.x + k * k * a.end.x, y: (1 - k) * (1 - k) * a.root.y + 2 * k * (1 - k) * a.ctrl.y + k * k * a.end.y};
    return `<path d="${curve(a)}" fill="none" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>`
      + tube(`M${f(a.root.x)} ${f(a.root.y)} Q${f(c.x)} ${f(c.y)} ${f(q.x)} ${f(q.y)}`, 21, sleeve) + hand(a.end, s === 'L' ? -1 : 1);
  }).join('');
}
/** Forearm and hand redrawn over the shirt when the hand is in front of the body. */
function frontHands(pose?: Pose) {
  if (!pose) return '';
  return SIDES.filter(s => pose.handFront[s]).map(s => {
    const a = pose.arms[s];
    return `<path d="M${f(a.joint.x)} ${f(a.joint.y)} L${f(a.end.x)} ${f(a.end.y)}" stroke="${INK}" stroke-width="13" stroke-linecap="round"/>` + hand(a.end, s === 'L' ? -1 : 1);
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
const eyes = (rx: number, ry: number, blink: number) => [168, 232].map(x => {
  if (blink <= .5) return `<ellipse cx="${x}" cy="146" rx="${rx + 4}" ry="${f(Math.max(2, ry * blink))}" fill="${INK}"/>`;
  const h = ry * blink;
  return `<ellipse cx="${x}" cy="146" rx="${f(rx * 1.7)}" ry="${f(h * 1.35)}" fill="#fff" stroke="${INK}" stroke-width="4"/>`
    + `<ellipse cx="${x}" cy="${f(147 + h * .12)}" rx="${rx}" ry="${f(h)}" fill="#3B1F0E"/><ellipse cx="${x}" cy="${f(148 + h * .12)}" rx="${f(rx * .55)}" ry="${f(h * .6)}" fill="#0F0805"/>`
    + `<circle cx="${x - 3}" cy="${f(146 - h * .4)}" r="4" fill="#fff"/><circle cx="${x + 4}" cy="${f(146 + h * .45)}" r="2" fill="#fff"/>`;
}).join('');
const NOSE = `<path data-nose="1" d="M193 167 Q199 176 210 169" fill="none" stroke="#6E3C1F" stroke-width="5" stroke-linecap="round"/><ellipse cx="199" cy="162" rx="5" ry="7" fill="${SKIN_LIGHT}" opacity=".8"/>`;
const ears = [104, 296].map(x => `<ellipse cx="${x}" cy="152" rx="15" ry="21" fill="${SKIN}" stroke="${INK}" stroke-width="7"/><path d="M${x - 3} 144 Q${x + 5} 152 ${x - 2} 162" fill="none" stroke="${SKIN_DARK}" stroke-width="4" stroke-linecap="round"/>`).join('');
/** Ears when the head is turned: the one on the side being looked towards slips behind the head. */
const turnedEars = (turn: number) => !turn ? ears : [104, 296].map((x, i) => {
  const hides = (turn > 0) === (i === 1), move = hides ? -turn * 24 : -turn * 5;
  return `<g transform="translate(${f(move)},0)"><ellipse cx="${x}" cy="152" rx="15" ry="21" fill="${SKIN}" stroke="${INK}" stroke-width="7"/><path d="M${x - 3} 144 Q${x + 5} 152 ${x - 2} 162" fill="none" stroke="${SKIN_DARK}" stroke-width="4" stroke-linecap="round"/></g>`;
}).join('');
const shifted = (by: number, inner: string) => by ? `<g transform="translate(${f(by)},0)">${inner}</g>` : inner;
/** Light from the upper left, shade lower right: laid over a shape so it looks round. */
const round = (shapeTag: string) => `${shapeTag} fill="url(#vol)"/>`;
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
  const turn = o.turn ?? 0;
  return `<g${turn ? ` data-turn="${f(turn)}"` : ''} transform="rotate(${f(pose?.headTilt ?? 0)},200,215)">`
    + turnedEars(turn) + `${HEAD} fill="url(#face-${d})" stroke="${INK}" stroke-width="9"/>` + round(HEAD)
    + `<path d="M116 168 Q136 220 214 220 Q140 232 116 168 Z" fill="#5E341C" opacity=".22"/>`
    + `<path d="M278 104 Q294 140 280 182" fill="none" stroke="#FFC978" stroke-width="7" stroke-linecap="round" opacity=".85"/>`
    + `<g data-hair="swept">${shifted(turn * 9, HAIRDO[d])}</g>`
    + `<g transform="translate(${f((pose?.yaw ?? 0) * 24 + turn * 34)},0)">${x.brows}${x.eyes}${NOSE}${mouth}`
    + `<ellipse cx="143" cy="174" rx="13" ry="7" fill="#C9503F" opacity=".32"/><ellipse cx="257" cy="174" rx="13" ry="7" fill="#C9503F" opacity=".32"/></g></g>`;
}

// ---------------------------------------------------------------- back of the head (no face)
const BACK_HAIR = 'M104 140 Q96 56 200 52 Q304 56 296 140 Q298 186 270 200 Q240 182 222 204 Q200 186 178 204 Q160 182 130 200 Q102 186 104 140 Z';
function headBack(o: NoaOpts) {
  const d = o.design;
  return `<g data-hair="swept" transform="rotate(${f(o.pose?.headTilt ?? 0)},200,215)">${ears}${HEAD} fill="url(#face-${d})" stroke="${INK}" stroke-width="9"/>` + round(HEAD)
    + `<path d="${BACK_HAIR}" fill="url(#hair-${d})" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`
    + `<path d="M190 56 Q204 24 246 28 Q230 38 228 56" fill="url(#hair-${d})" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`
    + `<path d="M138 92 Q178 66 236 74" fill="none" stroke="${HAIR_LIGHT}" stroke-width="7" stroke-linecap="round"/></g>`;
}

// ---------------------------------------------------------------- profile head, drawn facing right (mirrored for left)
const SIDE_SKULL = 'M118 138 Q116 62 196 60 Q272 60 282 124 L284 146 Q312 160 282 172 Q280 222 204 224 Q120 222 118 138 Z';
const SIDE_HAIR = 'M118 150 Q92 52 188 48 Q214 14 272 30 Q254 40 254 48 Q292 62 286 108 Q256 82 214 92 Q196 104 190 132 Q176 118 162 128 Q168 168 142 192 Q118 180 118 150 Z';
const SIDE_FACE: Record<Face, {brow: string; eye: string; mouth: string}> = {
  neutral: {brow: 'M234 118 Q250 110 266 116', eye: 'dot', mouth: line('M250 190 Q262 195 276 188', 6)},
  happy: {brow: 'M234 110 Q250 100 266 108', eye: 'arc', mouth: `<path d="M244 180 Q262 188 280 180 Q272 208 254 204 Q246 198 244 180 Z" fill="#702626" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`},
  sad: {brow: 'M232 124 Q250 118 264 106', eye: 'dot', mouth: line('M250 198 Q262 184 276 194', 6)},
  worried: {brow: 'M232 114 Q252 112 262 98', eye: 'dot', mouth: line('M246 194 Q254 186 262 193 Q269 199 276 191', 5)},
  shocked: {brow: 'M234 108 Q250 92 266 104', eye: 'wide', mouth: `<ellipse cx="266" cy="193" rx="9" ry="14" fill="#702626" stroke="${INK}" stroke-width="5"/>`},
  angry: {brow: 'M232 108 L268 126', eye: 'dot', mouth: line('M248 198 Q262 186 276 196', 7)},
};
function headSide(o: NoaOpts) {
  const d = o.design, x = SIDE_FACE[o.face], blink = o.pose?.blink ?? 1, open = o.mouthOpen ?? 0;
  const eye = x.eye === 'arc' ? line('M238 150 Q250 134 262 150')
    : x.eye === 'wide' ? `<circle cx="250" cy="146" r="16" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="254" cy="147" r="5.5" fill="${INK}"/>`
    : `<ellipse cx="250" cy="146" rx="8" ry="${f(Math.max(1.5, 12 * blink))}" fill="${INK}"/>`;
  const mouth = open > .05 ? `<ellipse cx="264" cy="190" rx="${f(8 + 3 * open)}" ry="${f(3 + 12 * open)}" fill="#702626" stroke="${INK}" stroke-width="5"/>` : x.mouth;
  const flip = o.facing === -1 ? 'translate(400,0) scale(-1,1)' : '';
  return `<g transform="rotate(${f(o.pose?.headTilt ?? 0)},200,215)"><g transform="${flip}">`
    + `<path d="${SIDE_SKULL}" fill="url(#face-${d})" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>`
    + round(`<path d="${SIDE_SKULL}"`)
    + `<path data-hair="swept" d="${SIDE_HAIR}" fill="url(#hair-${d})" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`
    + `<path data-nose="1" d="M286 156 Q296 164 286 170" fill="none" stroke="#6E3C1F" stroke-width="4" stroke-linecap="round"/>`
    + `<path d="M178 150 Q160 142 162 164 Q166 178 182 172" fill="${SKIN}" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`
    + line(x.brow) + eye + mouth + `<ellipse cx="232" cy="176" rx="12" ry="7" fill="#C9503F" opacity=".32"/></g></g>`;
}

// ---------------------------------------------------------------- things held in the screen-right hand
const HELD: Record<string, string> = {
  envelope: `<rect x="-34" y="-24" width="68" height="46" rx="4" fill="#E9C98F" stroke="${INK}" stroke-width="5"/><path d="M-34 -22 L0 4 L34 -22" fill="none" stroke="${INK}" stroke-width="4"/>`,
  wallet: `<rect x="-28" y="-20" width="56" height="42" rx="9" fill="#8A5A3B" stroke="${INK}" stroke-width="5"/><path d="M6 -6 H28 V10 H6 Z" fill="#6E4630" stroke="${INK}" stroke-width="4"/>`,
  bill: `<rect x="-34" y="-19" width="68" height="36" rx="3" fill="#9CCB86" stroke="${INK}" stroke-width="5"/><circle r="9" fill="#E6F2DA" stroke="${INK}" stroke-width="3"/>`,
  paper: `<rect x="-26" y="-36" width="52" height="68" rx="3" fill="#FFFDF4" stroke="${INK}" stroke-width="5"/><path d="M-14 -20 H14 M-14 -6 H14 M-14 8 H8" stroke="${INK}" stroke-width="4"/>`,
  coin: `<circle r="21" fill="#F4C542" stroke="${INK}" stroke-width="5"/><circle r="11" fill="none" stroke="#B8860B" stroke-width="4"/>`,
  phone: `<rect x="-19" y="-34" width="38" height="66" rx="8" fill="#20242C" stroke="${INK}" stroke-width="5"/><rect x="-13" y="-26" width="26" height="47" rx="3" fill="#7FD3F5"/><circle cy="26" r="3" fill="#9AA5AD"/>`,
  tv: `<g transform="translate(0,-22)"><path d="M-10 -36 L-26 -58 M10 -36 L26 -58" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="-52" y="-38" width="104" height="72" rx="10" fill="#20242C" stroke="${INK}" stroke-width="6"/><rect x="-42" y="-29" width="84" height="53" rx="4" fill="#4FB3E8"/><path d="M-42 14 L-14 -6 L4 8 L20 -2 L42 14 V24 H-42 Z" fill="#3E9B4F"/><circle cx="22" cy="-15" r="8" fill="#FFD23F"/></g>`,
  shoe: `<path d="M-34 12 Q-36 -14 -12 -16 Q-4 -2 14 -2 Q36 0 36 12 Z" fill="#E83E8C" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M-34 14 H36" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M-6 -10 l8 7 M2 -12 l8 8" stroke="#fff" stroke-width="3"/>`,
};
function held(o: NoaOpts) {
  if (!o.prop || !HELD[o.prop]) return '';
  const s = o.view === 'side' && o.facing === -1 ? 'L' : 'R', k = s === 'R' ? 1 : -1, a = (o.pose?.arms ?? REST_ARMS)[s].end;
  return `<g transform="translate(${f(a.x)},${f(a.y - 6)})">${HELD[o.prop]}</g>` + hand({x: a.x - 12 * k, y: a.y + 6}, k);
}

// ---------------------------------------------------------------- the other people
type Hair = 'tuft' | 'bowl' | 'spiky' | 'sidepart' | 'cap' | 'long' | 'pony' | 'pigtails' | 'bun' | 'curly';
type Top = 'tee' | 'sando' | 'jersey' | 'daster' | 'polo';
type Other = {size: number; head: number; build: number; shirt: string; top: Top; bottom: Bottom; bottomColor: string; feet: Feet; shoe: string;
  hair: Hair; hairColor: string; glasses?: boolean; apron?: boolean; towel?: boolean; tie?: boolean; lashes?: boolean; mustache?: boolean; wrinkles?: boolean; bag?: boolean};
export const PEOPLE: Record<Exclude<Who, 'noa'>, Other> = {
  baby: {size: .48, head: 1.18, build: .92, shirt: '#8FD0E0', top: 'tee', bottom: 'diaper', bottomColor: '#FDFDF8', feet: 'bare', shoe: SKIN, hair: 'tuft', hairColor: '#2A1B12'},
  child: {size: .68, head: 1.08, build: .94, shirt: '#F2B134', top: 'sando', bottom: 'shorts', bottomColor: '#2D4A8A', feet: 'tsinelas', shoe: '#1D70D6', hair: 'bowl', hairColor: '#1F140E'},
  teen: {size: .9, head: .98, build: .92, shirt: '#E4572E', top: 'jersey', bottom: 'shorts', bottomColor: '#22262E', feet: 'sneakers', shoe: '#D62828', hair: 'pony', hairColor: '#1F140E', lashes: true},
  woman: {size: .97, head: .95, build: 1.0, shirt: '#D9534F', top: 'daster', bottom: 'skirt', bottomColor: '#D9534F', feet: 'tsinelas', shoe: '#2A9D4B', hair: 'curly', hairColor: '#1F140E', apron: true, lashes: true},
  man: {size: 1.02, head: .95, build: 1.14, shirt: '#4E9A6B', top: 'sando', bottom: 'shorts', bottomColor: '#A88B5C', feet: 'tsinelas', shoe: '#33415C', hair: 'cap', hairColor: '#1F140E', towel: true, mustache: true},
  lola: {size: .86, head: .97, build: 1.06, shirt: '#9B6FB0', top: 'daster', bottom: 'skirt', bottomColor: '#9B6FB0', feet: 'tsinelas', shoe: '#6B3F2A', hair: 'bun', hairColor: '#CFCBC3', glasses: true, wrinkles: true},
  // the story cast
  jun: {size: 1.03, head: .96, build: 1.1, shirt: '#2F6DB0', top: 'tee', bottom: 'pants', bottomColor: '#4A4E57', feet: 'shoes', shoe: '#6B4226', hair: 'spiky', hairColor: '#171009', towel: true},
  liza: {size: .96, head: .95, build: .94, shirt: '#E76F7A', top: 'tee', bottom: 'skirt', bottomColor: '#3D6FA8', feet: 'tsinelas', shoe: '#E83E8C', hair: 'long', hairColor: '#241308', lashes: true},
  bea: {size: .66, head: 1.1, build: .9, shirt: '#F58FB8', top: 'tee', bottom: 'skirt', bottomColor: '#6A4C93', feet: 'sneakers', shoe: '#8E44AD', hair: 'pigtails', hairColor: '#171009', lashes: true, bag: true},
  nena: {size: .93, head: .98, build: 1.14, shirt: '#2E9E8F', top: 'daster', bottom: 'skirt', bottomColor: '#2E9E8F', feet: 'tsinelas', shoe: '#C0392B', hair: 'curly', hairColor: '#2B1A12', apron: true, lashes: true, glasses: true},
  rico: {size: 1.0, head: .94, build: .96, shirt: '#F7F7F2', top: 'polo', bottom: 'pants', bottomColor: '#232936', feet: 'shoes', shoe: '#17171B', hair: 'sidepart', hairColor: '#171009', glasses: true, tie: true},
};
const NOA_WEAR: Wear = {bottom: 'shorts', color: '#22304A', feet: 'sneakers', shoe: '#E9A52F'};
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
const blob = (x: number, y: number, rx: number, ry: number, fill: string) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="7"/>`;
const CAP = '#B33A2C', FRINGE = 'M104 132 Q96 52 200 52 Q304 52 296 132 Q276 82 224 80 Q170 108 104 132 Z';
const TOPS: Partial<Record<Hair, string>> = {
  bowl: 'M99 150 Q88 44 200 46 Q312 44 301 150 L278 140 Q274 98 250 94 Q200 110 150 94 Q126 98 122 140 Z',
  spiky: 'M104 130 Q96 74 130 68 L124 32 L158 52 L174 16 L196 48 L224 14 L232 50 L274 32 L266 68 Q304 78 296 130 Q280 92 250 84 L230 100 L206 82 L180 98 L156 82 Q116 90 104 130 Z',
  sidepart: 'M103 138 Q90 46 190 46 Q246 30 280 66 Q300 90 297 134 Q282 88 244 76 Q214 104 150 104 Q118 110 103 138 Z',
};
const curls = (c: string, spots: number[][]) => spots.map(([x, y, r]) => blob(x, y, r, r, c)).join('');
function behindHead(p: Other, side: boolean) {
  const c = p.hairColor;
  if (p.hair === 'long') return shape(side ? 'M118 120 Q80 190 108 266 L176 252 Q150 190 168 120 Z' : 'M106 110 Q74 200 96 266 Q130 250 150 262 L250 262 Q270 250 304 266 Q326 200 294 110 Z', c);
  if (p.hair === 'pony') return blob(side ? 106 : 308, 150, 25, 56, c) + blob(side ? 118 : 296, 106, 11, 11, '#FFB703');
  if (p.hair === 'pigtails') return (side ? [104] : [86, 314]).map(x => blob(x, 168, 27, 46, c) + blob(x, 122, 13, 11, '#FF4D8D')).join('');
  if (p.hair === 'bun') return blob(side ? 134 : 200, 52, 38, 31, c) + `<path d="M${side ? 96 : 162} 40 L${side ? 172 : 238} 62" stroke="#E9A52F" stroke-width="6" stroke-linecap="round"/>`;
  if (p.hair === 'curly') return curls(c, side ? [[118, 110, 34], [108, 160, 34], [130, 205, 30]] : [[106, 112, 33], [96, 164, 34], [108, 214, 28], [294, 112, 33], [304, 164, 34], [292, 214, 28]]);
  return '';
}
/** Head of one of the other people. Drawn facing the camera, in profile (facing right, mirrored for left) or from behind. */
function headOther(o: NoaOpts, p: Other) {
  const c = p.hairColor, tilt = `rotate(${f(o.pose?.headTilt ?? 0)},200,215)`, grow = `translate(200,215) scale(${p.head}) translate(-200,-215)`;
  const side = o.view === 'side', back = o.view === 'back';
  const outline = side ? `<path d="${SIDE_SKULL}"` : HEAD;
  const turn = o.view === 'front' ? o.turn ?? 0 : 0;
  const skull = (side ? '' : turnedEars(turn)) + `${outline} fill="url(#face-${o.design})" stroke="${INK}" stroke-width="9" stroke-linejoin="round"/>` + round(outline);
  const behind = behindHead(p, side);
  let top = '';
  if (back) top = p.hair === 'tuft' ? '' : shape(BACK_HAIR, c);
  else if (p.hair === 'tuft') top = line('M196 60 Q190 30 218 34') + line('M204 60 Q222 42 240 52');
  else if (side) top = shape(SIDE_HAIR, c);
  else top = shape(TOPS[p.hair] ?? FRINGE, c);
  if (!back && !side && p.hair === 'curly') top += curls(c, [[134, 74, 25], [176, 58, 27], [224, 58, 27], [266, 74, 25]]);
  if (!back && !side && p.hair === 'long') top += blob(262, 84, 13, 13, '#FFD23F') + `<circle cx="262" cy="84" r="4" fill="#E4572E"/>`;
  if (!back && p.hair !== 'tuft') top += `<path d="M${side ? '150 72 Q192 52 236 62' : '146 74 Q190 56 232 64'}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".2"/>`;
  if (p.hair === 'cap') top += side ? shape('M118 100 Q130 42 206 44 Q276 46 280 96 Z', CAP) + shape('M266 80 Q322 72 340 100 Q300 108 262 98 Z', CAP)
    : shape('M108 98 Q112 40 200 40 Q288 40 292 98 Z', CAP) + shape(back ? 'M160 92 H240 V106 H160 Z' : 'M138 90 Q200 76 262 90 Q200 108 138 90 Z', CAP);
  let face = '';
  if (!back) {
    const open = o.mouthOpen ?? 0;
    if (side) {
      const x = SIDE_FACE[o.face];
      face = line(x.brow) + `<ellipse cx="250" cy="146" rx="9" ry="12" fill="#3B1F0E"/><circle cx="247" cy="141" r="3.5" fill="#fff"/>`
        + `<path data-nose="1" d="M286 156 Q296 164 286 170" fill="none" stroke="#6E3C1F" stroke-width="4" stroke-linecap="round"/>`
        + (open > .05 ? `<ellipse cx="264" cy="190" rx="${f(8 + 3 * open)}" ry="${f(3 + 12 * open)}" fill="#702626" stroke="${INK}" stroke-width="5"/>` : x.mouth);
      if (p.mustache) face += line('M254 182 Q270 174 284 182', 7);
      if (p.glasses) face += `<circle cx="250" cy="146" r="24" fill="#BFE6F7" fill-opacity=".25" stroke="#3E352E" stroke-width="5"/>`;
    } else {
      const x = FEATURES[o.face](o.pose?.blink ?? 1);
      face = x.brows + x.eyes + NOSE + (open > .05 ? `<ellipse cx="200" cy="190" rx="${f(10 + 5 * open)}" ry="${f(3 + 13 * open)}" fill="#702626" stroke="${INK}" stroke-width="5"/>` : x.mouth)
        + [145, 255].map(cx => `<ellipse cx="${cx}" cy="175" rx="14" ry="8" fill="#D9483B" opacity=".3"/>`).join('');
      if (p.lashes) face += line('M150 138 L138 130', 5) + line('M250 138 L262 130', 5);
      if (p.mustache) face += `<path d="M178 180 Q190 168 200 178 Q210 168 222 180 Q210 182 200 180 Q190 182 178 180 Z" fill="${c}" stroke="${INK}" stroke-width="3"/>`;
      if (p.wrinkles) face += `<path d="M135 166 L146 169 M265 166 L254 169 M178 98 Q200 92 222 98" stroke="#6E3C1F" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/>`;
      if (p.glasses) face += [168, 232].map(cx => `<circle cx="${cx}" cy="146" r="27" fill="#BFE6F7" fill-opacity=".22" stroke="#3E352E" stroke-width="5"/>`).join('') + `<path d="M195 142 H205" stroke="#3E352E" stroke-width="5"/>`;
    }
  }
  const flip = side && o.facing === -1 ? 'translate(400,0) scale(-1,1)' : '';
  return `<g data-hair="${p.hair}"${turn ? ` data-turn="${f(turn)}"` : ''} transform="${tilt}"><g transform="${grow}"><g transform="${flip}">${back ? '' : shifted(-turn * 14, behind)}${skull}${shifted(turn * 34, face)}${shifted(turn * 9, top)}${back ? behind : ''}</g></g></g>`;
}
function bodyOther(view: View, p: Other, turn = 0) {
  const front = view !== 'back';
  let b = `<path d="${BELL}" fill="${p.shirt}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  if (p.top === 'tee') b += `<path d="M174 221 Q200 246 226 221" fill="none" stroke="${INK}" stroke-width="12"/><path d="M174 221 Q200 246 226 221" fill="none" stroke="#fff" stroke-width="5" opacity=".75"/>`;
  if (p.top === 'sando') b += `<path d="M172 218 Q200 274 228 218 Z" fill="${SKIN}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  if (p.top === 'jersey') b += `<path d="M176 220 L200 250 L224 220" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round"/>`
    + `<path d="M145 272 L136 370 M255 272 L264 370" stroke="#FFD23F" stroke-width="10"/><text x="200" y="338" text-anchor="middle" font-family="Arial" font-weight="900" font-size="62" fill="#fff" stroke="${INK}" stroke-width="3">23</text>`;
  if (p.top === 'daster') b += [[158, 262], [196, 252], [238, 270], [150, 322], [230, 330], [186, 356], [252, 362], [150, 368], [214, 296]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="7" fill="#fff" opacity=".7"/><circle cx="${x}" cy="${y}" r="3" fill="#FFD23F"/>`).join('');
  if (p.top === 'polo') b += shape('M174 218 L200 244 L184 262 L162 232 Z', '#fff') + shape('M226 218 L200 244 L216 262 L238 232 Z', '#fff')
    + `<path d="M200 262 V388" stroke="${INK}" stroke-width="3" opacity=".5"/>` + shape('M222 290 H248 V312 H222 Z', '#E8E8E0');
  if (p.apron && front) b += shape('M166 286 H234 L250 386 H150 Z', '#F3E2B3') + shape('M178 332 H222 V358 H178 Z', '#E4CD8F');
  if (p.tie && front) b += shape('M190 238 H210 L216 320 L200 340 L184 320 Z', '#B8262F');
  if (p.bag) b += front ? line('M168 226 L156 320', 10) + line('M232 226 L244 320', 10) : shape('M160 244 H240 Q254 340 236 366 H164 Q146 340 160 244 Z', '#FFB703');
  if (p.towel) b += shape('M154 224 L184 218 L176 318 L150 312 Z', '#F4F1EA') + `<path d="M154 292 L176 296" stroke="#D62828" stroke-width="7"/>`;
  b += `<path d="${BELL}" fill="url(#vol)"/><ellipse cx="200" cy="230" rx="46" ry="13" fill="#000" opacity=".2"/>`;
  const w = view === 'side' ? .76 * p.build : p.build * (1 - .12 * Math.abs(turn));
  return `<g transform="translate(200,0) scale(${f(w)},1) translate(-200,0)">${b}</g>`;
}

const defs = (d: DesignId) => `<defs><radialGradient id="face-${d}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${SKIN_LIGHT}"/><stop offset=".62" stop-color="${SKIN}"/><stop offset="1" stop-color="${SKIN_DARK}"/></radialGradient>`
  + `<linearGradient id="hair-${d}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${HAIR_LIGHT}"/><stop offset=".5" stop-color="${HAIR}"/><stop offset="1" stop-color="#171110"/></linearGradient>`
  + `<radialGradient id="vol" cx="34%" cy="28%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></radialGradient></defs>`;

export function noaSvg(o: NoaOpts): string {
  const outfit = OUTFIT[o.design], p = o.pose;
  const other = o.who && o.who !== 'noa' ? {...PEOPLE[o.who], shirt: o.shirt ?? PEOPLE[o.who].shirt} : null;
  const xf = p ? `translate(${f(p.xf.dx)},${f(p.xf.dy)}) rotate(${f(p.xf.lean)},200,550)` : '';
  const squash = p ? `translate(200,0) scale(${f(p.xf.bs)},1) translate(-200,0)` : '';
  const narrow = (inner: string) => `<g transform="translate(200,0) scale(.76,1) translate(-200,0)">${inner}</g>`;
  // The shirt: full from the front, narrower from the side, and without front details from behind (the hood hangs down).
  const plain = `<path d="${BELL}" fill="${outfit.sleeve}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><path d="${SHADE}" fill="#000" opacity=".18"/>`;
  const hood = o.design === 'b' ? `<path d="M158 222 Q200 214 242 222 Q240 286 200 292 Q160 286 158 222 Z" fill="#283A57" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>` : '';
  const body = o.view === 'back' ? plain + hood : o.view === 'side' ? narrow(outfit.body) : outfit.body;
  const behind = o.view === 'back' ? '' : o.view === 'side' ? narrow(outfit.behind) : outfit.behind;
  const head3 = o.view === 'back' ? headBack(o) : o.view === 'side' ? headSide(o) : head(o);
  const wear: Wear = other ? {bottom: other.bottom, color: other.bottomColor, feet: other.feet, shoe: other.shoe} : NOA_WEAR;
  const feet = legs(p, o.view === 'side' ? o.facing ?? 1 : 0, wear);
  const shaded = body + `<g transform="${o.view === 'side' ? 'translate(200,0) scale(.76,1) translate(-200,0)' : ''}"><path d="${BELL}" fill="url(#vol)"/></g>`;
  const torso = other
    ? feet + arms(p, other.shirt, false, other.top === 'sando') + bodyOther(o.view, other, o.view === 'front' ? o.turn : 0) + hips(p, wear)
    : feet + behind + arms(p, outfit.sleeve, outfit.long) + (o.view === 'front' && o.turn ? `<g transform="translate(200,0) scale(${f(1 - .12 * Math.abs(o.turn))},1) translate(-200,0)">${shaded}</g>` : shaded);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">${defs(o.design)}`
    + `<g transform="${xf}"><g transform="${squash}">${torso}${frontHands(p)}${held(o)}</g>${other ? headOther(o, other) : head3}</g></svg>`;
}

/** Head and shoulders only: the people you see through the windows of vehicles. */
export const bustSvg = (o: NoaOpts): string => noaSvg(o).replace('viewBox="0 0 400 600" width="800" height="1200"', 'viewBox="70 0 260 390" width="520" height="780"');
