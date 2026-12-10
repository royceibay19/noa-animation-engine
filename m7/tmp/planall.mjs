import {createRequire} from 'node:module';
import {autoPlan, repairPlan} from '../planner/autoPlan.ts';
import {stage} from '../../m4/rig/stage.ts';
const require = createRequire(import.meta.url);
const {SCHEMA} = require('../../src/schema-check.cjs');
SCHEMA.properties.planner.properties.provider.enum.push('rule-based');
const {load} = require('../../src/cli.cjs');
const {validatePlan} = require('../../src/validate.cjs');
const CAPS = require('../../capabilities/v4-capabilities.json');
for (const id of ['vote-selling', 'flood-story', 'good-people-corrupt', 'lonely', 'zero-corruption']) {
  const ctx = load(id);
  const r = autoPlan(id, ctx.analysis, ctx.timing);
  if (r.errors.length) {console.log(`== ${id}: UNSUPPORTED\n   ` + r.errors.join('\n   ')); continue;}
  let res;
  for (let it = 0; it < 12; it++) {res = validatePlan(r.plan, ctx.analysis, ctx.timing, CAPS); if (res.ok || !repairPlan(r.plan, res.errors, r.decisions)) break;}
  const shots = res.shots.map(s => ({...s.shot, startFrame: s.startFrame, endFrame: s.endFrame}));
  const st = res.ok ? stage({story: id, cast: r.plan.cast, shots}) : null;
  console.log(`== ${id}: ${r.plan.shots.length} shots, locations ${r.plan.locations.map(l => l.id).join(',')}, cast ${r.plan.cast.map(c => c.role + '=' + c.character).join(',')} valid=${res.ok}`);
  for (const e of res.errors) console.log('   ERR', e.code, e.shot, e.msg.slice(0, 160));
  if (st) for (const [k, v] of Object.entries(st.report)) if (v.length && k !== 'adjustments') console.log('   stage', k, v.join(' | ').slice(0, 300));
  for (const s of r.plan.shots.slice(0, 40)) console.log(`   ${s.id} S${s.anchor.sentence}:${s.anchor.word} ${s.location.id}/${s.location.timeOfDay}/${s.location.weather} ${s.camera.size}/${s.camera.angle}/${s.camera.move} subj=${s.camera.subject} cast=${s.cast.map(c => c.role).join('+')} acts=${s.actions.map(a => a.actor + ':' + a.verb + (a.target ? '>' + a.target : '')).join(',')} props=${s.props.map(p => p.id + '@' + p.holder).join(',')}`);
}
