import fs from 'node:fs';
import {selectHook6, bandsAtVideo} from '../../m6/rig/hook6.ts';
import {planQC as planQC6} from '../../m6/qc/plan.ts';
import {planQC} from '../qc/plan7.ts';
import {frameViolations} from '../qc/framing7.ts';
const S = JSON.parse(fs.readFileSync('m4/data/stories.json', 'utf8'));
for (const s of S) {
  const inp = {story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame};
  const h = selectHook6(inp, []);
  const c6 = planQC6(s, h).corrections;
  const left = {};
  for (const sh of s.shots) for (let f = sh.startFrame; f < sh.endFrame; f++) for (const v of frameViolations(s, f, c6[sh.id] ?? {}, bandsAtVideo(h, s.words, f + h.offset))) left[v.kind + ' ' + sh.id] = (left[v.kind + ' ' + sh.id] ?? 0) + 1;
  const q = planQC(s, h);
  console.log('==', s.id, 'left by M6 corrections:', JSON.stringify(left));
  for (const x of q.findings.filter(x => /framing|sign|occlusion/.test(x.check))) console.log('  ', x.level, x.check, x.at, x.detail.slice(0, 200));
}
