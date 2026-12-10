// V5.5 animal sounds: every file is SYNTHESIZED here from code (source-filter voices: pulse / noise sources through
// formant filters with pitch and amplitude contours). No recordings, no downloads, no third-party material: the project
// owns them and releases them as CC0-1.0. Output: v55/public/sfx/animals/*.wav + manifest.json (with SHA-256).
//   node v55/audio/animals-synth.mjs
// NOTE: generated and measured (duration, peak, RMS) only - NOT auditioned by Claude (no audio listening).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'sfx', 'animals');
const SR = 44100;
function rng(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}
function biquad(type, f0, q = .707) {
  const w = 2 * Math.PI * Math.min(f0, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') {b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2;} else if (type === 'hp') {b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2;} else {b0 = al; b1 = 0; b2 = -al;}
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => {const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;};
}
const buf = sec => new Float32Array(Math.round(sec * SR));
function normalize(a, peak = .8) {let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); const k = m ? peak / m : 1; for (let i = 0; i < a.length; i++) a[i] *= k; return a;}
function fade(a, ms = 6) {const n = Math.round(ms / 1000 * SR); for (let i = 0; i < n && i < a.length; i++) {const g = i / n; a[i] *= g; a[a.length - 1 - i] *= g;} return a;}
function writeWav(file, a) {
  const d = Buffer.alloc(44 + a.length * 2);
  d.write('RIFF', 0); d.writeUInt32LE(36 + a.length * 2, 4); d.write('WAVE', 8); d.write('fmt ', 12); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22);
  d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) d.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(a[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, d);
}
const lerpK = (keys, u) => {for (let i = 0; i + 1 < keys.length; i++) if (u <= keys[i + 1][0]) {const [u0, v0] = keys[i], [u1, v1] = keys[i + 1]; return v0 + (v1 - v0) * (u - u0) / Math.max(1e-6, u1 - u0);} return keys[keys.length - 1][1];};

