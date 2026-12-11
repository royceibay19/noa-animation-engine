// Sound effects made from maths, placed on the recording's own timing, under music that ducks for the voice.
import {addMusic} from '../v58-phase7/stick/music.mjs';

const TAU = Math.PI * 2;
const MOOD = {hook: 'worried', meet: 'happy', mince: 'happy', boil: 'happy', fry: 'happy', dip: 'happy', china: 'hopeful', today: 'happy', rumor: 'worried', truth: 'happy', mystery: 'worried', ask: 'happy'};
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

  const hissing = (from, length) => {bed(from, from + length, 9000, 4000, 2600, t => .5 + .5 * Math.sin(t * 38));};   // the snake
  tl.scenes.slice(1).forEach(s => whoosh(s.from - .3));
  street(scene('hook')); pop(.15); hissing(q.hook.ahas - .1, 1.1); knock(q.hook.ahas, 90, 5000, 8); pop(q.hook.totoo);
  street(scene('meet')); chime(q.meet.boyet); pop(q.meet.nena);
  const mince = scene('mince');
  bed(mince.from, mince.to, 600, 120, 450);
  for (let t = q.mince.giling + .2; t < q.mince.giling + 1.4; t += .17) {knock(t, 150, 2600, 45); burst(t, .06, 5000, 900, 3000);}   // grinding
  bed(q.mince.harina, q.mince.harina + .9, 7000, 3500, 3200); pop(q.mince.harina); pop(q.mince.pampalasa);
  for (let i = 0; i < 8; i++) knock(q.mince.pampalasa + .3 + i * .07, 900 + i * 60, 700, 70);
  const boil = scene('boil');
  for (let i = 0; i < 9; i++) pop(q.boil.bilog + i * .1);
  bubbles(q.boil.kulo - .1, boil.to, 1500, 180); bed(q.boil.kulo - .1, boil.to, 1500, 300, 900);
  const fry = scene('fry'), f = q.fry;
  for (let i = 0; i < 4; i++) {knock(f.prito + i * .16, 130, 3000, 25); burst(f.prito + i * .16, .45, 9000, 2000, 5500);}
  sizzle(f.prito, f.ingat, 1500); bubbles(f.prito, fry.to, 600); pop(f.lumobo); pop(f.ginto);
  sizzle(f.ingat, fry.to, 2400); for (let i = 0; i < 6; i++) burst(f.ingat + i * .22, .08, 11000, 3000, 7000);
  const dip = scene('dip'), d = q.dip;
  street(dip); pop(d.tusok);
  for (const t of [d.matamis, d.maanghang, d.suka]) {at(t + .12, .2, (x, u) => Math.sin(TAU * (260 - 130 * u) * x) * Math.sin(Math.PI * u) * 3800); pop(t);}   // plop
  pop(d.isang); for (const t of [d.bawal, d.bawal + .22]) at(t, .18, x => Math.sign(Math.sin(TAU * 150 * x)) * 2000);   // wrong buzzer
  street(scene('china')); [784, 880, 1047].forEach((f, i) => knock(q.china.china + i * .13, f, 2600, 12)); pop(q.china.tsino); pop(q.china.asya);
  const today = scene('today');
  street(today); at(today.from + .6, .18, x => Math.sign(Math.sin(TAU * 620 * x)) * 600);
  for (const t of [q.today.kariton, q.today.kanto, q.today.paaralan]) pop(t);
  street(scene('rumor')); hissing(q.rumor.ahas - .5, 1.2);
  street(scene('truth')); knock(scene('truth').from + .35, 90, 5500, 8); chime(q.truth.vera); whoosh(q.truth.walang);
  street(scene('mystery')); pop(q.mystery.sino); knock(q.mystery.walang, 90, 5000, 8);
  street(scene('ask')); pop(scene('ask').from + .25); pop(q.ask.matamis); pop(q.ask.maanghang); pop(q.ask.halo); chime(q.ask.comment);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

export function buildSound(tl, voice, rate) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
