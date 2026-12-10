import fs from 'node:fs';
import {createRequire} from 'node:module';
import {autoPlan, repairPlan} from '../planner/autoPlan54.ts';
import {stage} from '../rig/stage54.ts';
import {buildLayout} from '../env/families.ts';
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs'); SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs'), {estimateTiming} = require('../../src/timing.cjs'), {validatePlan} = require('../../src/validate.cjs'), CAPS = require('../../capabilities/v4-capabilities.json');
const a = analyzeScript(fs.readFileSync(process.argv[2], 'utf8')), t = estimateTiming(a.sentences), r = autoPlan('x', a, t);
let res; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, a, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
const bodies = {sam: {height: .92, worldScale: .8, torso: 1}, mia: {height: .9, worldScale: .8, torso: 1}, alex: {height: 1, worldScale: .8, torso: 1}};
const st = stage({story: 'x', cast: r.plan.cast, shots: res.shots.map(s => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame})), bodies});
for (const x of st.report.adjustments) console.log('  adj', x);
for (const run of st.runs.filter(r => r.location.startsWith('market'))) {
  const L = buildLayout(run.location, 1, {timeOfDay: 'day', weather: 'clear'}), stallC = L.colliders.filter(c => /^stall@0/.test(c.name));
  for (const ac of run.scene.actors) {
    const inside = ac.path.filter(p => stallC.some(c => p.x > c.min[0] && p.x < c.max[0] && p.z > c.min[2] && p.z < c.max[2]));
    console.log(run.key, ac.id, 'path', ac.path.map(p => `f${p.f}(${p.x.toFixed(2)},${p.z.toFixed(2)})`).join(' '), inside.length ? 'THROUGH STALL!' : '');
  }
}
