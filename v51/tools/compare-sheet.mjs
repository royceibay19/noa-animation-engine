// Start / end frame of every story shot from two rendered runs of the same story (e.g. --camera=legacy vs auto),
// as a 4-row sheet: V5 start, V5 end, V5.1 start, V5.1 end.   node v51/tools/compare-sheet.mjs <runA> <runB> <out.png>
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const [A, B, out] = process.argv.slice(2);
const frames = run => {
  const rep = JSON.parse(fs.readFileSync(path.join(run, 'report.json'), 'utf8')), st = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8'));
  const off = Math.round(rep.qc.hook.offsetSeconds * 30);
  return {video: rep.outputs.video, starts: st.shots.map(s => off + s.startFrame + 3), ends: st.shots.map(s => off + s.endFrame - 3), n: st.shots.length};
};
const a = frames(A), b = frames(B), tmp = [];
for (const [k, r, list] of [['a0', a, a.starts], ['a1', a, a.ends], ['b0', b, b.starts], ['b1', b, b.ends]]) {
  const f = path.join(path.dirname(out), `.row-${k}.png`); tmp.push(f);
  spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', r.video, '-vf', `select='${list.map(x => `eq(n\\,${x})`).join('+')}',scale=160:284,tile=${r.n}x1:padding=3:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', f]);
}
spawnSync('ffmpeg', ['-y', '-v', 'error', ...tmp.flatMap(f => ['-i', f]), '-filter_complex', `vstack=inputs=4`, out]);
for (const f of tmp) fs.rmSync(f, {force: true});
console.log(out);
