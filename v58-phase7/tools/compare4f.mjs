// Before / after sheets: the SAME frame (33% / 66% of each shot) from the approved 4E render (left) and the 4F render (right).
// node --no-warnings v58-phase5/tools/compare4f.mjs <4E out dir> <4F out dir>      (sampled frames from both renders; not motion playback)
import fs from 'node:fs';
import path from 'node:path';
import {safeExec as execFileSync} from './proc6.mjs';
const [a, b] = process.argv.slice(2); if (!a || !b) throw Error('usage: compare4f.mjs <4E dir> <4F dir>');
const shots = JSON.parse(fs.readFileSync(path.join(b, fs.existsSync(path.join(b, 'shots-5.json')) ? 'shots-5.json' : 'shots-4f.json'), 'utf8')), pairs = [];
for (const s of shots) for (const k of [1, 3]) {const L = path.join(a, 'frames', `${s.id}_${k}.png`), R = path.join(b, 'frames', `${s.id}_${k}.png`); if (fs.existsSync(L) && fs.existsSync(R)) pairs.push({shot: s.id, k, L, R});}
const dir = path.join(b, 'compare'); fs.mkdirSync(dir, {recursive: true}); const index = [];
for (let i = 0; i < pairs.length; i += 6) {   // 6 pairs per sheet: 3 per row, each pair = [4E | 4F] at 270x480
  const grp = pairs.slice(i, i + 6), cells = grp.map((p, j) => {const f = path.join(dir, `pair-${i + j}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', p.L, '-i', p.R, '-filter_complex', '[0]scale=270:480[l];[1]scale=270:480[r];[l][r]hstack=2,pad=548:480:4:0:white', f]); return f;});
  while (cells.length < 6) cells.push(cells[cells.length - 1]);
  const out = path.join(dir, `before-after-${String(i / 6 + 1).padStart(2, '0')}.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...cells.flatMap(f => ['-i', f]), '-filter_complex', '[0][1][2]hstack=3[t];[3][4][5]hstack=3[u];[t][u]vstack=2', out]);
  index.push({sheet: path.basename(out), pairs: grp.map(p => `${p.shot}@${p.k === 1 ? '33%' : '66%'}`), layout: 'each pair: LEFT = 4E (approved), RIGHT = 4F; 3 pairs per row, 2 rows'});
}
fs.writeFileSync(path.join(dir, 'before-after-index.json'), JSON.stringify(index, null, 1)); console.log(JSON.stringify({sheets: index.length, pairs: pairs.length}));
