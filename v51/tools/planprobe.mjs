// Offline plan + stage + camera selection check of a narration text with ESTIMATED timing (no voice).
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {autoPlan, repairPlan} from '../../m7/planner/autoPlan.ts';
import {stage} from '../../m4/rig/stage.ts';
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs');
if (!SCHEMA.properties.planner.properties.provider.enum.includes('rule-based')) SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs'), {estimateTiming} = require('../../src/timing.cjs'), {validatePlan} = require('../../src/validate.cjs');
const CAPS = require('../../capabilities/v4-capabilities.json');
const text = fs.readFileSync(process.argv[2], 'utf8'), analysis = analyzeScript(text), t = estimateTiming(analysis.sentences);
const r = autoPlan('probe', analysis, t);
if (r.errors.length) {console.log('ERRORS', r.errors); process.exit(1);}
let res; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, analysis, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
console.log('valid', res.ok, res.errors.map(e => e.code + ' ' + e.msg));
for (const s of r.plan.shots) console.log(s.id, s.location.id, s.camera.size, s.camera.move, s.beat.emotion, s.actions.map(a => a.actor + ':' + a.verb + (a.target ? '>' + a.target : '')).join(' '));
const st = stage({story: 'probe', cast: r.plan.cast, shots: res.shots.map(s => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame}))});
console.log('unsupported', st.report.unsupported, st.report.unmappedVerbs, st.report.placeholders);
