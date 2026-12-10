const fs = require('fs');
let f = 'v55/animals/rig.ts', s = fs.readFileSync(f, 'utf8');
const R = (a, b) => {if (s.split(a).length !== 2) throw Error(f + ': ' + a.slice(0, 70)); s = s.replace(a, b);};
R("    if (m > .02) hd = Math.atan2(a[0] - b[0], a[2] - b[2]); else if (m2 > .06) hd = Math.atan2(a2[0] - b[0], a2[2] - b[2]);",
`    if (m > .02) hd = Math.atan2(a[0] - b[0], a[2] - b[2]); else if (m2 > .06) hd = Math.atan2(a2[0] - b[0], a2[2] - b[2]);
    else {   // standing: face the target of an action that is running or about to start (eat at the bowl, look at a person)
      const act = track.actions.find(x => Array.isArray(x.target) && f >= x.start - 10 && f <= x.end && ['look', 'eat', 'drink', 'sniff', 'graze', 'peck'].includes(x.type));
      if (act) {const tg = act.target as V3, dx = tg[0] - b[0]; if (Math.abs(dx) > .05) hd = Math.sign(dx) * Math.PI / 2;}
    }`);
fs.writeFileSync(f, s);

f = 'v55/animals/interact.ts'; s = fs.readFileSync(f, 'utf8');
R("    const spot: V3 = [hp[0] + side * (.34 + L * .45), 0, hp[2] + .12];\n    const approach = it.start + 4;\n    moveAnimal(t, spot, Math.max(t.path[0].f, it.start - 40), approach);\n    const backPt: V3 = [spot[0] - side * L * .05, H * .78, spot[2]];",
`    // the animal stands beside the person, facing them, its head ~0.32 m from the person's centre (within arm reach)
    const spot: V3 = [hp[0] + side * (.32 + L * .5), 0, hp[2] + .12];
    const approach = it.start + 4;
    if (it.kind !== 'feed') moveAnimal(t, spot, Math.max(t.path[0].f, it.start - 40), approach);
    const headTop: V3 = [spot[0] - side * L * .45, sp.headH * d.size * .97, spot[2]];
    const backPt: V3 = [spot[0] - side * L * .05, H * .78, spot[2]];`);
R("      a.actions.push({type: 'move', at: [backPt[0], backPt[1] + .02, backPt[2]], hand, start: it.start + 8, end: it.end - 10} as Action);",
"      a.actions.push({type: 'move', at: [headTop[0], headTop[1] + .03, headTop[2]], hand, start: it.start + 8, end: it.end - 10} as Action);\n      t.actions.push({type: 'look', start: approach - 8, end: it.end, target: [hp[0], 1, hp[2]]});");
R("report.push(`${it.human} pets ${it.animal} (${sp.id}) with the ${hand === 'L' ? 'right' : 'left'} hand${crouch ? ', crouching' : ''}; contact point ${backPt.map(v => v.toFixed(2)).join(', ')}`);",
  "report.push(`${it.human} pets ${it.animal} (${sp.id}) on the head with the ${hand === 'L' ? 'right' : 'left'} hand${crouch ? ', crouching' : ''}; contact point ${headTop.map(v => v.toFixed(2)).join(', ')}`);");
R("      moveAnimal(t, eatAt, Math.max(t.path[0].f, it.start + 20), it.start + 40);", "      moveAnimal(t, eatAt, Math.max(t.path[0].f, it.start), it.start + 40);");
fs.writeFileSync(f, s);

f = 'v55/rig/performer55.ts'; s = fs.readFileSync(f, 'utf8');
R("      const knee = add(h, p((s === 'L' ? -1 : 1) * 18, 22));", "      const crouch = seatYOf(a) < .4;   // V5.5: no chair - a squat: knees further apart\n      const knee = add(h, crouch ? p((s === 'L' ? -1 : 1) * 34, 30) : p((s === 'L' ? -1 : 1) * 18, 22));");
fs.writeFileSync(f, s);

f = 'v55/tools/animalshow.mjs'; s = fs.readFileSync(f, 'utf8');
R("const camFor = (size, x = 0, z = 0, lift = .2) => {const d = Math.max(2.2, size * 3.2); return {pos: [x, Math.max(.6, size * .7) + lift + .3, z + d], look: [x, Math.max(.2, size * .45), z], fov: 34};};",
  "const camFor = (size, x = 0, z = 0) => {const d = Math.max(3.2, size * 6.8); return {pos: [x, Math.max(.7, size * .9), z + d], look: [x, Math.max(.2, size * .4), z], fov: 34};};");
R("cam: {pos: [.2, 1.3, 4.6], look: [.2, .7, 0], fov: 34}", "cam: {pos: [-.1, 1.4, 7.6], look: [-.1, .62, 0], fov: 34}");
R("[{f: 0, x: -.2, z: 0}, {f: 110, x: -.2, z: 0}, {f: 180, x: -1.6, z: .3}, {f: 200, x: -1.6, z: .3}]", "[{f: 0, x: -.2, z: 0}, {f: 110, x: -.2, z: 0}, {f: 180, x: -1.1, z: .3}, {f: 200, x: -1.1, z: .3}]");
R("[{f: 0, x: -1.0, z: 0}, {f: 15, x: -1.0, z: 0}, {f: 100, x: 1.4, z: .2}, {f: 150, x: 1.4, z: .2}, {f: 235, x: -.8, z: 0}, {f: 260, x: -.8, z: 0}]", "[{f: 0, x: -.6, z: 0}, {f: 15, x: -.6, z: 0}, {f: 100, x: 1.1, z: .2}, {f: 150, x: 1.1, z: .2}, {f: 235, x: -.6, z: 0}, {f: 260, x: -.6, z: 0}]");
R("'follow', 'dog-black', 'mang-tonyo', [{f: 0, x: -1.6, z: -.2}]", "'follow', 'dog-black', 'mang-tonyo', [{f: 0, x: -1.3, z: -.2}]");
R("'pet', 'dog-brown', 'ate-joy', [{f: 0, x: -2.2, z: .3}]", "'pet', 'dog-brown', 'ate-joy', [{f: 0, x: -1.6, z: .3}]");
R("'feed', 'cat-orange', 'mang-tonyo', [{f: 0, x: 2.4, z: .2}]", "'feed', 'cat-orange', 'mang-tonyo', [{f: 0, x: 1.4, z: .2}]");
fs.writeFileSync(f, s); console.log('ok');
