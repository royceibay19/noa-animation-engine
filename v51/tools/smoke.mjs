// Dev smoke check: selection + camera safety QC on an existing staged story (no rendering).  node v51/tools/smoke.mjs <story.json>
import fs from 'node:fs';
import {selectCameras} from '../rig/select51.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {planQC} from '../qc/plan51.ts';
const story = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const t0 = Date.now();
const sel = selectCameras(story);
story.camera51 = Object.fromEntries(sel.map(x => [x.shot, x.move]));
for (const x of sel) console.log(x.shot, x.features.seconds.toFixed(1), x.move.family, x.move.intensity, '|', x.move.reasons.join('; '), '| next', x.candidates.slice(1, 3).map(c => c.family + ' ' + c.score).join(', '));
const hook = selectHook7({story: story.id, sentences: story.sentences, words: story.words, names: story.names, planShots: story.planShots, clipShots: story.shots, clipFrames: story.durationInFrames, narrationEnd: story.narration.endFrame}, []);
const q = planQC(story, hook);
for (const d of q.cameraDecisions) console.log(d.shot, d.requested.family + '@' + d.requested.intensity, '->', d.final.family + '@' + d.final.intensity, d.outcome, d.reason, JSON.stringify(d.attempts.map(a => [a.intensity, a.cost, a.kinds.join('/')])), 'hold', d.hold.cost);
for (const x of q.findings.filter(x => x.level !== 'info')) console.log(`[${x.level}] ${x.check} ${x.at}: ${x.detail}`);
console.log('QC seconds', (Date.now() - t0) / 1000);
