// V5.8 Phase 5 narrator timing (Noa, INSET mode, the approved V5.6 rig and drawing are reused unchanged):
//  - the approved narration WAV is decoded READ-ONLY into a 10 ms RMS envelope (the file is never written);
//  - mouth word windows: each speech.json word edge may snap to the real voice onset / offset found within +-80 ms (energy above the
//    noise floor + 15 dB). The refined windows are ADOPTED ONLY IF mouth-vs-voice agreement over all frames improves; speech.json
//    itself is never changed (the refined copy only drives Noa's mouth);
//  - blinks: scheduled into pauses / sentence ends (>= 1.8 s apart, gaps > 4.5 s filled at the quietest word boundary), never inside a
//    word onset; the renderer fork NarratorInset5 uses this schedule instead of the seeded random blink;
//  - silent story actors never get words (Lito does not lip-sync the narrator).
import fs from 'node:fs';
import {lipAt} from '../../m3/rig/face.ts';

export function readWav(file) {   // PCM 16-bit little endian, any channel count -> mono float
  const b = fs.readFileSync(file); let o = 12, fmt = null, data = null;
  while (o + 8 <= b.length) {const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4); if (id === 'fmt ') fmt = {ch: b.readUInt16LE(o + 10), sr: b.readUInt32LE(o + 12), bits: b.readUInt16LE(o + 22)}; if (id === 'data') data = b.subarray(o + 8, o + 8 + n); o += 8 + n + (n & 1);}
  if (!fmt || !data || fmt.bits !== 16) throw Error('unsupported wav ' + file);
  const n = Math.floor(data.length / 2 / fmt.ch), x = new Float32Array(n);
  for (let i = 0; i < n; i++) {let s = 0; for (let c = 0; c < fmt.ch; c++) s += data.readInt16LE((i * fmt.ch + c) * 2); x[i] = s / fmt.ch / 32768;}
  return {sr: fmt.sr, x, duration: n / fmt.sr};
}
/** 10 ms RMS envelope in dBFS + an adaptive voice threshold (10th percentile floor + 15 dB, at least -50 dBFS) */
export function envelope(w, hop = .01) {
  const H = Math.round(w.sr * hop), n = Math.floor(w.x.length / H), db = new Float32Array(n);
  for (let i = 0; i < n; i++) {let s = 0; for (let k = 0; k < H; k++) {const v = w.x[i * H + k]; s += v * v;} db[i] = 10 * Math.log10(s / H + 1e-12);}
  const sorted = [...db].sort((a, b) => a - b), floor = sorted[Math.floor(n * .1)];
  return {hop, db, floor, thr: Math.max(-50, floor + 15)};
}
/** audio activity per video frame (any 10 ms window of the frame above threshold) */
export function activeFrames(env, frames, fps = 30) {
  const out = new Uint8Array(frames);
  for (let f = 0; f < frames; f++) {const a = Math.floor(f / fps / env.hop), b = Math.floor((f + 1) / fps / env.hop); for (let i = a; i < b && i < env.db.length; i++) if (env.db[i] > env.thr) {out[f] = 1; break;}}
  return out;
}
export function refineWords(words, env, win = .08) {
  const on = t => env.db[Math.round(t / env.hop)] > env.thr;
  return words.map((w, i) => {
    let s = w.start, e = w.end;
    let bs = Infinity; for (let t = Math.max(env.hop, w.start - win); t <= w.start + win; t += env.hop) if (on(t) && !on(t - env.hop) && Math.abs(t - w.start) < Math.abs(bs - w.start)) bs = t;   // nearest RISING edge
    let be = Infinity; for (let t = w.end - win; t <= w.end + win; t += env.hop) if (!on(t) && on(t - env.hop) && Math.abs(t - w.end) < Math.abs(be - w.end)) be = t;   // nearest FALLING edge
    if (bs < Infinity) s = +bs.toFixed(3); if (be < Infinity) e = +be.toFixed(3);
    const lo = i ? words[i - 1].end - win : 0, hi = words[i + 1] ? words[i + 1].start + win : Infinity;
    s = Math.max(s, lo, 0); e = Math.min(e, hi); if (e - s < .04) {s = w.start; e = w.end;}
    return {text: w.text, start: s, end: e};
  }).map((w, i, a) => w).reduce((acc, w, i) => {   // keep order, no overlap: push the start, or (if that would collapse the word) trim the previous word instead
    const p = acc.at(-1); if (p && w.start < p.end) {if (w.end - p.end >= .04) w = {...w, start: p.end}; else {w = {...w, start: words[i].start, end: Math.max(words[i].end, words[i].start + .04)}; acc[acc.length - 1] = {...p, end: Math.min(p.end, w.start)};}}
    acc.push(w); return acc;}, []);
}
/** mouth (performer lip function, same as the renderer) vs voice: agreement over every frame */
export function lipAgreement(words, act, fps = 30) {
  let agree = 0, openSilent = 0, closedVoice = 0; const N = act.length;
  for (let f = 0; f < N; f++) {const sp = lipAt(words, f, fps).speaking; if (sp === !!act[f]) agree++; else if (sp) openSilent++; else closedVoice++;}
  return {frames: N, agree, pct: +(100 * agree / N).toFixed(2), openSilent, closedVoice};
}
/** pauses between words >= minGap seconds (silence windows) */
export const pauses = (words, duration, minGap = .25) => {const out = []; let prev = 0; for (const w of words) {if (w.start - prev >= minGap) out.push([prev, w.start]); prev = Math.max(prev, w.end);} if (duration - prev >= minGap) out.push([prev, duration]); return out;};

