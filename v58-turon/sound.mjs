// Sound effects made from maths, placed on the recording's own timing, under music that ducks for the voice.
import {addMusic} from '../v58-phase7/stick/music.mjs';

const TAU = Math.PI * 2;
const MOOD = {hook: 'happy', meet: 'happy', slice: 'happy', sugar: 'happy', wrap: 'happy', fry: 'happy', name: 'hopeful', lumpia: 'hopeful', names: 'happy', today: 'happy', mystery: 'worried', ask: 'happy'};
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

export function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(11);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level, swell = () => 1) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u) * swell(t));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const sizzle = (from, to, level) => {bed(from, to, 9000, 3000, level); for (let t = from; t < to; t += .02 + rnd() * .09) burst(t, .012, 10000, 2500, level * 4 * rnd());};
  const bubbles = (from, to, level, pitch = 320) => {for (let t = from; t < to; t += .05 + rnd() * .13) {const f = pitch * (.7 + rnd()); at(t, .07, (x, u) => Math.sin(TAU * f * (1 + u * .9) * x) * Math.sin(Math.PI * u) * level);}};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .6, (t, u) => h() * 8000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3200);
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .12, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2600));
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;
  const street = s => bed(s.from, s.to, 900, 180, 1300, t => .7 + .3 * Math.sin(t * .9));

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .3));
  const hook = scene('hook');
  street(hook); pop(.15); pop(q.hook.spanish); pop(q.hook.ibang); pop(q.hook.paano);
  street(scene('meet')); pop(q.meet.nena);
  const slice = scene('slice');
  pop(q.slice.una);
  for (let i = 0; i < 3; i++) {knock(q.slice.hiwa + i * .35, 160, 4200, 40); burst(q.slice.hiwa + i * .35, .09, 7000, 1500, 5000);}   // knife on the board
  bed(slice.from, slice.to, 600, 120, 450);
  const sugar = scene('sugar');
  bed(sugar.from, sugar.to, 600, 120, 450);
  bed(q.sugar.sugar - .1, q.sugar.sugar + 1.3, 7000, 3500, 3800);                              // rolling in sugar
  for (let i = 0; i < 7; i++) knock(q.sugar.langka + .3 + i * .06, 500 + i * 40, 1100, 60);    // langka landing
  const wrap = scene('wrap');
  for (let t = wrap.from + .3; t < wrap.to - .2; t += .6) burst(t, .28, 4500, 900, 2600);      // the thin wrapper
  pop(q.wrap.matamis);
  const fry = scene('fry'), f = q.fry;
  for (let i = 0; i < 3; i++) {knock(f.prito + i * .2, 130, 3000, 25); burst(f.prito + i * .2, .5, 9000, 2000, 6000);}   // into the oil
  sizzle(f.prito, f.ingat, 1500); bubbles(f.prito, fry.to, 600); pop(f.ginto);
  bed(f.karamel, f.karamel + 1.2, 7000, 3500, 3600);
  sizzle(f.ingat, fry.to, 2100); pop(f.ingat);
  street(scene('name')); pop(q.name.turron); pop(q.name.hiniram); pop(q.name.saging);
  street(scene('lumpia')); pop(q.lumpia.lumpia); pop(q.lumpia.tsino);
  street(scene('names')); pop(q.names.batangas); pop(q.names.sagimis); pop(q.names.malabon); pop(q.names.monggo); chime(q.names.valencia);
  const today = scene('today');
  street(today); at(today.from + .6, .18, x => Math.sign(Math.sin(TAU * 620 * x)) * 600);      // a tricycle horn
  for (const t of [q.today.merienda, q.today.kanto, q.today.palengke, q.today.paaralan]) pop(t);
  street(scene('mystery')); pop(q.mystery.sino); knock(q.mystery.walang, 90, 5000, 8);
  street(scene('ask')); pop(scene('ask').from + .25); pop(q.ask.langka); pop(q.ask.wala); chime(q.ask.comment);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

export function buildSound(tl, voice, rate) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
