// The road video's own sound effects: street, engines, horns, brakes, bumps, the light, the signs, rain.
// The moments follow scenes.tsx: cue times come from the recording, the rest is the same share of the scene.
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
  const bed = (from, to, low, high, level, swell = () => 1) => {const h = hiss(low, high); at(from, to - from, (t, u) => h() * level * fade(u) * swell(t));};
  const burst = (from, length, low, high, level) => {const h = hiss(low, high); at(from, length, (t, u) => h() * level * Math.exp(-u * 5));};
  const knock = (from, freq, level, decay = 30) => at(from, 5 / decay, t => Math.sin(TAU * freq * t) * Math.exp(-t * decay) * level);
  const tone = (from, length, freq, level, shape = fade) => at(from, length, (t, u) => Math.sin(TAU * freq(u) * t) * level * shape(u));

  const whoosh = (from, level = 8000) => {const h = hiss(2600, 300); at(from, .6, (t, u) => h() * level * Math.sin(Math.PI * u) ** 2);};
  const pop = from => at(from, .12, (t, u) => Math.sin(TAU * (420 + 900 * u) * t) * Math.exp(-u * 4) * 3000);
  const chime = from => [523, 659, 784, 1047].forEach((f, i) => at(from + i * .12, .5, (x, u) => Math.sin(TAU * f * x) * Math.exp(-u * 5) * 2400));
  const horn = (from, length, base = 390, level = 4800) => at(from, length, (t, u) => (Math.sin(TAU * base * t) + Math.sin(TAU * base * 1.26 * t) + .4 * Math.sin(TAU * base * 2 * t)) * level * .5 * Math.min(1, u * 20, (1 - u) * 20));
  const screech = (from, length, level = 5200) => {                                            // tyres sliding
    const h = hiss(5200, 1800); let phase = 0;
    at(from, length, (t, u) => {phase += TAU * (1250 - 420 * u + 70 * Math.sin(t * 95)) / rate; return (Math.sin(phase) * .7 + Math.sin(phase * 1.52) * .35 + h() * .9) * level * Math.min(1, u * 14, (1 - u) * 3);});
  };
  const thud = (from, level = 1) => {knock(from, 70, 9000 * level, 14); knock(from, 140, 4000 * level, 26); burst(from, .16, 3000, 300, 7000 * level);};
  const tick = from => {knock(from, 1800, 2600, 90); knock(from, 900, 1800, 70);};              // the light changing
  const engine = (from, to, rev, level) => {                                                    // rev(u) = turns a second
    let phase = 0;
    at(from, to - from, (t, u) => {phase += TAU * rev(u) / rate; return (Math.sin(phase) + .5 * Math.sin(phase * 2) + .28 * Math.sin(phase * 3)) * level * fade(u);});
  };
  const clunk = from => {thud(from, .55); burst(from, .2, 8000, 3000, 3000);};

  const scene = id => tl.scenes.find(s => s.id === id), q = tl.cues;
  const street = (s, level = 1) => bed(s.from, s.to, 900, 180, 1200 * level, t => .7 + .3 * Math.sin(t * .9));
  const birds = s => {for (let t = s.from + .5; t < s.to - .3; t += 1.1 + rnd() * 1.6) {const f = 2400 + rnd() * 900; for (let i = 0; i < 3; i++) tone(t + i * .11, .08, u => f + 700 * u, 700, u => Math.sin(Math.PI * u));}};
  tl.scenes.slice(1).forEach(s => whoosh(s.from - .3));

  const hook = scene('hook'), d = hook.to - hook.from, brake = hook.from + d * .2, stop = hook.from + d * .45;
  street(hook); birds(hook);
  engine(hook.from, stop, u => 62 + 30 * u, 1100);
  tick(hook.from + d * .12); tick(brake);
  horn(brake + .05, .45); horn(brake + .62, .5, 330); screech(brake, stop - brake);
  thud(stop, .8); whoosh(hook.from + d * .42, 6000); pop(q.hook.ligtas); pop(q.hook.barangay);

  const stopping = scene('stop'), pa = q.stop.pa;
  street(stopping); thud(stopping.from + .3); tone(stopping.from + .3, .4, () => 610, 1500, u => Math.exp(-u * 6));   // the sign lands
  engine(stopping.from, pa + .9, u => 55 + 75 * Math.sin(Math.PI * u), 1000);
  whoosh(pa - .2, 11000); horn(pa - .05, .55); screech(pa + .1, .5, 2200); pop(pa);

  const light = scene('light'), rush = q.light.nagmadali, green = q.light.berde;
  street(light); tick(q.light.light + .5); tick(green);
  engine(rush, light.to, u => 60 + 130 * u, 1800);
  screech(green, .75); horn(green + .1, .6); thud(green + .55);

  const signs = scene('signs'), when = a => signs.from + a * (signs.to - signs.from) / 4.2;
  street(signs);
  [0, .4, .8, 1.2, 1.7, 2.1, 2.5].forEach((a, i) => {const t = when(a) + .2; whoosh(when(a) - .1, 3500); thud(t, .5 + i * .05); tone(t, .3, () => 520 + i * 60, 1300, u => Math.exp(-u * 6));});

  const night = scene('night'), round = q.night.rotonda;
  bed(night.from, night.to, 8000, 2500, 2600, t => .85 + .15 * Math.sin(t * 2.3));              // rain
  for (let t = night.from; t < night.to; t += .03 + rnd() * .12) burst(t, .015, 9000, 3000, 2500 * rnd());
  for (let t = night.from + .4; t < night.to; t += .9) for (let i = 0; i < 2; i++) tone(t + i * .09, .05, () => 4300, 420, u => Math.sin(Math.PI * u));   // crickets
  [q.night.ilaw, q.night.karatula, q.night.karatula + .25].forEach((t, i) => {whoosh(t, 9000); tone(t, .6, u => 300 + 900 * u + i * 60, 1300);});
  thud(round, 1.2); thud(round + .08); chime(round + .2);

  const angry = scene('angry'), nena = q.angry.nena, gusto = q.angry.gusto, calm = q.angry.panoorin;
  street(angry); birds(angry);
  for (let t = angry.from + .3; t < calm; t += .1 + rnd() * .12) {const f = 150 + rnd() * 260; tone(t, .09 + rnd() * .08, u => f * (1 - .2 * u), 700 + rnd() * 700, u => Math.sin(Math.PI * u));}   // grumbling crowd
  pop(nena); pop(nena + .18); thud(gusto, .7); chime(calm + .2);

  const slow = scene('slow'), nod = q.slow.tumatawid;
  street(slow, .8); birds(slow);
  engine(slow.from, slow.to, () => 46, 650);
  horn(q.slow.bumagal + .2, .12, 520, 1500); pop(nod); chime(nod + .15); pop(q.slow.kumaunti);

  const why = scene('why'), relax = q.why.akala, child = q.why.hindi, halt = child + .45;
  street(why, .6); tick(why.from + .2);
  engine(why.from, halt, () => 58, 800);
  for (let t = relax + .5; t < child - .6; t += 1.3) {const h = hiss(700, 120); at(t, .8, (x, u) => h() * 5000 * Math.sin(Math.PI * u) ** 2);}   // dozing
  horn(child + .1, .5); screech(child + .1, .5); clunk(halt); pop(halt + .1);
  for (let t = halt + .6; t < why.to - .2; t += .75) {knock(t, 62, 6000, 22); knock(t + .18, 55, 4500, 22);}   // heartbeat

  const lesson = scene('lesson');
  street(lesson, .7); birds(lesson); pop(q.lesson.aral); pop(q.lesson.ikaw); chime(q.lesson.tumingin + .5);
  return Int16Array.from(out, v => Math.max(-29000, Math.min(29000, Math.round(v * .9))));
}