export function blinkSchedule(words, duration, fps = 30) {
  const P = pauses(words, duration, .2), ends = words.filter(w => /[.?!,]$/.test(w.text)).map(w => w.end), cand = [];
  for (const [a, b] of P) cand.push({f: Math.round(a * fps) + 2, why: 'pause'});
  for (const e of ends) cand.push({f: Math.round(e * fps) + 1, why: 'phrase end'});
  const N0 = Math.round(duration * fps), on = words.map(w => Math.round(w.start * fps)), free = g => g >= 0 && g < N0 - 4 && on.every(s => Math.abs(s - g) > 2);   // never blink on a word onset
  for (let k = cand.length - 1; k >= 0; k--) if (!free(cand[k].f)) {const g = [1, 2, 3, -1, 4, 5].map(d => cand[k].f + d).find(free); if (g === undefined) cand.splice(k, 1); else cand[k].f = g;}
  cand.sort((x, y) => x.f - y.f || (x.why === 'pause' ? -1 : 1)); const out = [];
  for (const c of cand) if (!out.length || c.f - out.at(-1).f >= 54) out.push(c);   // >= 1.8 s apart
  const N = N0;
  for (let k = 0; k <= out.length; k++) {   // fill gaps longer than 4.5 s at the word boundary nearest the middle (never on a word onset)
    const a = k ? out[k - 1].f : 0, b = k < out.length ? out[k].f : N; if (b - a <= 135) continue;
    const mid = Math.round((a + b) / 2), ends = words.map(w => Math.round(w.end * fps)).filter(f => f - a >= 54 && b - f >= 54 && free(f)).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid));
    const g = ends[0] ?? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map(d => mid + d).find(free);
    if (g !== undefined) {out.splice(k, 0, {f: g, why: ends.length ? 'fill (word boundary)' : 'fill (mid-phrase)'}); k--;}
  }
  return out;
}
/** blink openness at frame f from a schedule (same 4-frame shape as the performer's blink) */
export function blink5(list, f) {for (const b of list) {const d = f - b.f; if (d >= 0 && d < 4) return Math.max(.05, Math.abs(d - 1.5) / 1.5); if (b.f > f) break;} return 1;}

export function narratorTiming(words, narrationPath, frames, fps = 30) {
  const w = readWav(narrationPath), env = envelope(w), act = activeFrames(env, frames, fps), refined = refineWords(words, env);
  const before = lipAgreement(words, act, fps), after = lipAgreement(refined, act, fps), adopt = after.pct > before.pct;
  const use = adopt ? refined : words, shifts = refined.map((r, i) => Math.abs(r.start - words[i].start) * 1000).sort((a, b) => a - b);
  return {words: use, adopted: adopt, before, after, medianShiftMs: Math.round(shifts[Math.floor(shifts.length / 2)]), maxShiftMs: Math.round(shifts.at(-1)), audio: {duration: +w.duration.toFixed(3), sr: w.sr, floorDb: +env.floor.toFixed(1), thrDb: +env.thr.toFixed(1)},
    act, env, blinks: blinkSchedule(words, w.duration, fps)};
}
