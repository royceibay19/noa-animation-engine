// V5.8 Phase 5 optional sound layer: LOCALLY SYNTHESIZED Foley + ambience (seeded noise / sine DSP in this file: no samples, no
// downloads, no paid APIs, no music). Every Foley cue is anchored to an actual physical contact of the baked performance (hand-over,
// grab / place, bill pick / drop, pen stroke, envelope / wallet opening, footstep); ambience beds follow the environment of each
// sub-shot with 6-frame crossfades and duck under the narration. Narration priority: the narration samples are added UNSCALED to the
// mix (the approved file is only read); the effects bus is scaled so the mix never clips. Output: foley-bus.wav + mix.wav (44.1 kHz).
import fs from 'node:fs';
import {bake} from '../../v55/rig/performer55.ts';
import {readWav, envelope} from './narr5.mjs';

const SR = 44100;
const rng = seed => () => {seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;};
const db = g => Math.pow(10, g / 20);
function bp(x, lo, hi) {   // cheap band-pass: one-pole high-pass then one-pole low-pass
  const a = Math.exp(-2 * Math.PI * lo / SR), b = Math.exp(-2 * Math.PI * hi / SR), y = new Float32Array(x.length); let hp = 0, px = 0, lp = 0;
  for (let i = 0; i < x.length; i++) {hp = a * (hp + x[i] - px); px = x[i]; lp = (1 - b) * hp + b * lp; y[i] = lp;} return y;
}
const norm = x => {let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); if (m > 0) for (let i = 0; i < x.length; i++) x[i] /= m; return x;};
function noise(n, seed) {const r = rng(seed), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r(); return x;}
/** one sound: grains of band-passed noise with exponential decay (+ optional low sine body), normalised to peak 1 */
function grainSound({ms, lo, hi, grains = 1, decay = .03, body = 0, bodyHz = 90, seed}) {
  const n = Math.round(ms / 1000 * SR), out = new Float32Array(n), r = rng(seed);
  for (let g = 0; g < grains; g++) {const at = Math.floor((g === 0 ? 0 : (r() * .5 + .5)) * n * .7), m = n - at, src = bp(noise(m, seed * 31 + g), lo, hi), amp = g === 0 ? 1 : .35 + .4 * Math.abs(r());
    for (let i = 0; i < m; i++) out[at + i] += src[i] * amp * Math.exp(-i / SR / decay) * Math.min(1, i / (SR * .002));}
  if (body) for (let i = 0; i < n; i++) out[i] += body * Math.sin(2 * Math.PI * bodyHz * i / SR) * Math.exp(-i / SR / (decay * 1.5)) * Math.min(1, i / (SR * .003));
  return norm(out);
}
/** sound recipes (peak dBFS on the effects bus before the mix safety scale) */
const RECIPE = {
  paper: (seed) => ({x: grainSound({ms: 220, lo: 1500, hi: 7000, grains: 5, decay: .045, seed}), g: -26}),
  envelope: (seed) => ({x: grainSound({ms: 380, lo: 1200, hi: 6500, grains: 8, decay: .06, seed}), g: -27}),
  bill: (seed) => ({x: grainSound({ms: 70, lo: 2200, hi: 8000, grains: 2, decay: .018, seed}), g: -29}),
  billdrop: (seed) => ({x: grainSound({ms: 90, lo: 900, hi: 6000, grains: 2, decay: .02, body: .25, bodyHz: 160, seed}), g: -28}),
  grab: (seed) => ({x: grainSound({ms: 110, lo: 300, hi: 3500, grains: 3, decay: .03, body: .5, bodyHz: 110, seed}), g: -25}),
  place: (seed) => ({x: grainSound({ms: 170, lo: 150, hi: 2500, grains: 3, decay: .04, body: .9, bodyHz: 75, seed}), g: -22}),
  wallet: (seed) => ({x: grainSound({ms: 160, lo: 700, hi: 4000, grains: 3, decay: .035, body: .2, bodyHz: 220, seed}), g: -29}),
  step: (seed) => ({x: grainSound({ms: 70, lo: 120, hi: 1800, grains: 2, decay: .018, body: .4, bodyHz: 85, seed}), g: -34}),
  pen: (seed, frames) => {const n = Math.round(frames / 30 * SR), x = bp(noise(n, seed), 2500, 7500), r = rng(seed + 7);   // scratch: amplitude jitter over the stroke
    let a = .5; for (let i = 0; i < n; i++) {if (i % 400 === 0) a = .35 + .65 * Math.abs(r()); x[i] *= a * Math.min(1, i / (SR * .01), (n - i) / (SR * .02));} return {x: norm(x), g: -33};},
};
/** ambience beds per environment: band-passed noise layers (wind / room tone / street hum), level in dBFS RMS-ish */
const BED = {site: [{lo: 60, hi: 900, g: -45, mod: .15}, {lo: 1500, hi: 5000, g: -56, mod: .3}], store: [{lo: 80, hi: 1200, g: -47, mod: .1}], door: [{lo: 80, hi: 1200, g: -48, mod: .1}],
  home: [{lo: 50, hi: 400, g: -50, mod: .05}], 'home-night': [{lo: 45, hi: 300, g: -49, mod: .04}, {lo: 1800, hi: 4500, g: -60, mod: .5}], mind: []};