/** Voice: pulse source (pitch contour, hz keys over 0..1) + breath noise through 2-3 formant band-passes (keys too). */
function voice(a, at, dur, o) {
  const r = rng(o.seed ?? 7), s0 = Math.round(at * SR), n = Math.round(dur * SR);
  const F = o.formants.map(fk => ({fk, flt: null, last: -1}));
  let ph = 0;
  for (let i = 0; i < n && s0 + i < a.length; i++) {
    const u = i / n, t = i / SR;
    const f0 = lerpK(o.pitch, u) * (1 + (o.vib ?? 0) * Math.sin(2 * Math.PI * (o.vibHz ?? 6) * t));
    ph += f0 / SR; if (ph > 1) ph -= 1;
    const pulse = (ph < (o.open ?? .4) ? Math.sin(Math.PI * ph / (o.open ?? .4)) : 0) * 2 - .6;   // glottal-like pulse
    const src = pulse * (1 - (o.noise ?? .15)) + (r() * 2 - 1) * (o.noise ?? .15);
    let out = 0;
    for (const fm of F) {
      const fc = lerpK(fm.fk.f, u);
      if (!fm.flt || Math.abs(fc - fm.last) > 15) {fm.flt = biquad('bp', fc, fm.fk.q ?? 5); fm.last = fc;}
      out += fm.flt(src) * (fm.fk.g ?? 1);
    }
    const env = lerpK(o.env, u) * (o.trem ? .6 + .4 * Math.sin(2 * Math.PI * o.trem * t) : 1);
    a[s0 + i] += out * env * (o.gain ?? 1);
  }
}
function noiseHit(a, at, dur, f0, q, gain, seed = 3, decay = .25) {
  const r = rng(seed), flt = biquad('bp', f0, q), s0 = Math.round(at * SR), n = Math.round(dur * SR);
  for (let i = 0; i < n && s0 + i < a.length; i++) {const t = i / SR; a[s0 + i] += flt(r() * 2 - 1) * Math.min(1, t / .004) * Math.exp(-t / (dur * decay)) * gain;}
}
const S = {};
S.dog_bark = () => {const a = buf(.32); voice(a, .01, .2, {pitch: [[0, 420], [.3, 520], [1, 260]], formants: [{f: [[0, 700], [1, 600]], q: 3, g: 1.2}, {f: [[0, 1500], [1, 1200]], q: 4}, {f: [[0, 2600], [1, 2400]], q: 5, g: .5}], env: [[0, 0], [.08, 1], [.4, .8], [1, 0]], noise: .35, open: .3, seed: 11}); noiseHit(a, .01, .08, 1800, 1.2, .25); return a;};
S.puppy_yip = () => {const a = buf(.22); voice(a, .01, .13, {pitch: [[0, 900], [.3, 1100], [1, 700]], formants: [{f: [[0, 1100], [1, 900]], q: 3}, {f: [[0, 2400], [1, 2000]], q: 5}], env: [[0, 0], [.1, 1], [1, 0]], noise: .2, seed: 12}); return a;};
S.dog_whimper = () => {const a = buf(.85); voice(a, .02, .75, {pitch: [[0, 950], [.5, 1150], [1, 820]], vib: .03, vibHz: 7, formants: [{f: [[0, 1200], [1, 1000]], q: 6}, {f: [[0, 2800], [1, 2500]], q: 8, g: .4}], env: [[0, 0], [.15, .8], [.7, .6], [1, 0]], noise: .1, open: .5, seed: 13}); return a;};
S.cat_meow = () => {const a = buf(.8); voice(a, .02, .72, {pitch: [[0, 520], [.35, 720], [.7, 620], [1, 430]], formants: [{f: [[0, 420], [.4, 850], [1, 520]], q: 4, g: 1.1}, {f: [[0, 2100], [.4, 1400], [1, 950]], q: 5}, {f: [[0, 3200], [1, 2900]], q: 6, g: .3}], env: [[0, 0], [.1, .9], [.6, 1], [1, 0]], noise: .08, open: .45, seed: 14}); return a;};
S.cat_purr = () => {const a = buf(1.6), r = rng(15), lp = biquad('lp', 380, .9); for (let i = 0; i < a.length; i++) {const t = i / SR; const am = Math.pow(Math.max(0, Math.sin(2 * Math.PI * 26 * t)), 2); a[i] = lp(r() * 2 - 1) * am * (.8 + .2 * Math.sin(2 * Math.PI * .7 * t));} return a;};
S.hen_cluck = () => {const a = buf(.2); voice(a, .01, .11, {pitch: [[0, 330], [1, 280]], formants: [{f: [[0, 800], [1, 700]], q: 3}, {f: [[0, 1900], [1, 1700]], q: 5}], env: [[0, 0], [.1, 1], [1, 0]], noise: .3, seed: 16}); return a;};
S.rooster_crow = () => {
  const a = buf(1.6);
  const seg = [[.02, .14, 520, 600], [.18, .12, 600, 650], [.32, .2, 640, 700], [.56, .9, 720, 420]];
  for (const [at, d, p0, p1] of seg) voice(a, at, d, {pitch: [[0, p0], [.3, Math.max(p0, p1) * 1.05], [1, p1]], formants: [{f: [[0, 900], [1, 800]], q: 3, g: 1.1}, {f: [[0, 1800], [1, 1500]], q: 4}, {f: [[0, 3000], [1, 2700]], q: 6, g: .4}], env: [[0, 0], [.08, 1], [.75, .9], [1, 0]], noise: .18, open: .35, seed: 17 + at * 100});
  return a;
};
S.bird_chirp = () => {const a = buf(.16); for (let i = 0; i < a.length; i++) {const t = i / SR, u = t / .12; if (u > 1) break; const f = 3600 + 1600 * u + 300 * Math.sin(2 * Math.PI * 40 * t); a[i] = Math.sin(2 * Math.PI * f * t) * Math.sin(Math.PI * u) ** 2;} return a;};
S.wing_flap = () => {const a = buf(.36); for (let k = 0; k < 3; k++) noiseHit(a, .01 + k * .1, .09, 900 + k * 150, .8, .8, 20 + k, .35); return a;};
S.cow_moo = () => {const a = buf(1.6); voice(a, .03, 1.45, {pitch: [[0, 125], [.3, 150], [.8, 140], [1, 105]], formants: [{f: [[0, 300], [.3, 520], [1, 450]], q: 4, g: 1.3}, {f: [[0, 900], [.3, 1000], [1, 800]], q: 5}, {f: [[0, 2400], [1, 2200]], q: 7, g: .2}], env: [[0, 0], [.12, .9], [.8, 1], [1, 0]], noise: .06, open: .5, seed: 21}); return a;};
S.carabao_low = () => {const a = buf(1.3); voice(a, .03, 1.15, {pitch: [[0, 92], [.4, 112], [1, 85]], formants: [{f: [[0, 280], [.4, 420], [1, 360]], q: 4, g: 1.4}, {f: [[0, 750], [1, 650]], q: 5}], env: [[0, 0], [.15, .9], [.85, 1], [1, 0]], noise: .1, open: .55, seed: 22}); return a;};
S.pig_oink = () => {const a = buf(.42); for (const at of [.01, .2]) voice(a, at, .16, {pitch: [[0, 210], [.4, 240], [1, 170]], formants: [{f: [[0, 600], [1, 520]], q: 3, g: 1.2}, {f: [[0, 1250], [1, 1100]], q: 4}], env: [[0, 0], [.15, 1], [1, 0]], noise: .45, open: .25, seed: 23 + at * 50}); return a;};
S.goat_bleat = () => {const a = buf(.9); voice(a, .02, .8, {pitch: [[0, 360], [.2, 420], [1, 320]], formants: [{f: [[0, 850], [1, 760]], q: 4}, {f: [[0, 2200], [1, 1900]], q: 5}], env: [[0, 0], [.1, 1], [.8, .8], [1, 0]], trem: 9, noise: .12, open: .4, seed: 24}); return a;};
S.birds_ambience = () => {const a = buf(6), r = rng(30), ch = S.bird_chirp(); for (let k = 0; k < 16; k++) {const at = Math.round(r() * (a.length - ch.length)), g = .25 + r() * .5; for (let i = 0; i < ch.length; i++) a[at + i] += ch[i] * g;} return a;};

fs.mkdirSync(OUT, {recursive: true});
const manifest = {generator: 'v55/audio/animals-synth.mjs', license: 'CC0-1.0 (synthesized by project code; no third-party material)', auditioned: false, files: {}};
for (const [id, make] of Object.entries(S)) {
  const a = fade(normalize(make(), id === 'birds_ambience' || id === 'cat_purr' ? .5 : .8));
  const file = path.join(OUT, `${id}.wav`); writeWav(file, a);
  let pk = 0, ss = 0; for (const v of a) {pk = Math.max(pk, Math.abs(v)); ss += v * v;}
  manifest.files[id] = {file: `sfx/animals/${id}.wav`, seconds: +(a.length / SR).toFixed(3), peakDb: +(20 * Math.log10(pk)).toFixed(1), rmsDb: +(10 * Math.log10(ss / a.length)).toFixed(1), sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
console.log(Object.keys(manifest.files).length, 'files ->', OUT);
