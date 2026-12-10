// Procedural SFX + ambience generator. Every file is synthesized here from code, so the project owns it and
// releases it as CC0-1.0. No downloads. Output: m3/public/sfx/*.wav + manifest.json.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sfx');
const SR = 44100;

function rng(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}
function biquad(type, f0, q = .707) {
  const w = 2 * Math.PI * f0 / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') {b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2;}
  else if (type === 'hp') {b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2;}
  else {b0 = al; b1 = 0; b2 = -al;} // band-pass (0 dB peak)
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => {const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;};
}
const buf = sec => new Float32Array(Math.round(sec * SR));
function normalize(a, peak = .85) {let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); const k = m ? peak / m : 1; for (let i = 0; i < a.length; i++) a[i] *= k; return a;}
function fadeEdges(a, ms = 4) {const n = Math.round(ms / 1000 * SR); for (let i = 0; i < n && i < a.length; i++) {const g = i / n; a[i] *= g; a[a.length - 1 - i] *= g;} return a;}
function writeWav(file, a) {
  const d = Buffer.alloc(44 + a.length * 2);
  d.write('RIFF', 0); d.writeUInt32LE(36 + a.length * 2, 4); d.write('WAVE', 8); d.write('fmt ', 12);
  d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22); d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34);
  d.write('data', 36); d.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) d.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(a[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, d);
}
// ---- building blocks
function noiseBurst(a, r, at, dur, filt, gain = 1, attack = .002) {
  const s = Math.round(at * SR), n = Math.round(dur * SR);
  for (let i = 0; i < n && s + i < a.length; i++) {const t = i / SR; const env = Math.min(1, t / attack) * Math.exp(-t / (dur / 4)); a[s + i] += filt(r() * 2 - 1) * env * gain;}
}
function partials(a, at, freqs, decay, gain = 1, r = Math.random) {
  const s = Math.round(at * SR);
  for (const [k, f] of freqs.entries()) {
    const ph = r() * 6.28, dk = decay * (1 - k * .12);
    for (let i = 0; i < a.length - s; i++) {const t = i / SR; const e = Math.exp(-t / dk); if (e < .001) break; a[s + i] += Math.sin(ph + 2 * Math.PI * f * t) * e * gain / (k + 1);}
  }
}

