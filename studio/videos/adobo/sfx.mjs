// The adobo video's own sound effects: the opening hit, the pot, the fire, pages, question and comment sounds.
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
  boom(0); pop(.12); whoosh(1.0);                                   // the opening is heard from the first frame
  bed(0, scene('hook').to, 900, 180, 900);
  pop(q.name.adobar); chime(q.name.adobar); pop(q.name.timpla); knock(q.name.eh, 180, 4000, 14);
  const before = scene('before'), vinegar = scene('vinegar');
  fire(before.from, vinegar.to); bubbles(before.from, vinegar.to, 700);
  boom(before.from + .05); pop(q.before.bago); burst(q.before.suka, .7, 5000, 1800, 3500); pop(q.before.suka);
  pop(q.vinegar.masira); pop(q.vinegar.ref); knock(q.vinegar.nang, 90, 7000, 8); chime(q.vinegar.adobo);
  const book = scene('book');
  for (const t of [book.from + .2, q.book.isang, q.book.entry - .15]) burst(t, .35, 4500, 900, 3200);   // pages
  boom(q.book.year); chime(q.book.entry); pop(q.book.ng);
  pop(q.oldname.dati); knock(q.oldname.walang, 90, 6000, 8); burst(q.oldname.walang, .5, 2000, 100, 4000);
  pop(q.ask.toyo); pop(q.ask.wala); chime(q.ask.comment); pop(q.ask.comment);
  pop(q.regions.puti); pop(q.regions.bicol); chime(q.regions.gata);
  pop(q.next.halo); chime(q.next.halo); pop(q.next.follow); chime(q.next.follow + .2);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .7))));
}
