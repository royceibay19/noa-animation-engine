// M5 audio: procedurally synthesized music beds + hook SFX + room ambiences. All generated here from code
// (no downloads); released as CC0-1.0 by this project. Output: m5/public/m5audio/*.wav + manifest.json
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'm5audio');
const SR = 44100, BPM = 100, BEAT = 60 / BPM;

function rng(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}
function biquad(type, f0, q = .707) {
  const w = 2 * Math.PI * Math.min(f0, SR * .45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q);
  let b0, b1, b2; const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === 'lp') {b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2;} else if (type === 'hp') {b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2;} else {b0 = al; b1 = 0; b2 = -al;}
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => {const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;};
}
const buf = sec => new Float32Array(Math.round(sec * SR));
const midi = n => 440 * 2 ** ((n - 69) / 12);
function normalize(a, peak) {let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < a.length; i++) a[i] *= peak / m; return a;}
function fade(a, inS = .004, outS = .004) {const ni = Math.round(inS * SR), no = Math.round(outS * SR); for (let i = 0; i < ni && i < a.length; i++) a[i] *= i / ni; for (let i = 0; i < no && i < a.length; i++) a[a.length - 1 - i] *= i / no; return a;}
function writeWav(file, a) {
  const d = Buffer.alloc(44 + a.length * 2);
  d.write('RIFF', 0); d.writeUInt32LE(36 + a.length * 2, 4); d.write('WAVE', 8); d.write('fmt ', 12); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(1, 22);
  d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 2, 28); d.writeUInt16LE(2, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) d.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(a[i] * 32767))), 44 + i * 2);
  fs.writeFileSync(file, d);
}
// ---- instruments (add into buffer a at time t)
function kick(a, t, g = 1) {const s = Math.round(t * SR); let ph = 0; for (let i = 0; i < .35 * SR && s + i < a.length; i++) {const tt = i / SR, f = 50 + 110 * Math.exp(-tt * 28); ph += 2 * Math.PI * f / SR; a[s + i] += Math.sin(ph) * Math.exp(-tt * 7) * g;}}
function clap(a, t, r, g = .5) {const s = Math.round(t * SR), bp = biquad('bp', 1500, .9); for (let i = 0; i < .2 * SR && s + i < a.length; i++) {const tt = i / SR; const env = (tt < .03 ? (Math.floor(tt / .01) % 2 ? .6 : 1) : 1) * Math.exp(-tt * 18); a[s + i] += bp(r() * 2 - 1) * env * g;}}
function hat(a, t, r, g = .15, len = .05) {const s = Math.round(t * SR), hp = biquad('hp', 7000); for (let i = 0; i < len * SR && s + i < a.length; i++) a[s + i] += hp(r() * 2 - 1) * Math.exp(-i / SR * 60) * g;}
function bass(a, t, note, dur, g = .5) {const s = Math.round(t * SR), f = midi(note), lp = biquad('lp', 220); let ph = 0; for (let i = 0; i < dur * SR && s + i < a.length; i++) {ph += f / SR; const saw = (ph % 1) * 2 - 1; const env = Math.min(1, i / (.01 * SR)) * Math.min(1, (dur * SR - i) / (.05 * SR)); a[s + i] += lp(saw * .6 + Math.sin(2 * Math.PI * ph) * .4) * env * g;}}
function pad(a, t, notes, dur, g = .12, cutoff = 900) {for (const [k, n] of notes.entries()) {const s = Math.round(t * SR), lp = biquad('lp', cutoff); let p1 = 0, p2 = 0; const f = midi(n); for (let i = 0; i < dur * SR && s + i < a.length; i++) {p1 += f * 1.003 / SR; p2 += f * .997 / SR; const v = ((p1 % 1) + (p2 % 1)) - 1; const env = Math.min(1, i / (.35 * SR)) * Math.min(1, (dur * SR - i) / (.4 * SR)); a[s + i] += lp(v) * env * g / (1 + k * .3);}}}
function pluck(a, t, note, g = .18) {const s = Math.round(t * SR), f = midi(note); for (let i = 0; i < .4 * SR && s + i < a.length; i++) {const tt = i / SR; a[s + i] += (Math.sin(2 * Math.PI * f * tt) + .3 * Math.sin(4 * Math.PI * f * tt)) * Math.exp(-tt * 9) * g;}}
function bell(a, t, note, g = .12) {const s = Math.round(t * SR), f = midi(note); for (let i = 0; i < 1.2 * SR && s + i < a.length; i++) {const tt = i / SR; a[s + i] += (Math.sin(2 * Math.PI * f * tt) + .4 * Math.sin(2 * Math.PI * f * 2.76 * tt) * Math.exp(-tt * 4)) * Math.exp(-tt * 3) * g;}}
function crossLoop(a, xf = .25) {const n = Math.round(xf * SR), out = a.slice(0, a.length - n); for (let i = 0; i < n; i++) {const g = i / n; out[i] = out[i] * g + a[a.length - n + i] * (1 - g);} return out;}