const SOUNDS = {
  step_concrete: (r) => {const a = buf(.22); noiseBurst(a, r, 0, .05, biquad('lp', 500 + r() * 200), 1.2); partials(a, 0, [85 + r() * 25], .035, .9, r); noiseBurst(a, r, .015, .09, biquad('hp', 2500), .25); return a;},
  step_floor: (r) => {const a = buf(.2); noiseBurst(a, r, 0, .04, biquad('lp', 900), 1); partials(a, 0, [110 + r() * 30, 420], .03, .6, r); noiseBurst(a, r, .002, .015, biquad('hp', 4000), .5); return a;},
  step_water: (r) => {const a = buf(.55); noiseBurst(a, r, 0, .3 + r() * .1, biquad('bp', 700 + r() * 400, .9), 1.3, .03); noiseBurst(a, r, .05, .25, biquad('lp', 350), .8, .02);
    for (let i = 0; i < 6; i++) {const at = .08 + r() * .3, f = 500 + r() * 900; const s = Math.round(at * SR); for (let j = 0; j < .04 * SR && s + j < a.length; j++) {const t = j / SR; a[s + j] += Math.sin(2 * Math.PI * (f + 6000 * t) * t) * Math.exp(-t / .01) * .25;}} return a;},
  step_mud: (r) => {const a = buf(.35); noiseBurst(a, r, 0, .18, biquad('bp', 450 + r() * 150, 1.4), 1.1, .015); partials(a, 0, [70 + r() * 15], .05, .7, r); return a;},
  paper: (r) => {const a = buf(.32); const hp = biquad('bp', 3500, .7); let t = 0; while (t < .27) {noiseBurst(a, r, t, .006 + r() * .012, hp, .6 + r() * .6, .0005); t += .006 + r() * .022;} return a;},
  bill_flick: (r) => {const a = buf(.12); noiseBurst(a, r, 0, .012, biquad('hp', 3000), 1.4, .0003); const bp = biquad('bp', 4500, .8); let t = .01; while (t < .08) {noiseBurst(a, r, t, .004, bp, .5, .0003); t += .005 + r() * .01;} return a;},
  coin_clink: (r) => {const a = buf(.45); const k = .9 + r() * .2; partials(a, 0, [2900 * k, 4380 * k, 6150 * k, 7930 * k], .12 + r() * .06, .9, r); noiseBurst(a, r, 0, .004, biquad('hp', 5000), .6, .0002); return a;},
  plate_clink: (r) => {const a = buf(.5); partials(a, 0, [1850, 3120, 5230], .16, .8, r); noiseBurst(a, r, 0, .005, biquad('hp', 3000), .4, .0002); return a;},
  rice_pour: (r) => {const a = buf(.6); const bp = biquad('bp', 2400, 1.2); for (let i = 0; i < 260; i++) noiseBurst(a, r, Math.pow(r(), .7) * .5, .003, bp, .25 + r() * .3, .0002); return a;},
  grab_soft: (r) => {const a = buf(.18); noiseBurst(a, r, 0, .06, biquad('bp', 900, .8), 1, .004); return a;},
  cloth_swish: (r) => {const a = buf(.3); const n = a.length; let f = biquad('bp', 700, 1.2); for (let i = 0; i < n; i++) {const t = i / n; if (i % 256 === 0) f = ((fc) => {const g = biquad('bp', fc, 1.2); return g;})(600 + 2200 * t); a[i] = f(r() * 2 - 1) * Math.sin(Math.PI * t) ** 2;} return a;},
  whoosh_short: (r) => {const a = buf(.35); const n = a.length; let f; for (let i = 0; i < n; i++) {const t = i / n; if (i % 256 === 0) f = biquad('bp', 300 + 1400 * t * t, 1.5); a[i] = f(r() * 2 - 1) * Math.sin(Math.PI * t) ** 3;} return a;},
  chair_creak: (r) => {const a = buf(.45); const bp = biquad('bp', 900, 3); let ph = 0; for (let i = 0; i < a.length; i++) {const t = i / SR; const fr = 190 + 60 * Math.sin(t * 9) + r() * 25; ph += fr / SR; const saw = (ph % 1) * 2 - 1; a[i] = bp(saw) * Math.sin(Math.PI * t / .45) * (0.6 + .4 * r());} return a;},
  tap_wood: (r) => {const a = buf(.15); partials(a, 0, [1150 + r() * 120, 2380], .025, 1, r); noiseBurst(a, r, 0, .003, biquad('hp', 3000), .6, .0002); return a;},
  paper_flip: (r) => {const a = buf(.4); const bp = biquad('bp', 2800, .7); let t = 0; while (t < .3) {noiseBurst(a, r, t, .01 + r() * .015, bp, .5, .001); t += .008 + r() * .02;} noiseBurst(a, r, .05, .25, biquad('bp', 600, 1), .5, .05); return a;},
  bucket_splash: (r) => {const a = buf(.9); noiseBurst(a, r, 0, .5, biquad('bp', 900, .7), 1.2, .02); noiseBurst(a, r, .1, .6, biquad('lp', 500), .7, .05); for (let i = 0; i < 12; i++) {const at = .1 + r() * .6, f = 400 + r() * 1200, s = Math.round(at * SR); for (let j = 0; j < .05 * SR && s + j < a.length; j++) {const t = j / SR; a[s + j] += Math.sin(2 * Math.PI * (f + 5000 * t) * t) * Math.exp(-t / .012) * .2;}} return a;},
  // ---- ambience beds (12 s, crossfaded to loop seamlessly)
  amb_night: (r) => {const a = buf(12.5); const lp = biquad('lp', 260); for (let i = 0; i < a.length; i++) a[i] = lp(r() * 2 - 1) * .5;
    for (const [rate, f, g] of [[.9, 4650, .22], [1.3, 5120, .15], [.7, 3980, .12]]) {let t = r(); while (t < 12.4) {for (let k = 0; k < 3; k++) {const s = Math.round((t + k * .045) * SR); for (let j = 0; j < .028 * SR && s + j < a.length; j++) {const tt = j / SR; a[s + j] += Math.sin(2 * Math.PI * f * tt) * Math.sin(Math.PI * tt / .028) * g;}} t += rate * (.8 + r() * .5);}}
    return a;},
  amb_kitchen: (r) => {const a = buf(12.5); const lp = biquad('lp', 180); for (let i = 0; i < a.length; i++) {const t = i / SR; a[i] = lp(r() * 2 - 1) * .7 + (Math.sin(2 * Math.PI * 60 * t) * .05 + Math.sin(2 * Math.PI * 120 * t) * .03) * (1 + .1 * Math.sin(t * .7));}
    for (let t = .3; t < 12.4; t += 1) partials(a, t, [3200, 5100], .008, .12, r); return a;},
};
const VARIANTS = {step_concrete: 4, step_floor: 3, step_water: 4, step_mud: 3, paper: 3, bill_flick: 3, coin_clink: 4, plate_clink: 2, rice_pour: 1, grab_soft: 3, cloth_swish: 2, whoosh_short: 2, chair_creak: 2, tap_wood: 3, paper_flip: 2, bucket_splash: 2, amb_night: 1, amb_kitchen: 1};

function loopify(a, xf = 0.5) {
  const n = Math.round(xf * SR), out = a.slice(0, a.length - n);
  for (let i = 0; i < n; i++) {const g = i / n; out[i] = out[i] * g + a[a.length - n + i] * (1 - g);}
  return out;
}

fs.mkdirSync(OUT, {recursive: true});
const manifest = {license: 'CC0-1.0', author: 'Noa V5 project (procedurally synthesized by m3/audio/synth.mjs)', sampleRate: SR, sounds: {}};
let seed = 1000;
for (const [id, make] of Object.entries(SOUNDS)) {
  const files = [];
  for (let v = 0; v < VARIANTS[id]; v++) {
    let a = make(rng(seed++ * 7919));
    if (id.startsWith('amb_')) a = loopify(a); else fadeEdges(a);
    normalize(a, id.startsWith('amb_') ? .5 : .85);
    const file = `${id}_${v}.wav`;
    writeWav(path.join(OUT, file), a);
    files.push(file);
  }
  manifest.sounds[id] = {files, license: 'CC0-1.0', loop: id.startsWith('amb_')};
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Wrote ${Object.values(manifest.sounds).reduce((n, s) => n + s.files.length, 0)} files to ${OUT}`);
