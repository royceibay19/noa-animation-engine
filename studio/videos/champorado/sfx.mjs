// The champorado video's own sound effects: the opening hit, rain and a simmering pot, the market, the sea, and pops on the named things.
const TAU = Math.PI * 2;
function dice(seed) {let s = seed >>> 0; return () => {s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296;};}

export default function effects(tl, rate) {
  const out = new Float32Array(Math.round(tl.seconds * rate)), rnd = dice(31);
  const at = (from, length, wave) => {
    const a = Math.round(from * rate), n = Math.round(length * rate);
    for (let i = 0; i < n && a + i < out.length; i++) if (a + i >= 0) out[a + i] += wave(i / rate, i / n);
  };
  const fade = u => Math.min(1, u * 8, (1 - u) * 8);
  const hiss = (low, high) => {let a = 0, b = 0; const k = f => 1 - Math.exp(-TAU * f / rate); return () => {const n = rnd() * 2 - 1; a += (n - a) * k(low); b += (a - b) * k(high); return a - b;};};
  const bed = (from, to, low, high, level) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const bubbles = (from, to, level) => {for (let t = from; t < to; t += .09 + rnd() * .2) {const f = 220 * (.7 + rnd()); at(t, .07, (x, u) => Math.sin(TAU * f * (1 + u * .9) * x) * Math.sin(Math.PI * u) * level);}};
  const rain = (from, to, level) => {bed(from, to, 5200, 900, level); for (let t = from; t < to; t += .03 + rnd() * .09) burst(t, .012, 7000, 2500, 1400 * rnd());};
  const whoosh = from => {const h = hiss(2600, 300); at(from, .5, (t, u) => h() * 7000 * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3200);
  const boom = from => {knock(from, 70, 9000, 9); burst(from, .3, 3000, 200, 6000);};
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .1, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2400));
  const coin = from => [0, .07].forEach((d, i) => {knock(from + d, 1900 + i * 500, 2600, 14); knock(from + d, 3100 + i * 700, 1200, 18);});
  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;

  tl.scenes.slice(1).forEach(s => whoosh(s.from - .25));
  boom(0); pop(.12); chime(.3); coin(q.hook.money); coin(q.hook.money + .3);        // heard from the first frame
  for (const id of ['rain', 'bigas', 'tuyo', 'love', 'ask', 'next']) rain(scene(id).from, scene(id).to, id === 'rain' ? 1500 : 500);
  bubbles(scene('rain').from, scene('rain').to, 700); bubbles(scene('bigas').from, scene('bigas').to, 900);
  pop(q.rain.hungry); pop(q.rain.tatay); pop(q.rain.ask);
  bed(scene('mexico').from, scene('mexico').to, 900, 150, 650);
  boom(q.mexico.mexico); coin(q.mexico.money); coin(q.mexico.money + .25); coin(q.mexico.money + .5); pop(q.mexico.beans); pop(q.mexico.drink); bubbles(q.mexico.thick, scene('mexico').to, 800); pop(q.mexico.corn);
  const ship = scene('ship');
  bed(ship.from, ship.to, 600, 60, 1500);                                           // the sea
  for (let t = ship.from + .4; t < ship.to; t += 1.7) bed(t, t + 1.1, 2400, 300, 1100);   // waves breaking
  boom(q.ship.ship); pop(q.ship.cacao); pop(q.ship.from); chime(q.ship.to);
  pop(q.bigas.noProblem); pop(q.bigas.rice); chime(q.bigas.clever);
  pop(q.tuyo.tuyo); boom(q.tuyo.tuyo); pop(q.tuyo.salt); chime(q.tuyo.sweet);
  chime(q.love.cooked);
  pop(q.ask.who); chime(q.ask.comment); pop(q.ask.comment);
  boom(q.next.pancit); chime(q.next.pancit); pop(q.next.follow); chime(q.next.follow + .2);
  return Int16Array.from(out, v => Math.max(-30000, Math.min(30000, Math.round(v * .7))));
}