// ---- music beds: 8 bars of 4 beats at 100 BPM (+ tail for the loop crossfade)
const BEDS = {
  tense: {root: [57, 53, 50, 52], chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], groove: 'half'},
  pulse: {root: [50, 46, 53, 48], chords: [[62, 65, 69], [58, 62, 65], [65, 69, 72], [60, 64, 67]], groove: 'four'},
  suspense: {root: [52, 48, 45, 47], chords: [[64, 67, 71], [60, 64, 67], [57, 60, 64], [59, 63, 66]], groove: 'sparse'},
};
function makeBed(name, seed) {
  const cfg = BEDS[name], r = rng(seed), bars = 8, len = bars * 4 * BEAT, a = buf(len + .25);
  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * 4 * BEAT, ci = bar % 4;
    pad(a, t0, cfg.chords[ci], 4 * BEAT + .1, name === 'suspense' ? .09 : .11, name === 'pulse' ? 1400 : 800);
    for (let b = 0; b < 4; b++) {
      const t = t0 + b * BEAT;
      if (cfg.groove === 'four' || (cfg.groove === 'half' && (b === 0 || b === 2)) || (cfg.groove === 'sparse' && b === 0)) kick(a, t, .9);
      if (cfg.groove !== 'sparse' && (b === 1 || b === 3)) clap(a, t, r, .3);
      bass(a, t, cfg.root[ci] - 12, BEAT * (cfg.groove === 'sparse' ? 3.8 : .9), .42);
      for (let h = 0; h < (cfg.groove === 'sparse' ? 4 : 2); h++) hat(a, t + h * BEAT / (cfg.groove === 'sparse' ? 4 : 2), r, cfg.groove === 'four' && h === 1 ? .2 : .1);
      if (name === 'pulse') pluck(a, t + BEAT / 2, cfg.chords[ci][(b + bar) % 3] + 12, .12);
    }
    if (name === 'suspense' && bar % 2 === 1) bell(a, t0 + 2 * BEAT, cfg.chords[ci][2] + 12, .1);
  }
  return normalize(crossLoop(a), .6);
}
// ---- hook SFX
const SFX = {
  impact: r => {const a = buf(1.6); kick(a, 0, 1.4); let ph = 0; for (let i = 0; i < a.length; i++) {const tt = i / SR; ph += (35 + 25 * Math.exp(-tt * 3)) / SR; a[i] += Math.sin(2 * Math.PI * ph) * Math.exp(-tt * 2.2) * .8;} const lp = biquad('lp', 900); for (let i = 0; i < .5 * SR; i++) a[i] += lp(r() * 2 - 1) * Math.exp(-i / SR * 9) * .6; return a;},
  riser: r => {const a = buf(1.25); let ph = 0; for (let i = 0; i < a.length; i++) {const tt = i / a.length; ph += (200 + 1600 * tt * tt) / SR; if (i % 128 === 0) a.f = biquad('bp', 400 + 6000 * tt * tt, 1.2); a[i] = (a.f(r() * 2 - 1) * .7 + Math.sin(2 * Math.PI * ph) * .25) * tt ** 1.6;} return a;},
  hit: r => {const a = buf(.6); kick(a, 0, 1); clap(a, 0, r, .6); return a;},
  rewind: r => {const a = buf(.32); let ph = 0; for (let i = 0; i < a.length; i++) {const tt = i / SR; ph += (1800 - 3500 * tt + 300 * Math.sin(tt * 90)) / SR; a[i] = (Math.sin(2 * Math.PI * ph) * .5 + (r() * 2 - 1) * .25) * Math.sin(Math.PI * tt / .32);} return a;},
  whoosh: r => {const a = buf(.45); for (let i = 0; i < a.length; i++) {const tt = i / a.length; if (i % 128 === 0) a.f = biquad('bp', 300 + 2500 * tt, 1.4); a[i] = a.f(r() * 2 - 1) * Math.sin(Math.PI * tt) ** 2;} return a;},
  pop: () => {const a = buf(.12); let ph = 0; for (let i = 0; i < a.length; i++) {const tt = i / SR; ph += (700 + 900 * Math.min(1, tt / .03)) / SR; a[i] = Math.sin(2 * Math.PI * ph) * Math.exp(-tt * 35);} return a;},
  tick: r => {const a = buf(.05); const hp = biquad('hp', 3000); for (let i = 0; i < a.length; i++) a[i] = hp(r() * 2 - 1) * Math.exp(-i / SR * 180); return a;},
  click: r => {const a = buf(.06); const bp = biquad('bp', 2200, 2); for (let i = 0; i < a.length; i++) a[i] = bp(r() * 2 - 1) * Math.exp(-i / SR * 120) + (i < 60 ? .5 : 0); return a;},
  bell: () => {const a = buf(1.3); bell(a, 0, 88, .6); bell(a, .12, 93, .45); return a;},
  amb_room: r => {const a = buf(12.5); const lp = biquad('lp', 160); for (let i = 0; i < a.length; i++) a[i] = lp(r() * 2 - 1) * .6; for (let k = 0; k < 9; k++) {const t = .6 + r() * 11.5, f = 2600 + r() * 1800; const s = Math.round(t * SR); for (let j = 0; j < .18 * SR && s + j < a.length; j++) {const tt = j / SR; a[s + j] += Math.sin(2 * Math.PI * (f + 900 * Math.sin(tt * 60)) * tt) * Math.sin(Math.PI * tt / .18) * .05;}} return crossLoop(a, .5);},
  amb_office: r => {const a = buf(12.5); const lp = biquad('lp', 240), bp = biquad('bp', 600, .6); for (let i = 0; i < a.length; i++) {const tt = i / SR; a[i] = lp(r() * 2 - 1) * .5 + bp(r() * 2 - 1) * .18 * (.6 + .4 * Math.sin(tt * 1.3) * Math.sin(tt * .7));}
    let t = .2; while (t < 12.3) {const s = Math.round(t * SR), hp = biquad('hp', 2500); for (let j = 0; j < .02 * SR; j++) a[s + j] += hp(r() * 2 - 1) * Math.exp(-j / SR * 250) * .12; t += .09 + r() * (r() < .15 ? 1.2 : .18);} return crossLoop(a, .5);},
};

fs.mkdirSync(OUT, {recursive: true});
const manifest = {license: 'CC0-1.0', author: 'Noa V5 project (procedurally synthesized by m5/audio/music.mjs)', sampleRate: SR, bpm: BPM, sounds: {}};
let seed = 5000;
for (const name of Object.keys(BEDS)) {const file = `music_${name}.wav`; writeWav(path.join(OUT, file), makeBed(name, seed++)); manifest.sounds[`music_${name}`] = {files: [file], loop: true, license: 'CC0-1.0'};}
for (const [id, make] of Object.entries(SFX)) {
  const n = ['pop', 'tick', 'whoosh'].includes(id) ? 2 : 1, files = [];
  for (let v = 0; v < n; v++) {let a = make(rng(seed++ * 7919)); a = id.startsWith('amb_') ? a : fade(a); normalize(a, id.startsWith('amb_') ? .45 : .85); const file = `${id}_${v}.wav`; writeWav(path.join(OUT, file), a); files.push(file);}
  manifest.sounds[id] = {files, loop: id.startsWith('amb_'), license: 'CC0-1.0'};
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`Wrote ${Object.values(manifest.sounds).reduce((n, s) => n + s.files.length, 0)} files to ${OUT}`);