/** physical cue list from the real compiled timeline (frames are the baked contact frames) */
export function foleyCues(r) {
  const cues = [];
  r.comp.runs.forEach((run, i) => {const b = bake(run.scene), env = r.look?.shots ? null : null;
    for (const c of b.cues ?? []) {
      const id = c.id, kind = /^give_|^paper$|paper_flip/.test(id) ? 'paper' : /^grab_block/.test(id) ? 'grab' : /^place_block/.test(id) ? 'place' : /^grab_/.test(id) ? 'paper' : /^place_/.test(id) ? 'billdrop' : id === 'coin_clink' ? 'billdrop' : /^step_/.test(id) ? 'step' : null;
      if (kind) cues.push({f: c.f, kind, src: id, beat: r.comp.shots[i].id});}
    for (const e of b.events.filter(e => e.kind === 'attach' && /^b\d/.test(e.prop))) cues.push({f: e.f, kind: 'bill', src: 'attach:' + e.prop, beat: r.comp.shots[i].id});
    for (const v of run.visuals) {const st = (v.strokes ?? []); st.forEach((p, k) => {if (p.up) return; const nx = st[k + 1]?.f ?? p.f + 8; cues.push({f: p.f, kind: 'pen', frames: Math.max(5, Math.min(10, nx - p.f)), src: 'pen:' + v.id, beat: r.comp.shots[i].id});});}
    for (const ve of run.visualEvents) {
      if (ve.key === 'open' && ve.to > 0 && run.visuals.find(v => v.id === ve.prop)?.visual === 'envelope4b') cues.push({f: ve.f, kind: 'envelope', src: 've:' + ve.prop + '.open', beat: r.comp.shots[i].id});
      if (ve.key === 'open' && ve.to > 0 && run.visuals.find(v => v.id === ve.prop)?.visual === 'wallet4b') cues.push({f: ve.f, kind: 'wallet', src: 've:' + ve.prop + '.open', beat: r.comp.shots[i].id});
    }
  });
  return cues.sort((a, b) => a.f - b.f || a.kind.localeCompare(b.kind));
}

