// The halo-halo video's own sound effects: the opening hit, spoon and bowl, crushed ice, the plant, toppings landing.
const TAU = Math.PI * 2;
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

export default function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(23);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const bubbles = (from, to, level) => {for (let t = from; t < to; t += .07 + rnd() * .16) {const f = 240 * (.7 + rnd()); at(t, .07, (x, u) => Math.sin(TAU * f * (1 + u * .9) * x) * Math.sin(Math.PI * u) * level);}};
  const fire = (from, to) => {bed(from, to, 700, 90, 900); for (let t = from; t < to; t += .06 + rnd() * .2) burst(t, .015, 6000, 1500, 3000 * rnd());};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .5, (t, u) => h() * 8000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3400);
  const boom = from => {knock(from, 70, 9000, 9); burst(from, .3, 3000, 200, 6000);};
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .1, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2600));
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .25));
  boom(0); pop(.12); chime(.3); whoosh(1.0);                        // the opening is heard from the first frame
  bed(0, scene('hook').to, 900, 180, 900);
  const crunch = from => {for (let i = 0; i < 5; i++) burst(from + i * .06, .07, 7000, 2500, 3600);};
  pop(q.name.historian); pop(q.name.name); chime(q.name.halo);
  for (let t = q.name.mix; t < scene('name').to; t += .22) knock(t, 900 + 300 * rnd(), 1500, 50);      // spoon on the bowl
  const stall = scene('stall'), ice = scene('ice'), gone = scene('gone');
  boom(q.stall.before); bed(q.stall.before, stall.to, 900, 150, 700);
  pop(q.stall.japanese); chime(q.stall.mongoya); pop(q.stall.beans); crunch(q.stall.ice); pop(q.stall.sugar); pop(q.stall.milk); chime(q.stall.price); knock(q.stall.price, 1400, 4000, 25);
  crunch(ice.from + .05); boom(q.ice.year); bed(q.ice.year, ice.to, 500, 60, 1100);                  // the plant humming
  chime(q.ice.year); pop(q.ice.americans); pop(q.ice.manila);
  for (const t of Object.values(q.toppings)) {pop(t); knock(t + .12, 130, 6000, 18);}                  // each topping lands
  chime(q.toppings.flan + .1);
  bed(gone.from, gone.to, 500, 80, 1500); knock(q.gone.gone, 70, 8000, 7); burst(q.gone.gone, .8, 1500, 100, 4000);
  pop(q.ask.ube); pop(q.ask.flan); chime(q.ask.comment); pop(q.ask.comment);
  pop(q.next.mexico); boom(q.next.champorado); chime(q.next.champorado); pop(q.next.follow); chime(q.next.follow + .2);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .7))));
}
