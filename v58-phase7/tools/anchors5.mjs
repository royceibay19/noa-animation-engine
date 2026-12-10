// V5.8 Phase 5 anchor sheets: for every beat anchor, the frames at anchor-8 / anchor / anchor+8 from the Phase 5 render (and, if a
// 4F render dir is given, the SAME frame numbers from it = before). Labelled with the meaning word. Sampled frames, NOT playback.
// node --no-warnings v58-phase6/tools/anchors5.mjs <phase5/6 out dir> [<4F out dir>]
import fs from 'node:fs';
import path from 'node:path';
import {safeExec as execFileSync} from './proc6.mjs';
const grab = (video, frames, dir, tag) => {   // one ffmpeg pass per video: select the frames, write them in order
  fs.mkdirSync(dir, {recursive: true}); const uniq = [...new Set(frames)].sort((a, b) => a - b);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `select='${uniq.map(f => `eq(n\\,${f})`).join('+')}',scale=180:320`, '-fps_mode', 'passthrough', path.join(dir, tag + '-%03d.png')]);
  return Object.fromEntries(uniq.map((f, i) => [f, path.join(dir, `${tag}-${String(i + 1).padStart(3, '0')}.png`)]));
};
export function anchorSheets(dir, before, names = null) {   // Phase 7: names = {video, manifest}
  dir = path.resolve(dir); if (before) before = path.resolve(before);
  const m = JSON.parse(fs.readFileSync(path.join(dir, names?.manifest ?? (fs.existsSync(path.join(dir, 'sync-manifest-6.json')) ? 'sync-manifest-6.json' : 'sync-manifest-5.json')), 'utf8')), beats = m.beats.filter(b => b.actual != null), D = path.join(dir, 'anchors'), tmp = path.join(D, 'tmp');
  const want = beats.flatMap(b => [b.actual - 8, b.actual, b.actual + 8].map(f => Math.max(0, f)));
  const beforeVideo = before && ['preview-6.mp4', 'preview-5.mp4', 'preview-4f.mp4'].map(f => path.join(before, f)).find(f => fs.existsSync(f));   // Phase 7: one lookup (the check and the grab once disagreed)
  const P5 = grab(path.join(dir, names?.video ?? (fs.existsSync(path.join(dir, 'preview-6.mp4')) ? 'preview-6.mp4' : 'preview-5.mp4')), want, tmp, 'p5'), PB = beforeVideo ? grab(beforeVideo, want, tmp, 'p4') : null;
  const sheets = [];
  for (let i = 0; i < beats.length; i += 4) {
    const rows = beats.slice(i, i + 4).map((b, j) => {const fr = [b.actual - 8, b.actual, b.actual + 8].map(f => Math.max(0, f)), cells = [...(PB ? fr.map(f => PB[f]) : []), ...fr.map(f => P5[f])], row = path.join(tmp, `row-${i + j}.png`);
      const label = `${b.shot} ${b.kind}  word "${(b.word ?? '').replace(/[^\w\- ]/g, '')}" @${b.target}  anchor @${b.actual} (${b.errFrames >= 0 ? '+' : ''}${b.errFrames} f)  ${PB ? '[before (previous phase render) | after (this render)] at anchor-8 / anchor / +8' : 'anchor-8 / anchor / +8'}`;
      fs.writeFileSync(path.join(tmp, `l${i + j}.txt`), label); if (!fs.existsSync(path.join(tmp, 'f.ttf'))) fs.copyFileSync('C:/Windows/Fonts/arial.ttf', path.join(tmp, 'f.ttf'));   // label via textfile + local font (no filtergraph escaping)
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...cells.flatMap(c => ['-i', c]), '-filter_complex', `${cells.map((_, k) => `[${k}]`).join('')}hstack=${cells.length},pad=iw:ih+28:0:28:white,drawtext=fontfile=f.ttf:textfile=l${i + j}.txt:x=6:y=6:fontsize=15:fontcolor=black`, row], {cwd: tmp}); return row;});
    const out = path.join(D, `anchors-${String(i / 4 + 1).padStart(2, '0')}.png`); if (rows.length === 1) fs.copyFileSync(rows[0], out); else execFileSync('ffmpeg', ['-v', 'error', '-y', ...rows.flatMap(r => ['-i', r]), '-filter_complex', `${rows.map((_, k) => `[${k}]`).join('')}vstack=${rows.length}`, out]);   /* vstack needs >= 2 inputs */ sheets.push(path.basename(out));
  }
  return {sheets: sheets.length, anchors: beats.length, before: !!PB};
}
if (process.argv[1] && process.argv[1].endsWith('anchors5.mjs')) console.log(JSON.stringify(anchorSheets(process.argv[2], process.argv[3])));
