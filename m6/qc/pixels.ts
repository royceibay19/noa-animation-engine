// M6 pixel QC (pure, works on 8-bit grayscale buffers - produced by ffmpeg from rendered stills / videos).
// Lighting: exposure (mean), contrast (std), clipping, sharpness (Laplacian variance). Visual repetition:
// 64-bit difference hash (dHash) + Hamming distance. Exposure correction = brightness factor toward a target.
export type Gray = {w: number; h: number; px: Uint8Array | number[]};
export type Light = {mean: number; std: number; dark: number; bright: number; sharp: number};

export function light(g: Gray): Light {
  const n = g.w * g.h; let s = 0, s2 = 0, dark = 0, bright = 0;
  for (let i = 0; i < n; i++) {const v = g.px[i] / 255; s += v; s2 += v * v; if (v < .03) dark++; if (v > .98) bright++;}
  const mean = s / n, std = Math.sqrt(Math.max(0, s2 / n - mean * mean));
  let lap = 0, lap2 = 0, m = 0;
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    const i = y * g.w + x, L = 4 * g.px[i] - g.px[i - 1] - g.px[i + 1] - g.px[i - g.w] - g.px[i + g.w];
    lap += L; lap2 += L * L; m++;
  }
  const sharp = m ? lap2 / m - (lap / m) ** 2 : 0;
  return {mean: +mean.toFixed(4), std: +std.toFixed(4), dark: +(dark / n).toFixed(4), bright: +(bright / n).toFixed(4), sharp: +sharp.toFixed(1)};
}

/** Lighting thresholds for story shots (the stylised look is dark-ish at night; these are "unreadable" limits). */
export const LIGHT = {minMean: .16, maxMean: .85, target: [.30, .74] as [number, number], minStd: .10, maxDark: .35, maxBright: .08, maxJump: .16, minSharp: 18};

export function lightingIssues(l: Light): string[] {
  const out: string[] = [];
  if (l.mean < LIGHT.minMean) out.push(`too dark (mean ${l.mean})`);
  if (l.mean > LIGHT.maxMean) out.push(`too bright (mean ${l.mean})`);
  if (l.std < LIGHT.minStd) out.push(`flat / muddy (contrast ${l.std})`);
  if (l.dark > LIGHT.maxDark) out.push(`${Math.round(l.dark * 100)}% crushed blacks`);
  if (l.bright > LIGHT.maxBright) out.push(`${Math.round(l.bright * 100)}% clipped highlights`);
  return out;
}
/** Brightness factor bringing a shot into the target band (1 = no change), clamped to a safe range. */
export function exposureFor(l: Light): number {
  const [lo, hi] = LIGHT.target;
  const k = l.mean < lo ? lo / Math.max(.02, l.mean) : l.mean > hi ? hi / l.mean : 1;
  return +Math.max(.8, Math.min(1.45, k)).toFixed(3);
}

/** 64-bit dHash: downsample to 9x8 by area average, compare horizontal neighbours. Returns 16 hex chars. */
export function dhash(g: Gray): string {
  const W = 9, H = 8, cells: number[] = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const x0 = Math.floor(x * g.w / W), x1 = Math.max(x0 + 1, Math.floor((x + 1) * g.w / W)), y0 = Math.floor(y * g.h / H), y1 = Math.max(y0 + 1, Math.floor((y + 1) * g.h / H));
    let s = 0, n = 0; for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {s += g.px[yy * g.w + xx]; n++;}
    cells.push(s / n);
  }
  let bits = '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W - 1; x++) bits += cells[y * W + x] > cells[y * W + x + 1] ? '1' : '0';
  let hex = ''; for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}
export function hamming(a: string, b: string): number {
  let d = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) {let x = parseInt(a[i], 16) ^ parseInt(b[i], 16); while (x) {d += x & 1; x >>= 1;}}
  return d;
}
/** Mean absolute difference of two equally sized frames (0..1): ~0 means a frozen picture. */
export function frameDiff(a: Gray, b: Gray): number {let s = 0; for (let i = 0; i < a.px.length; i++) s += Math.abs(a.px[i] - b.px[i]); return s / a.px.length / 255;}

export const NEAR_DUP = 6;   // dHash bits: <= 6 of 64 differ -> the two pictures look the same

export type Shot = {key: string; hash: string; story?: string};
/** Near-identical pairs inside one video and against the visual history of OTHER stories. */
export function repetition(shots: Shot[], history: Shot[] = [], maxBits = NEAR_DUP): {within: [string, string, number][]; across: [string, string, number][]} {
  const within: [string, string, number][] = [], across: [string, string, number][] = [];
  for (let i = 0; i < shots.length; i++) for (let j = i + 1; j < shots.length; j++) {const d = hamming(shots[i].hash, shots[j].hash); if (d <= maxBits) within.push([shots[i].key, shots[j].key, d]);}
  for (const s of shots) for (const h of history) if (h.story !== s.story) {const d = hamming(s.hash, h.hash); if (d <= maxBits) across.push([s.key, h.key, d]);}
  return {within, across};
}
/** Contrast factor for a flat / muddy shot (1 = no change): stretches the measured spread up to the minimum. */
export function contrastFor(l: Light): number {
  return l.std >= LIGHT.minStd ? 1 : +Math.max(1, Math.min(1.35, LIGHT.minStd * 1.15 / Math.max(.03, l.std))).toFixed(3);
}
