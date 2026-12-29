// How the characters move. A scene lists what he does at which moment; this works out where every
// part of him is at any time, travelling smoothly (with a little overshoot) from one pose to the next.
// Drawing space is 400 x 600.
export type Face = 'happy' | 'smug' | 'shocked' | 'sweat' | 'angry' | 'think' | 'laugh' | 'sleep' | 'sad' | 'tear' | 'weep';
export type Point = [number, number];
type Arm4 = [Point, Point, Point, Point];   // left elbow, left hand, right elbow, right hand
export const ARMS = {
  rest: [[105, 374], [110, 434], [295, 374], [290, 434]],
  holdUp: [[86, 352], [52, 268], [296, 374], [284, 426]],
  chin: [[100, 394], [170, 300], [295, 374], [290, 434]],
  hips: [[82, 358], [140, 398], [318, 358], [260, 398]],
  cheer: [[74, 292], [52, 206], [326, 292], [348, 206]],
  reach: [[92, 354], [42, 388], [292, 374], [286, 428]],
  cup: [[88, 344], [126, 262], [312, 344], [274, 262]],
  hammerUp: [[100, 374], [128, 418], [340, 268], [326, 158]],
  hammerDown: [[100, 374], [128, 418], [284, 396], [150, 396]],
  lap: [[110, 384], [166, 424], [290, 384], [234, 424]],
  hold: [[90, 372], [134, 414], [310, 372], [266, 414]],
  drive: [[88, 366], [136, 300], [312, 366], [264, 300]],
  phone: [[92, 366], [172, 330], [308, 366], [228, 330]],
  pack: [[80, 372], [146, 344], [320, 372], [254, 344]],
  wipe: [[105, 374], [110, 434], [352, 330], [280, 238]],
  knock: [[105, 374], [110, 434], [322, 306], [374, 262]],
  // the two halves of a hug: a big one holds a small one who stands at screen right, and the small one holds on
  embrace: [[150, 440], [296, 428], [392, 340], [374, 412]],
  cling: [[76, 356], [18, 330], [262, 404], [92, 376]],
} satisfies Record<string, Arm4>;
export type ArmsName = keyof typeof ARMS;

/** What changes at `at` seconds. Anything left out stays as it was. */
export type Key = {at: number; face?: Face; arms?: ArmsName; lean?: number; tilt?: number; look?: number};
export type Pose = {face: Face; blink: boolean; le: Point; lh: Point; re: Point; rh: Point; knees: [Point, Point]; feet: [Point, Point];
  lean: number; tilt: number; look: number; bob: number; stretch: number};
export type How = {walk?: number; sit?: boolean; shake?: number; seed?: number};

export const GROUND = 562;
const TAKES = .34;                                    // seconds to get into a new pose
const ease = (u: number) => {const x = Math.min(1, Math.max(0, u)) - 1; return 1 + 2.2 * x * x * x + 1.2 * x * x;};
const numbers = (arms: ArmsName, lean: number, tilt: number, look: number) => [...ARMS[arms].flat(), lean, tilt, look];

export function pose(keys: Key[], t: number, how: How = {}): Pose {
  let now = {face: 'happy' as Face, arms: 'rest' as ArmsName, lean: 0, tilt: 0, look: 0};
  let from = numbers('rest', 0, 0, 0), to = from, start = -9, changed = -9;
  const mix = (u: number) => from.map((v, i) => v + (to[i] - v) * ease(u));
  for (const k of keys) {
    if (k.at > t) break;
    from = mix((k.at - start) / TAKES);
    if (k.face && k.face !== now.face) changed = k.at;
    now = {...now, ...Object.fromEntries(Object.entries(k).filter(([n, value]) => n !== 'at' && value !== undefined))};
    to = numbers(now.arms, now.lean, now.tilt, now.look);
    start = k.at;
  }
  const v = mix((t - start) / TAKES), seed = how.seed ?? 0;
  // after each new move the head and body wobble and settle, like something with weight
  const after = t - start, wobble = after >= 0 && after < .7 ? Math.sin(after * 15) * (1 - after / .7) ** 2 : 0;
  const at = (i: number): Point => [v[i], v[i + 1]];
  let le = at(0), lh = at(2), re = at(4), rh = at(6), lean = v[8], tilt = v[9];
  const look = v[10];
  let bob = Math.sin(t * 5.2 + seed) * 4 + wobble * 9;
  tilt += wobble * 6; lean += Math.sin(t * 1.4 + seed) * 1.4;
  tilt += Math.sin(t * 1.9 + seed * 2) * 2.2;
  // breathing arms
  const sway = Math.sin(t * 3.1 + seed) * 5;
  lh = [lh[0] + sway, lh[1] + sway * .4]; rh = [rh[0] - sway, rh[1] + sway * .4];
  let knees: [Point, Point] = [[170, 500], [230, 500]], feet: [Point, Point] = [[158, GROUND], [242, GROUND]];

  if (how.walk !== undefined) {
    const step = Math.floor(how.walk), u = how.walk - step, up = ((step % 2) + 2) % 2, lift = Math.sin(Math.PI * u) * 40;
    const swing = Math.sin(Math.PI * how.walk);
    feet = feet.map((f, i) => [f[0] + (i ? -1 : 1) * swing * 18, i === up ? GROUND - lift : GROUND]) as [Point, Point];
    knees = knees.map((k, i) => [k[0] + (i === up ? (i ? 1 : -1) * lift * .7 : 0), k[1] - (i === up ? lift * .8 : 0)]) as [Point, Point];
    bob -= Math.abs(swing) * 13;
    lean += swing * 3.5;
    if (now.arms === 'rest') {lh = [lh[0] + swing * 42, lh[1] - Math.abs(swing) * 12]; rh = [rh[0] + swing * 42, rh[1] - Math.abs(swing) * 12];}
  }
  if (how.sit) {bob += 56; knees = [[108, 482], [292, 482]]; feet = [[124, GROUND], [276, GROUND]];}
  if (how.shake) {
    const s = Math.sin(t * 38) * how.shake;
    lh = [lh[0] + s * 26, lh[1] + Math.cos(t * 31) * how.shake * 18]; tilt += s * 3;
  }
  const since = t - changed;
  const stretch = since >= 0 && since < .32 ? 1 + Math.sin(since / .32 * Math.PI * 2) * .09 * (1 - since / .32) * 1.6 : 1;
  return {face: now.face, blink: (t + seed * 1.3 + 1) % 2.9 < .12, le, lh, re, rh, knees, feet, lean, tilt, look, bob, stretch};
}

/** Where a hand is in the 3D world, for a character standing at `at`, so a thing can be put in it. */
export function handWorld(at: [number, number, number], size: number, p: Pose, hand: 'l' | 'r'): [number, number, number] {
  const [hx, hy] = hand === 'l' ? p.lh : p.rh;
  const a = p.lean * Math.PI / 180, dx = hx - 200, dy = hy + p.bob - GROUND;
  const x = 200 + dx * Math.cos(a) - dy * Math.sin(a), y = GROUND + dx * Math.sin(a) + dy * Math.cos(a);
  return [at[0] + (x - 200) / 400 * 1.42 * size, at[1] + 1.02 * size + (300 - y) / 600 * 2.13 * size, at[2] + .04];
}