export function renderSound(r, narrationPath, outDir) {
  const w = readWav(narrationPath); if (w.sr !== SR) throw Error('narration sample rate ' + w.sr);
  const N = Math.ceil(r.story.durationInFrames / 30 * SR), bus = new Float32Array(N), env = envelope(w), cues = foleyCues(r);
  // Foley (contact transient starts exactly on the contact frame)
  cues.forEach((c, k) => {const s = RECIPE[c.kind](1000 + k * 7 + c.f, c.frames), g = db(s.g), at = Math.round(c.f / 30 * SR); for (let i = 0; i < s.x.length && at + i < N; i++) bus[at + i] += s.x[i] * g;});
  // ambience: per sub-shot environment, 6-frame crossfades, ducked 6 dB while the narration voice is active
  const envOf = s => {const e = r.comp.env54.runs[r.comp.shots[s.parentIdx].id], fam = e.key.split('/')[0]; const k = /flood_control/.test(fam) ? 'site' : /sari/.test(fam) ? 'store' : /street/.test(fam) ? 'door' : /kitchen/.test(fam) ? (e.timeOfDay === 'night' ? 'home-night' : 'home') : 'mind'; return k;};
  const layers = {}; for (const k of Object.keys(BED)) layers[k] = BED[k].map((L, j) => ({...L, x: bp(noise(N, 77 + j * 13 + k.length * 101), L.lo, L.hi)}));
  for (const [k, ls] of Object.entries(layers)) for (const L of ls) {let s2 = 0; for (let i = 0; i < N; i += 7) s2 += L.x[i] * L.x[i]; const rms = Math.sqrt(s2 / (N / 7)); for (let i = 0; i < N; i++) L.x[i] /= rms;}   // unit RMS
  const fade = Math.round(6 / 30 * SR), duckK = Math.exp(-1 / (SR * .12)); let duck = 1;
  const segs = r.subs.map(s => ({a: Math.round(s.start / 30 * SR), b: Math.round(s.end / 30 * SR), k: envOf(s)}));
  for (let i = 0, si = 0; i < N; i++) {
    while (si < segs.length - 1 && i >= segs[si].b) si++;
    const voice = env.db[Math.min(env.db.length - 1, Math.floor(i / SR / env.hop))] > env.thr; duck = duckK * duck + (1 - duckK) * (voice ? db(-6) : 1);
    const mixK = (k, wgt) => {for (const L of layers[k]) bus[i] += L.x[i] * db(L.g) * wgt * duck * (1 + L.mod * Math.sin(2 * Math.PI * .13 * i / SR + L.lo));};
    const sg = segs[si], into = i - sg.a, left = sg.b - i, nx = segs[si + 1], pv = segs[si - 1];
    if (nx && left < fade && nx.k !== sg.k) {const u = .5 + .5 * (1 - left / fade); mixK(sg.k, 1 - u + .5 > 1 ? 1 : 1 - (u - .5)); mixK(nx.k, u - .5);}   // crossfade into the next environment
    else if (pv && into < fade && pv.k !== sg.k) {const u = .5 + .5 * into / fade; mixK(sg.k, u); mixK(pv.k, 1 - u);}
    else mixK(sg.k, 1);
  }
  // mix: narration UNSCALED + effects bus scaled so the int16 sum never clips (narration priority)
  const nq = new Int16Array(N); for (let i = 0; i < N && i < w.x.length; i++) nq[i] = Math.round(w.x[i] * 32768);
  const roomOf = i => Math.max(0, 32766 - Math.abs(nq[i]));   // Phase 6: a narration at full scale (0 dBFS, e.g. -32768) leaves NO room: never negative
  let scale = 1, gated = 0; for (let i = 0; i < N; i++) {const room = roomOf(i), v = Math.abs(bus[i] * 32768); if (room >= 64 && v > room) scale = Math.min(scale, room / v);}   // global safety scale from samples with real headroom
  const fq = new Int16Array(N), mq = new Int16Array(N); for (let i = 0; i < N; i++) {let v = Math.round(bus[i] * scale * 32768); const room = roomOf(i); if (Math.abs(v) > room) {v = Math.sign(v) * room; gated++;} fq[i] = v; mq[i] = nq[i] + fq[i];}   // per-sample gate where the voice itself is (near) full scale: narration priority, mix - fx == narration exactly
  const wavBytes = x => {const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); for (let i = 0; i < x.length; i++) b.writeInt16LE(x[i], 44 + i * 2); return b;};
  fs.writeFileSync(outDir + '/foley-bus.wav', wavBytes(fq)); fs.writeFileSync(outDir + '/mix.wav', wavBytes(mq));
  // levels (narration priority evidence)
  const pk = x => {let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); return 20 * Math.log10(m / 32768 + 1e-12);}, rmsOn = (x, on) => {let s = 0, n = 0; for (let i = 0; i < N; i += 4) {const v = env.db[Math.min(env.db.length - 1, Math.floor(i / SR / env.hop))] > env.thr; if (v !== on) continue; s += (x[i] / 32768) ** 2; n++;} return 20 * Math.log10(Math.sqrt(s / Math.max(1, n)) + 1e-12);};
  return {cues, counts: cues.reduce((o, c) => (o[c.kind] = (o[c.kind] ?? 0) + 1, o), {}), scale: +scale.toFixed(4), gatedSamples: gated, levels: {narrationPeakDb: +pk(nq).toFixed(1), fxPeakDb: +pk(fq).toFixed(1), narrationRmsVoiceDb: +rmsOn(nq, true).toFixed(1), fxRmsUnderVoiceDb: +rmsOn(fq, true).toFixed(1), fxRmsInPausesDb: +rmsOn(fq, false).toFixed(1), mixPeakDb: +pk(mq).toFixed(1)}, samples: N};
}
