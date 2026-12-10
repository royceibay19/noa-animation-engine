import fs from 'node:fs';
import {createRequire} from 'node:module';
import {autoPlan, repairPlan} from '../planner/autoPlan54.ts';
import {stage} from '../rig/stage54.ts';
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs'); SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs'), {estimateTiming} = require('../../src/timing.cjs'), {validatePlan} = require('../../src/validate.cjs'), CAPS = require('../../capabilities/v4-capabilities.json');
const a = analyzeScript(fs.readFileSync(process.argv[2], 'utf8')), t = estimateTiming(a.sentences), r = autoPlan('x', a, t);
if (r.errors.length) {console.log('ERRORS', r.errors); process.exit(0);}
let res; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, a, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
console.log('valid', res.ok, res.errors.map(e => e.msg));
for (const s of r.plan.shots) console.log(s.id, 'S' + s.anchor.sentence, s.location.id, s.camera.size, s.cast.map(c => c.role).join('+'), s.actions.map(x => x.actor + ':' + x.verb + (x.target ? '>' + x.target : '')).join(','), s.props.map(p => p.id).join(','));
const st = stage({story: 'x', cast: r.plan.cast, shots: res.shots.map(s => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame}))});
console.log('stage report', JSON.stringify({u: st.report.unsupported, v: st.report.unmappedVerbs, p: st.report.placeholders}));
console.log(r.plan.cast.map(c => c.role + '=' + c.character).join(', '));
