// Diagnostic (no rendering): V5.5 story.json -> V5.1 camera selection -> hook -> V5.6 pre-render QC -> narrator placement.
//   node v56/tools/diag-narrate.mjs out/<v55 run>
import fs from 'node:fs';
import path from 'node:path';
import {selectCameras} from '../../v55/rig/select55.ts';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {planQC} from '../qc/plan56x.ts';
import {narrate} from '../narrator/narrator56.ts';
const dir = path.resolve(process.argv[2]), story = JSON.parse(fs.readFileSync(path.join(dir, 'story.json'), 'utf8'));
const t0 = Date.now();
story.camera51 = Object.fromEntries(selectCameras(story, {mode: 'auto', overrides: {}, intensityScale: 1}).map(x => [x.shot, x.move]));
const hist = JSON.parse(fs.readFileSync('v55/history/en/hooks.json', 'utf8'));
const hook = selectHook7({story: story.id, sentences: story.sentences, words: story.words, names: story.names, planShots: story.planShots, clipShots: story.shots, clipFrames: story.durationInFrames, narrationEnd: story.narration.endFrame}, hist, {hookSeconds: 'auto'});
const q = planQC(story, hook);
const st = {...story, corrections: q.corrections, camera51: q.camera51};
const t1 = Date.now();
const r = narrate(st, hook, s => console.log(s));
console.log(`QC ${((t1 - t0) / 1000).toFixed(1)} s, narrator ${((Date.now() - t1) / 1000).toFixed(1)} s; hook ${hook.template} offset ${hook.offset}`);
for (const s of r.narrator.shots) console.log(s.shot, s.mode, s.side ?? s.corner ?? '', JSON.stringify(s.at ?? ''), JSON.stringify(s.r ?? ''), '|', s.why, '|', s.gestures.join('; '));
fs.mkdirSync('v56/tmp', {recursive: true});
fs.writeFileSync(`v56/tmp/diag-${story.id}.json`, JSON.stringify({story: r.story, hook, qc: {hookCorr: q.hookCorr, hookZoom: q.hookZoom, split: q.split}}));
