// Sound effects made from maths, placed on the recording's own timing, under music that ducks for the voice.
import {addMusic} from '../v58-phase7/stick/music.mjs';

const TAU = Math.PI * 2;
const MOOD = {hook: 'happy', pateros: 'hopeful', pick: 'happy', basket: 'happy', watch: 'hopeful', problem: 'worried', how: 'happy', dark: 'worried', reveal: 'hopeful', ending: 'happy'};
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

export function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(23);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level, swell = () => 1) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u) * swell(t));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .6, (t, u) => h() * 8000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3200);
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .12, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2600));
  const buzz = from => at(from, .22, x => Math.sign(Math.sin(TAU * 150 * x)) * 2000);
  const click = from => {burst(from, .05, 9000, 2000, 9000); knock(from, 220, 2800, 60);};
  const quack = from => at(from, .22, (x, u) => Math.sign(Math.sin(TAU * (520 - 220 * u) * x)) * Math.sin(Math.PI * u) * 2400);
  const boom = from => knock(from, 70, 6500, 6);
  const heart = from => {knock(from, 60, 6000, 14); knock(from + .18, 55, 4200, 14);};
  const cricket = (from, to) => {for (let t = from; t < to; t += .9 + rnd() * .5) for (let i = 0; i < 4; i++) at(t + i * .07, .04, (x, u) => Math.sin(TAU * 4300 * x) * Math.sin(Math.PI * u) * 500);};
  const birds = (from, to) => {for (let t = from + .3; t < to; t += .8 + rnd() * 1.1) at(t, .13, (x, u) => Math.sin(TAU * (2300 + 900 * Math.sin(u * 9)) * x) * Math.sin(Math.PI * u) * 600);};
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;
  const steps = (from, to, every = .24, level = 2600) => {for (let t = from + .03; t < to; t += every) {knock(t, 105, level, 38); burst(t, .05, 2500, 500, level * .8);}};
  const snore = from => at(from, .8, (x, u) => Math.sin(TAU * 85 * x) * (.65 + .35 * Math.sign(Math.sin(TAU * 27 * x))) * Math.sin(Math.PI * u) * 3600);
  const outdoors = s => bed(s.from, s.to, 900, 180, 900, t => .7 + .3 * Math.sin(t * .9));

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .25));
  steps(0, q.hook.itlog - .35);                                        // tiptoeing to the nest
  steps(scene('pateros').from, q.pateros.pateros - .15, .28, 1900);
  snore(q.watch.isa + .35); whoosh(q.watch.dalawa - .1); boom(q.watch.dalawa);   // dozing, then wide awake
  steps(q.how.lalong, q.how.lalong + .55, .14, 1800); boom(q.how.lalong + .45);  // the kid runs in, he stamps
  steps(q.ending.sigaw + .35, q.ending.sigaw + .95, .13, 1800);               // the customer runs up
  for (let i = 0; i < 7; i++) burst(q.hook.itlog + .12 + i * .09, .08, 5000, 1800, 3200);   // feathers
  const hook = scene('hook');
  outdoors(hook); birds(hook.from, hook.to); pop(q.hook.itlog - .15); quack(q.hook.itlog + .15); quack(q.hook.itlog + .45); pop(q.hook.huwag); buzz(q.hook.mapisa);
  const town = scene('pateros');
  outdoors(town); birds(town.from, q.pateros.noong); pop(q.pateros.pateros);
  for (let i = 0; i < 14; i++) pop(q.pateros.isandaan - .5 + i * .09);
  for (let i = 0; i < 9; i++) knock(q.pateros.dalawa - .1 + i * .09, 180 - i * 9, 2600, 30);
  boom(q.pateros.natira);
  for (let i = 0; i < 5; i++) pop(q.pick.bago + i * .12);
  burst(q.pick.bitak, .1, 11000, 3000, 9000); buzz(q.pick.bitak + .15); whoosh(q.pick.bitak + .5);
  for (let i = 0; i < 6; i++) knock(q.basket.inilalagay + i * .18 + .3, 240 + i * 20, 2200, 45);
  bed(q.basket.ipa - .5, q.basket.ipa + .5, 6000, 2000, 2600);                    // the husk pouring
  chime(q.basket.mainit); pop(q.basket.lamigin - .1); buzz(q.basket.lamigin + .25);
  const watch = scene('watch');
  birds(watch.from, q.watch.gabi); cricket(q.watch.gabi, q.watch.bantay); birds(q.watch.bantay + .3, q.watch.isa); cricket(q.watch.isa + .3, watch.to);
  pop(q.watch.isa); pop(q.watch.dalawa);
  boom(q.problem.problema);
  for (let i = 0; i < 5; i++) pop(q.problem.pare + .3 + i * .1);
  chime(q.problem.sisiw - .1); knock(q.problem.wala - .1, 180, 3000, 10);
  const smash = q.problem.binasag + .15;
  whoosh(smash - .35); burst(smash, .25, 10000, 1500, 12000); boom(smash); buzz(q.problem.sayang);
  pop(scene('how').from + .2);
  for (let i = 0; i < 9; i++) burst(q.how.inalog + i * .08, .04, 3000, 600, 3500);   // rattling
  buzz(q.how.hindi); for (let i = 0; i < 2; i++) bed(q.how.inamoy + i * .28, q.how.inamoy + i * .28 + .2, 4000, 1500, 3000);   // sniffs
  buzz(q.how.rin - .15); chime(q.how.hula); for (const d of [0, .15, .3]) {buzz(q.how.lalong + d); boom(q.how.lalong + d);}
  const dark = scene('dark'), d = q.dark;
  cricket(dark.from, dark.to);
  for (const t of [d.pinatay + .1, d.pinatay + .7, d.ilaw + .2]) click(t);
  at(d.liwanag, d.lumitaw - d.liwanag, (x, u) => Math.sin(TAU * (110 + 340 * u * u) * x) * u * 2600);   // rising tension
  boom(d.lumitaw); chime(d.lumitaw);
  const r = q.reveal;
  pop(r.ugat); pop(r.sanga); heart(r.anino); for (let t = r.buhay; t < r.eh - .3; t += .7) heart(t);
  chime(r.balut); whoosh(r.eh - .1); knock(r.penoy, 180, 3500, 9); pop(r.penoy);
  const end = scene('ending'), e = q.ending;
  cricket(end.from, end.to);
  for (let t = end.from + .2; t < e.narinig + .3; t += .31) knock(t, 110, 1500, 35);   // his steps
  boom(e.sigaw); pop(e.sigaw + .45); chime(e.sumilip); heart(e.niyan + .35);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .55))));
}

export function buildSound(tl, voice, rate) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
