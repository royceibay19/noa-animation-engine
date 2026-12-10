const fs = require('fs');
const R = (f, a, b) => {let s = fs.readFileSync(f, 'utf8'); if (s.split(a).length !== 2) throw Error(f + ' ' + a.slice(0, 70)); fs.writeFileSync(f, s.split(a).join(b));};
const f = 'v55/animals/story55.ts';
R(f, "      for (const p of run.scene.props) if (!before.has(p.id) && p.kind === 'bowl') run.visuals.push({id: p.id, visual: 'food_bowl'});", `      for (const p of run.scene.props) if (!before.has(p.id) && p.kind === 'bowl') run.visuals.push({id: p.id, visual: 'food_bowl'});
      // never claim a follow that cannot be seen: the plan must actually walk that person during the window
      for (const it of list.filter(l => l.kind === 'follow')) {
        const human = run.scene.actors.find((x: any) => x.id === it.human), at = posOn(human.path, it.start);
        let moved = 0;
        for (let g = it.start; g <= Math.min(it.end, run.to); g += 3) {const q = posOn(human.path, g); moved = Math.max(moved, Math.hypot(q[0] - at[0], q[2] - at[2]));}
        if (moved < MIN_WALK) {
          res.report = res.report.filter(r => !r.startsWith(\`\${it.animal} follows \${it.human} f\${it.start}-\`));
          res.unsupported.push(\`follow \${it.animal}: \${it.human} is not staged to walk f\${it.start}-\${it.end} (the planner placed no walk) - following is NOT visible; the animal only stays beside them\`);
        }
      }`);
R(f, "const ARM_VERBS = ", "const MIN_WALK = .3;   // metres a person must travel for \"follows\" to be visible\nconst ARM_REASONS = null; void ARM_REASONS;\nconst ARM_VERBS = ");
let s = fs.readFileSync(f, 'utf8').replace("const ARM_REASONS = null; void ARM_REASONS;\n", ''); fs.writeFileSync(f, s);
R('v55/tests/v55.test.ts', "test('turn artwork is only switched on", `test('a follow is only claimed when the person actually walks', () => {
  const {man} = apply('A dog followed Lito.', 'barangay_street');
  assert.ok(!man.interactions.some(l => /follows/.test(l)), man.interactions.join());
  assert.match(man.unsupported.join(), /not staged to walk.*NOT visible/);
});

test('turn artwork is only switched on`);
console.log('ok');
