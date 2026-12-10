import {createRequire} from 'node:module';
import {autoPlan, repairPlan} from '../planner/autoPlan54.ts';
import {stage} from '../rig/stage54.ts';
import {buildLayout} from '../env/families.ts';
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs'); SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {analyzeScript} = require('../../src/analyzer.cjs'), {alignToNarration} = require('../../src/timing.cjs'), {validatePlan} = require('../../src/validate.cjs'), CAPS = require('../../capabilities/v4-capabilities.json');
import fs from 'node:fs';
const text = fs.readFileSync('v54/input/short-cup.en.txt', 'utf8');
const a = analyzeScript(text), t = alignToNarration(a.sentences, {ready: true, duration: text.split(/s+/).length * .45 + 1, words: text.split(/\s+/).map((w, i) => ({text: w, start: i * .45, end: i * .45 + .4}))});
const r = autoPlan('t', a, t); let res; for (let i = 0; i < 15; i++) {res = validatePlan(r.plan, a, t, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
console.log('ok', res.ok, JSON.stringify(res.errors).slice(0, 600), r.plan.shots.map(s => s.id + ':' + s.cast.map(c => c.role + '@' + c.position).join('+') + ' ' + s.actions.map(x => x.actor + ':' + x.verb + '>' + (x.to ?? '')).join(',')).join(' | '));
const bodies = {sam: {height: .92, worldScale: .8, torso: 1}, mia: {height: .9, worldScale: .8, torso: 1}, alex: {height: 1, worldScale: .8, torso: 1}, noa: {height: 1, worldScale: .8, torso: 1}};
const st = stage({story: 't', cast: r.plan.cast, shots: res.shots.map(s => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame})), bodies});
console.log(st.report.adjustments.join(' | '));
for (const ac of st.runs[0].scene.actors) console.log(ac.id, ac.path.map(p => `f${p.f}(${p.x.toFixed(2)},${p.z.toFixed(2)})`).join(' '));
console.log(buildLayout('market/default', 1, {timeOfDay: 'day', weather: 'clear'}).colliders.filter(c => /^stall/.test(c.name)).map(c => c.name + ' ' + c.min.map(v => v.toFixed(2)) + '/' + c.max.map(v => v.toFixed(2))).join(' | '));
