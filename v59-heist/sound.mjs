// Sound effects made from maths, placed on the recording's own timing, under music that ducks for the voice.
import {addMusic} from '../v58-phase7/stick/music.mjs';
import {keyTimes} from './keywords.ts';

const TAU = Math.PI * 2;
const MOOD = {vault: 'worried', map: 'hopeful', paano: 'happy', hacker: 'worried', send: 'worried', printer: 'happy', kape: 'happy', araw: 'hopeful', jupiter: 'worried',
  barko: 'happy', harang: 'worried', lusot: 'hopeful', casino: 'happy', nabawi: 'worried', paanopumasok: 'worried', email: 'worried', ending: 'hopeful'};
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

/** The stretches of low, pulsing suspense that lead into the three big reveals. */
export const drones = tl => [
  [tl.cues.jupiter.pero, tl.cues.jupiter.jupiter - .2],
  [tl.cues.harang.naharang - 1.6, tl.cues.harang.naharang - .1],
  [tl.cues.email.click - 2.4, tl.cues.email.click],
];

export function effects(tl, rate, words = []) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(59);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .55, (t, u) => h() * 8000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3200);
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .1, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2600));
  const coins = (from, n = 8, every = .09) => {for (let i = 0; i < n; i++) at(from + i * every, .18, (x, u) => Math.sin(TAU * (1900 + (i % 4) * 330) * x) * Math.exp(-u * 7) * 1700);};
  const buzz = from => at(from, .22, x => Math.sign(Math.sin(TAU * 150 * x)) * 2000);
  const click = from => {burst(from, .05, 9000, 2000, 11000); knock(from, 220, 3500, 60);};
  const boom = from => {knock(from, 65, 8500, 5); burst(from, .25, 1200, 100, 7000);};
  const heart = from => {knock(from, 60, 6000, 14); knock(from + .18, 55, 4200, 14);};
  const rise = (from, to) => at(from, to - from, (x, u) => Math.sin(TAU * (110 + 360 * u * u) * x) * u * 2600);
  const typing = (from, to) => {for (let t = from; t < to; t += .07 + rnd() * .09) burst(t, .03, 7000, 1800, 3800);};
  const cricket = (from, to) => {for (let t = from; t < to; t += .9 + rnd() * .5) for (let i = 0; i < 4; i++) at(t + i * .07, .04, (x, u) => Math.sin(TAU * 4300 * x) * Math.sin(Math.PI * u) * 450);};
  const firework = from => {at(from - .3, .3, (x, u) => Math.sin(TAU * (500 + 1400 * u) * x) * u * 1200); burst(from, .5, 5000, 500, 6000);};
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;

  tl.scenes.slice(1).forEach(s => s.id !== 'jupiter' && whoosh(s.from - .22));
  boom(.05);                                                                     // the opening hit
  bed(q.vault.nagnakaw - .1, q.vault.nagnakaw + .7, 600, 90, 3200);               // the vault door grinding open
  coins(q.vault.bangko, 18, .1); boom(q.vault.pumasok); buzz(q.vault.pumasok + .1);
  coins(q.map.pera, 6, .18); chime(q.map.pinas);
  pop(scene('paano').from + .2); pop(scene('paano').from + .45);
  typing(scene('hacker').from, scene('hacker').to); cricket(scene('hacker').from, q.hacker.hacker); chime(q.hacker.pasok);
  rise(q.send.utos - .2, q.send.york + .5); pop(q.send.york + .5); pop(q.send.ilipat); boom(q.send.bilyon); coins(q.send.bilyon + .1);
  for (let i = 0; i < 12; i++) knock(q.printer.papel - .2 + i * .09, 130, 1700, 50);
  pop(q.printer.mabisto); boom(q.printer.sinira); buzz(q.printer.sinira + .1);
  for (let i = 0; i < 14; i++) burst(q.printer.sinira + i * .08, .05, 4000, 700, 3600);
  boom(q.printer.printer); burst(q.printer.printer, .4, 9000, 1500, 9000);
  bed(scene('kape').from, scene('kape').to, 500, 120, 500); bed(q.kape.kape + .5, q.kape.kape + 1.1, 3500, 1200, 1800);
  for (const n of ['bangladesh', 'york', 'pinas']) {pop(q.araw[n]); knock(q.araw[n], 160, 3600, 18);}
  for (let i = 0; i < 4; i++) firework(q.araw.chinese + .1 + i * .35);
  coins(scene('jupiter').from + .1, 14, .13); rise(q.jupiter.pero, q.jupiter.jupiter - .2); heart(q.jupiter.salita);
  boom(q.jupiter.jupiter); boom(q.jupiter.jupiter + .12); buzz(q.jupiter.jupiter + .25);
  pop(q.barko.street - .2); bed(q.barko.barko - .5, q.barko.barko + .8, 900, 150, 2600); buzz(q.barko.bawal); chime(q.barko.jupiter);
  heart(q.harang.york); pop(q.harang.york + .45); boom(q.harang.naharang); buzz(q.harang.naharang + .15);
  coins(q.lusot.nakalusot, 20, .1); boom(q.lusot.walumpu); chime(q.lusot.walumpu); boom(q.lusot.apat); coins(q.lusot.apat + .1, 12);
  coins(q.casino.inilabas, 10, .15); chime(q.casino.casino);
  for (let t = q.casino.casino; t < q.casino.bakit; t += .11) knock(t, 900, 900, 90);   // the wheel ticking
  pop(q.casino.bakit); boom(q.casino.batas); buzz(q.casino.marumi);
  knock(q.nabawi.bahagi, 180, 3000, 9); knock(q.nabawi.nabawi, 120, 3200, 7);
  rise(scene('paanopumasok').from, q.paanopumasok.hacker); pop(q.paanopumasok.hacker);
  pop(scene('email').from + .1); chime(scene('email').from + .2);
  for (let t = q.email.empleyado; t < q.email.click; t += .45) heart(t);
  const press = q.email.click + .15;
  click(press); boom(press); buzz(press + .15); rise(press + .2, press + 1.1);
  pop(q.ending.bago); buzz(q.ending.isip); boom(q.ending.bilyon); coins(q.ending.bilyon, 14); chime(q.ending.kapalit + .35);
  for (const [a, b] of drones(tl)) at(a, b - a, (x, u) => (Math.sin(TAU * 55 * x) + .6 * Math.sin(TAU * 82.5 * x)) * (.65 + .35 * Math.sin(TAU * (2 + 5 * u) * x)) * u * 2400 * Math.min(1, (1 - u) * 12));
  for (const t of keyTimes(words)) {knock(t, 95, 2600, 22); burst(t, .05, 8000, 3000, 2600);}   // a soft hit on each key word
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

export function buildSound(tl, voice, rate, words = []) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate, words);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
