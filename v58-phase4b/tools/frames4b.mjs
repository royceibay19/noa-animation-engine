// Phase 4B sampled-frame verification: 3 frames per shot (u = .15/.5/.85) -> contact sheets + simple pixel sanity metrics.
// SAMPLED FRAMES ONLY: this is neither full-motion review nor human approval.   node tools/frames4b.mjs <phase4b out dir>
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const dir = path.resolve(process.argv[2]), board = JSON.parse(fs.readFileSync(path.join(dir, 'storyboard-4b.json'), 'utf8')).boards, video = path.join(dir, 'preview-4b.mp4');
const fr = path.join(dir, 'frames'); fs.mkdirSync(fr, {recursive: true});
const rows = [], qc = [];
for (const b of board) {
  const row = [];
  for (const u of [.15, .5, .85]) {
    const t = b.start + (b.end - b.start) * u, f = path.join(fr, `${b.shot}_${String(Math.round(u * 100))}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', t.toFixed(3), '-i', video, '-frames:v', '1', f]); row.push(f);
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', 'scale=54:96,format=gray', '-f', 'rawvideo', '-'], {maxBuffer: 1 << 20});
    const px = [...raw], mean = px.reduce((a, c) => a + c, 0) / px.length, sd = Math.sqrt(px.reduce((a, c) => a + (c - mean) ** 2, 0) / px.length);
    // flat horizontal band across the lower 60% (the 3C.2 "white block" signature): rows whose pixels barely vary AND match the row above
    let band = 0, run = 0; for (let y = 38; y < 96; y++) {const r = px.slice(y * 54, y * 54 + 54), m = r.reduce((a, c) => a + c, 0) / 54, v = Math.max(...r) - Math.min(...r); if (v < 6) {run++; band = Math.max(band, run);} else run = 0;}
    qc.push({shot: b.shot, u, mean: +mean.toFixed(1), sd: +sd.toFixed(1), blank: sd < 6 || mean < 8, flatBandRows: band, flatBandPct: +(band / 96 * 100).toFixed(0)});
  }
  rows.push({shot: b.shot, files: row, label: `${b.shot} ${b.kind} ${b.events.join('+')}`});
}
// 4 shots per sheet (3 frames each), labelled by file name order
for (let i = 0; i < rows.length; i += 4) {
  const part = rows.slice(i, i + 4), tmp = [];
  part.forEach((r, k) => {const out = path.join(fr, `row_${i + k}.png`); execFileSync('ffmpeg', ['-v', 'error', '-y', ...r.files.flatMap(f => ['-i', f]), '-filter_complex', `hstack=3,scale=810:-1`, out]); tmp.push(out);});
  const sheet = path.join(dir, `contact-sheet-${String(i / 4 + 1).padStart(2, '0')}.png`);
  if (tmp.length === 1) fs.copyFileSync(tmp[0], sheet); else execFileSync('ffmpeg', ['-v', 'error', '-y', ...tmp.flatMap(f => ['-i', f]), '-filter_complex', `vstack=${tmp.length}`, path.join(dir, `contact-sheet-${String(i / 4 + 1).padStart(2, '0')}.png`)]);
}
fs.writeFileSync(path.join(dir, 'contact-sheet-index.json'), JSON.stringify(rows.map((r, i) => ({sheet: 'contact-sheet-' + String(Math.floor(i / 4) + 1).padStart(2, '0') + '.png', row: i % 4 + 1, label: r.label})), null, 1));
fs.writeFileSync(path.join(dir, 'frame-qc-4b.json'), JSON.stringify(qc, null, 2));
const blank = qc.filter(x => x.blank), flat = qc.filter(x => x.flatBandPct >= 18);
console.log(`${qc.length} sampled frames; blank/black: ${blank.length ? blank.map(x => x.shot + '@' + x.u).join(',') : 'none'}; flat band >=18% of height (advisory): ${flat.length ? flat.map(x => x.shot + '@' + x.u + ' ' + x.flatBandPct + '%').join(', ') : 'none'}`);
