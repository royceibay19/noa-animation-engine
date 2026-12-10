// Sound effects made from maths, placed on the recording's own timing, under music that ducks for the voice.
import {addMusic} from '../v58-phase7/stick/music.mjs';

const TAU = Math.PI * 2;
const MOOD = {hook: 'happy', cook: 'happy', sugars: 'happy', field: 'hopeful', muscovado: 'hopeful', today: 'happy', mystery: 'worried', ask: 'happy'};
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

export function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(7);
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
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;
  const street = s => bed(s.from, s.to, 900, 180, 1500, t => .7 + .3 * Math.sin(t * .9));

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .3));
  const hook = scene('hook');
  sizzle(0, hook.to, 2200); bubbles(0, hook.to, 850); pop(.15); pop(q.hook.puti);
  const cook = scene('cook'), k = q.cook;
  bed(cook.from, k.fry, 600, 120, 500);                                                     // quiet kitchen
  for (const t of [k.saba, k.peel, k.sugar, k.glossy]) pop(t);                              // each step card
  for (const d of [.5, .9, 1.3]) burst(k.peel + d, .25, 5000, 800, 4200);                   // peeling
  for (let i = 0; i < 4; i++) {knock(k.fry + i * .22, 130, 3000, 25); burst(k.fry + i * .22, .5, 9000, 2000, 6000);}   // into the oil
  sizzle(k.fry, k.hot, 1500); bubbles(k.fry, cook.to, 600);
  bed(k.sugar + .2, k.sugar + 2.6, 7000, 3500, 4200);                                       // sugar pouring
  for (let t = k.melt + .4; t < k.glossy - .2; t += .63) knock(t, 620, 1500, 35);           // spoon on the pan
  knock(k.skewer, 750, 2400, 45); knock(k.skewer + .5, 750, 2400, 45);
  sizzle(k.hot, cook.to, 2000); pop(k.hot);
  const sugars = scene('sugars');
  pop(sugars.from + .3); pop(q.sugars.molasses); bed(sugars.from, q.sugars.molasses + 1.5, 500, 120, 700);
  sizzle(q.sugars.molasses + 1.5, sugars.to, 1000); bubbles(q.sugars.molasses + 1.5, sugars.to, 450);
  for (const t of [q.sugars.kulay, q.sugars.lasa, q.sugars.aroma]) pop(t);
  const field = scene('field');
  bed(field.from, field.to, 700, 150, 2200, t => .7 + .3 * Math.sin(t * 1.3));
  for (let t = field.from + .6; t < field.to; t += 1.25) at(t, .22, (x, u) => Math.sin(TAU * (3100 + 700 * Math.sin(u * 19)) * x) * Math.sin(Math.PI * u) * 700);
  for (let t = field.from + .9; t < field.to - .3; t += .7) {burst(t, .13, 6000, 900, 5200); knock(t + .02, 190, 2200, 35);}
  const musc = scene('muscovado');
  for (let t = musc.from + .2; t < musc.from + 2; t += .55) at(t, .35, (x, u) => Math.sin(TAU * (150 + 60 * u + 25 * Math.sin(u * 40)) * x) * Math.sin(Math.PI * u) * 1500);
  bubbles(musc.from + 1, musc.to, 1500, 170); bed(musc.from + 1, musc.to, 1500, 300, 900); pop(q.muscovado.muscovado);
  const today = scene('today');
  street(today); at(today.from + 1.1, .18, x => Math.sign(Math.sin(TAU * 620 * x)) * 700);
  for (const t of [q.today.kanto, q.today.paaralan, q.today.palengke, q.today.abot, q.today.paborito]) pop(t);
  knock(today.from + 1.5, 1800, 2200, 25);
  for (const [d, l] of [[.15, 15000], [.21, 11000], [.28, 8000], [.55, 3500], [.78, 2500]]) {burst(q.today.kagat + d, .07, 8000, 1000, l); knock(q.today.kagat + d, 140, l * .25, 50);}
  const mystery = scene('mystery');
  street(mystery); pop(q.mystery.sundot); pop(q.mystery.sino); knock(q.mystery.walang, 90, 5000, 8);
  const ask = scene('ask');
  street(ask); pop(ask.from + .25); pop(q.ask.comment);
  [523, 659, 784, 1047].forEach((f, i) => at(q.ask.comment + i * .12, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2600));
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

export function buildSound(tl, voice, rate) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
