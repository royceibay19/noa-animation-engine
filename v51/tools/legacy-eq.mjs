// Does V5.1 --camera=legacy give the same cameras + framing corrections as M7 QC for a staged story?  node v51/tools/legacy-eq.mjs <story.json>
import fs from 'node:fs';
import {selectHook7} from '../../m7/rig/hook7.ts';
import {planQC as planQC7} from '../../m7/qc/plan7.ts';
import {planQC} from '../qc/plan51.ts';
import {frameState} from '../../m6/rig/sceneState.ts';
import {frameState51} from '../rig/sceneState51.ts';
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const hook = selectHook7({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame}, []);
const st = {...s, camera51: Object.fromEntries(s.shots.map(x => [x.id, {family: 'legacy', dir: 1, intensity: 1, window: [0, 1], source: 'legacy', reasons: []}]))};
let camDiff = 0; for (let f = 0; f < s.durationInFrames; f++) {const a = frameState(s, f).cam, b = frameState51(st, f).cam; if (JSON.stringify([a.pos, a.look, a.fov]) !== JSON.stringify([b.pos, b.look, b.fov])) camDiff++;}
const a = planQC7(s, hook).corrections, b = planQC(st, hook).corrections;
const diff = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
console.log(s.id, 'frames with different camera:', camDiff, '| shots with different corrections:', diff.length ? diff.map(k => `${k} m7=${JSON.stringify(a[k])} v51=${JSON.stringify(b[k])}`).join(' ; ') : 0);
