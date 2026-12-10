// Facial acting shared by Noa and cast. Presets are V4's (FacialExpression.ts) so Noa's faces are unchanged;
// V5 adds blending between ANY two emotions, seeded non-periodic blinks, gaze and lip sync.

// left outer/inner brow, right inner/outer brow, eye, lid, mouth curve, tilt, width
const PRESETS: Record<string, number[]> = {
  neutral: [89, 89, 89, 92, 16, -8, 171, 0, 17],
  curious: [80, 91, 87, 96, 18, -10, 173, -4, 16],
  sad: [99, 82, 82, 99, 12, -3, 158, -5, 15],
  angry: [80, 101, 101, 80, 10, 3, 160, 3, 15],
  fear: [94, 77, 77, 94, 23, -12, 158, -3, 13],
  shocked: [75, 75, 75, 75, 23, -13, 168, 0, 17],
  hopeful: [86, 82, 82, 86, 17, -9, 181, -2, 18],
  happy: [85, 85, 85, 85, 13, -5, 185, 0, 19],
  determined: [82, 96, 96, 82, 12, 0, 169, 2, 16],
};
const ALIASES: Record<string, string> = {curiosity: 'curious', worried: 'sad', guilty: 'sad', sadness: 'sad', concerned: 'sad', anger: 'angry', frustrated: 'angry', afraid: 'fear', fearful: 'fear', surprised: 'shocked', shock: 'shocked', hope: 'hopeful', excited: 'happy', happiness: 'happy', determination: 'determined', serious: 'determined', thinking: 'curious'};
export const canonEmotion = (e: string) => {const k = e.toLowerCase().trim(); return PRESETS[ALIASES[k] ?? k] ? (ALIASES[k] ?? k) : 'neutral';};
const OPEN_MOUTH = new Set(['shocked', 'fear']);

export type Face = {b0: number; b1: number; b2: number; b3: number; eye: number; lid: number; mouth: number; tilt: number; width: number; openMouth: boolean};
const toFace = (v: number[], open: boolean): Face => ({b0: v[0], b1: v[1], b2: v[2], b3: v[3], eye: v[4], lid: v[5], mouth: v[6], tilt: v[7], width: v[8], openMouth: open});

export type EmotionKey = {f: number; e: string};
const BLEND = 7; // frames to move between emotions

/** Face at frame f from an emotion timeline (keys sorted by frame). Override (from actions) wins by weight. */
export function faceAt(keys: EmotionKey[], f: number, override?: {e: string; w: number}): Face {
  const ks = keys.length ? keys : [{f: 0, e: 'neutral'}];
  let i = 0; while (i + 1 < ks.length && ks[i + 1].f <= f) i++;
  const cur = PRESETS[canonEmotion(ks[i].e)], prev = PRESETS[canonEmotion(i > 0 ? ks[i - 1].e : ks[i].e)];
  const k = i > 0 ? Math.max(0, Math.min(1, (f - ks[i].f) / BLEND)) : 1;
  const s = k * k * (3 - 2 * k);
  let v = cur.map((c, j) => prev[j] + (c - prev[j]) * s);
  let open = OPEN_MOUTH.has(canonEmotion(s > .5 ? ks[i].e : (i > 0 ? ks[i - 1].e : ks[i].e)));
  if (override && override.w > 0) {
    const o = PRESETS[canonEmotion(override.e)], w = override.w;
    v = v.map((c, j) => c + (o[j] - c) * w);
    if (w > .5) open = OPEN_MOUTH.has(canonEmotion(override.e));
  }
  return toFace(v, open);
}
export const NEUTRAL_FACE = toFace(PRESETS.neutral, false);

// ---- deterministic randomness
export function hash(n: number) {let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296;}
/** Smooth 1D value noise in [-1, 1]; non-periodic. */
export function noise(seed: number, t: number) {
  const i = Math.floor(t), fr = t - i, u = fr * fr * (3 - 2 * fr);
  const a = hash(seed * 7919 + i) * 2 - 1, b = hash(seed * 7919 + i + 1) * 2 - 1;
  return a + (b - a) * u;
}
/** Two octaves, roughly [-1, 1]. */
export const noise2 = (seed: number, t: number) => .7 * noise(seed, t) + .3 * noise(seed + 101, t * 2.7);

/** Eye openness 0.05..1 with seeded intervals 2.2-5 s, 4-frame blinks, occasional double blink. */
export function blinkAt(seed: number, f: number, fps = 30) {
  let t = hash(seed) * 1.5 * fps, n = 0;
  while (t <= f + 4 && n < 500) {
    const d = f - t;
    if (d >= 0 && d < 4) return Math.max(.05, Math.abs(d - 1.5) / 1.5);
    if (hash(seed + n * 31) < .15) {const d2 = f - (t + 6); if (d2 >= 0 && d2 < 4) return Math.max(.05, Math.abs(d2 - 1.5) / 1.5);}
    t += (2.2 + hash(seed + n * 17) * 2.8) * fps; n++;
  }
  return 1;
}

// ---- lip sync (ported from V4 LipSync.ts letter visemes)
type Word = {text: string; start: number; end: number};
const SHAPES: Record<string, [number, number]> = {REST: [.75, .1], A: [.9, 1], E: [1.3, .4], O: [.65, .95], U: [.45, .65], MBP: [.9, .05], FV: [1, .3]};
function viseme(time: number, words: Word[]) {
  const w = words.find(x => time >= x.start && time < x.end);
  if (!w) return 'REST';
  const letters = w.text.toLowerCase().replace(/[^a-z]/g, '');
  const v: string[] = [];
  for (const c of letters) v.push('mbp'.includes(c) ? 'MBP' : 'fv'.includes(c) ? 'FV' : c === 'a' ? 'A' : 'eiy'.includes(c) ? 'E' : c === 'o' ? 'O' : 'uw'.includes(c) ? 'U' : '');
  const vs = v.filter(Boolean); const list = vs.length ? vs : ['E'];
  const pr = Math.max(0, Math.min(.9999, (time - w.start) / Math.max(.01, w.end - w.start)));
  return list[Math.floor(pr * list.length)];
}
export function lipAt(words: Word[], f: number, fps = 30) {
  let wd = 0, ht = 0, tot = 0;
  for (let i = -2; i <= 2; i++) {const k = 3 - Math.abs(i); const s = SHAPES[viseme((f + i) / fps, words)]; wd += s[0] * k; ht += s[1] * k; tot += k;}
  return {speaking: viseme(f / fps, words) !== 'REST', width: wd / tot, open: ht / tot};
}
