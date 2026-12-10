// V5.3.1 vs V5.4 comparison of the SAME story: the same shot moments from both videos side by side (contact sheet,
// V5.3.1 top row / V5.4 bottom row) + full-resolution frame pairs.   node v54/tools/compare54.mjs <v53 run> <v54 run> <outDir>
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const [a, b, out] = process.argv.slice(2).map(p => path.resolve(p));
fs.mkdirSync(out, {recursive: true});
const info = dir => {
  const story = JSON.parse(fs.readFileSync(path.join(dir, 'story.json'), 'utf8')), rep = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  return {story, offset: Math.round((rep.qc?.hook?.offsetSeconds ?? 0) * 30), video: rep.outputs?.video ?? rep.qc?.video};
};
const A = info(a), B = info(b);
const frames = s => s.story.shots.map(x => s.offset + Math.round(x.startFrame + (x.endFrame - x.startFrame) * .55));
const fa = frames(A), fb = frames(B), n = Math.min(fa.length, fb.length);
const sheet = (src, fr, name) => spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-vf', `select='${fr.slice(0, n).map(f => `eq(n\\,${f})`).join('+')}',scale=216:384,tile=${n}x1:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, name)]);
sheet(A.video, fa, 'v531-row.png'); sheet(B.video, fb, 'v54-row.png');
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(out, 'v531-row.png'), '-i', path.join(out, 'v54-row.png'), '-filter_complex', 'vstack=inputs=2', path.join(out, 'compare-sheet.png')]);
const full = [0, Math.floor(n / 2), n - 2].filter((x, i, arr) => x >= 0 && arr.indexOf(x) === i);
for (const i of full) for (const [s, f, tag] of [[A, fa[i], 'v531'], [B, fb[i], 'v54']]) spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', s.video, '-vf', `select='eq(n\\,${f})'`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, `${A.story.shots[i].id}-${tag}.png`)]);
fs.writeFileSync(path.join(out, 'compare.json'), JSON.stringify({v531: {run: a, video: A.video, frames: fa}, v54: {run: b, video: B.video, frames: fb}, shots: A.story.shots.slice(0, n).map((s, i) => ({id: s.id, v531: s.location.id, v54: B.story.shots[i]?.location.id})), fullResolution: full.map(i => A.story.shots[i].id)}, null, 1));
console.log('compare', out);
