// All sound effects are made from maths (nothing downloaded, nothing to license), placed on the video's own timing.
import {addMusic} from '../v58-phase7/stick/music.mjs';

const TAU = Math.PI * 2;
const MOOD = {hook: 'happy', field: 'hopeful', muscovado: 'hopeful', american: 'worried', sugars: 'happy', street: 'hopeful'};
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

/** Only the effects, as 16-bit samples. */
export function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(7);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  // noise kept between two pitches: `low` smooths it, `high` removes the rumble
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level, swell = () => 1) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u) * swell(t));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const sizzle = (from, to, level) => {bed(from, to, 9000, 3000, level); for (let t = from; t < to; t += .02 + rnd() * .09) burst(t, .012, 10000, 2500, level * 4 * rnd());};
  const bubbles = (from, to, level, pitch = 320) => {for (let t = from; t < to; t += .05 + rnd() * .13) {const f = pitch * (.7 + rnd()); at(t, .07, (x, u) => Math.sin(TAU * f * (1 + u * .9) * x) * Math.sin(Math.PI * u) * level);}};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .6, (t, u) => h() * 8000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3200);
  const scene = id => tl.scenes.find(s => s.id === id), c = tl.cue;

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .3));
  const hook = scene('hook');
  sizzle(0, hook.to, 2300); bubbles(0, hook.to, 900); pop(.15); pop(c.puti); knock(.75, 900, 2500, 40);
  const field = scene('field');
  bed(field.from, field.to, 700, 150, 2200, t => .7 + .3 * Math.sin(t * 1.3));                       // wind
  for (let t = field.from + .6; t < field.to; t += 1.25) at(t, .22, (x, u) => Math.sin(TAU * (3100 + 700 * Math.sin(u * 19)) * x) * Math.sin(Math.PI * u) * 700);   // birds
  for (let t = field.from + .9; t < field.to - .3; t += .7) {burst(t, .13, 6000, 900, 5200); knock(t + .02, 190, 2200, 35);}   // cane being cut
  const musc = scene('muscovado');
  for (let t = musc.from + .2; t < musc.from + 2.4; t += .55) at(t, .35, (x, u) => Math.sin(TAU * (150 + 60 * u + 25 * Math.sin(u * 40)) * x) * Math.sin(Math.PI * u) * 1500);   // wooden mill
  for (let t = musc.from + .3; t < musc.from + 2.6; t += .42) knock(t, 85, 2600, 22);                // carabao steps
  bubbles(musc.from + 1.8, musc.to, 1500, 170); bed(musc.from + 1.8, musc.to, 1500, 300, 900);      // boiling juice
  pop(c.muscovado);
  const us = scene('american'), market = c.merkado - .2;
  for (let t = us.from; t < market; t += .36) {knock(t, 70, 3600, 18); burst(t + .18, .09, 4000, 1200, 2400);}   // mill machinery
  bed(us.from, market, 350, 60, 3200);
  bed(market, us.to, 1100, 250, 2000, t => .6 + .4 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 1.7)));   // market murmur
  const sugars = scene('sugars'), pans = c.molasses + 1.5;
  pop(sugars.from + .3); pop(c.molasses); bed(sugars.from, pans, 500, 120, 700);
  sizzle(pans, sugars.to, 1500); bubbles(pans, sugars.to, 650);
  for (const t of [c.kulay, c.lasa, c.aroma]) pop(t);
  const street = scene('street');
  bed(street.from, street.to, 900, 180, 1500, t => .7 + .3 * Math.sin(t * .9));                      // street
  for (const t of [street.from + 1.1, street.from + 5.6]) at(t, .18, x => Math.sign(Math.sin(TAU * 620 * x)) * 700);   // a tricycle horn
  sizzle(street.from, c.kagat - .6, 500); knock(c.tiyak + 1.4, 1800, 2200, 25); knock(c.tiyak + 1.55, 750, 2000, 45);   // coin, then the stick
  for (const [d, l] of [[.15, 15000], [.21, 11000], [.28, 8000], [.55, 3500], [.78, 2500]]) {burst(c.kagat + d, .07, 8000, 1000, l); knock(c.kagat + d, 140, l * .25, 50);}   // crunch
  pop(c.kasaysayan);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

/** The finished sound track: voice (if there is one), music that ducks under it, and the effects. */
export function buildSound(tl, voice, rate) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  if (voice) base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate);
  const quieter = voice ? .7 : 1;
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * quieter))));
}
