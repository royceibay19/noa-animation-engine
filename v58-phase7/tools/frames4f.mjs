// Phase 4D sampled-frame verification: per shot 5 frames (start, 33%, RISKIEST, 66%, end) -> contact sheets; per moving shot an 8-frame filmstrip.
// SAMPLED FRAMES ONLY - neither full-motion review nor human approval.   node tools/frames4f.mjs <phase4c out dir>
import fs from 'node:fs';
import path from 'node:path';
import {safeExec as execFileSync} from './proc6.mjs';
export function sample(dir, names = null) {   // Phase 7: names = {video, shots, perf} (explicit; the Phase 6 name guessing missed performance-6.json -> no contact frames)
  const v6 = fs.existsSync(path.join(dir, 'preview-6.mp4')), rep = JSON.parse(fs.readFileSync(path.join(dir, names?.shots ?? (v6 ? 'shots-6.json' : 'shots-5.json')), 'utf8')), video = path.join(dir, names?.video ?? (v6 ? 'preview-6.mp4' : 'preview-5.mp4')), fr = path.join(dir, 'frames'), fps = 30;
  fs.mkdirSync(fr, {recursive: true}); const rows = [], qc = [];
  const grab = (t, f) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', Math.max(0, t - .0003).toFixed(4), '-i', video, '-frames:v', '1', f]);
  for (const r of rep) {
    const n = r.narration.endFrame - r.narration.startFrame, loc = [1, Math.round(n * .33), r.visibility.riskiestFrame, Math.round(n * .66), n - 2].map(x => Math.max(0, Math.min(n - 1, x))), files = [];
    loc.forEach((l, i) => {const f = path.join(fr, `${r.id}_${i}.png`); grab((r.narration.startFrame + l) / fps, f); files.push(f);
      const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', 'scale=54:96,format=gray', '-f', 'rawvideo', '-'], {maxBuffer: 1 << 20}), px = [...raw], mean = px.reduce((a, c) => a + c, 0) / px.length, sd = Math.sqrt(px.reduce((a, c) => a + (c - mean) ** 2, 0) / px.length);
      qc.push({shot: r.id, frame: l, blank: sd < 6 || mean < 8, mean: +mean.toFixed(1), sd: +sd.toFixed(1)});});
    rows.push({id: r.id, label: `${r.id} ${r.role} ${r.composition.final} ${r.movement.final}`, files});
    if (r.movement.moving) {   // filmstrip: 8 evenly spaced frames across the move
      const fs8 = Array.from({length: 8}, (_, i) => {const l = Math.round((n - 1) * i / 7), f = path.join(fr, `${r.id}_s${i}.png`); grab((r.narration.startFrame + l) / fps, f); return f;});
      execFileSync('ffmpeg', ['-v', 'error', '-y', ...fs8.flatMap(f => ['-i', f]), '-filter_complex', 'hstack=8,scale=1620:-1', path.join(dir, `filmstrip-${r.id}.png`)]);
    }
  }
  const per = 3; rows.forEach((_, i) => {if (i % per) return; const part = rows.slice(i, i + per), tmp = part.map((r, k) => {const o = path.join(fr, `row_${i + k}.png`); execFileSync('ffmpeg', ['-v', 'error', '-y', ...r.files.flatMap(f => ['-i', f]), '-filter_complex', 'hstack=5,scale=1350:-1', o]); return o;});
    const sheet = path.join(dir, `contact-sheet-${String(i / per + 1).padStart(2, '0')}.png`); if (tmp.length === 1) fs.copyFileSync(tmp[0], sheet); else execFileSync('ffmpeg', ['-v', 'error', '-y', ...tmp.flatMap(f => ['-i', f]), '-filter_complex', `vstack=${tmp.length}`, sheet]);});
  // contact frames (pen strokes, bill picks / drops, handoffs) and the two frames around every cut: where the planned contact / transition must look right
  const perfFile = path.join(dir, names?.perf ?? ['performance-6.json', 'performance-5.json'].find(f => fs.existsSync(path.join(dir, f))) ?? 'performance-5.json'), extra = [];
  if (fs.existsSync(perfFile)) {
    const perf = JSON.parse(fs.readFileSync(perfFile, 'utf8'));
    for (const p of perf) {const c = p.contacts.filter(x => x.kind !== 'pen' || p.contacts.filter(y => y.kind === 'pen').indexOf(x) % 2 === 0); for (const x of c) extra.push({f: x.f, label: p.shot + ' ' + x.kind + ' ' + x.dist});}
    for (const r of rep) if (r.cut) {extra.push({f: r.narration.startFrame - 1, label: r.id + ' before cut'}, {f: r.narration.startFrame, label: r.id + ' after cut'});}
    const files = extra.map((e, i) => {const f = path.join(fr, 'c_' + i + '.png'); grab(Math.max(0, e.f) / fps, f); return f;});
    for (let i = 0; i < files.length; i += 6) {const part = files.slice(i, i + 6); while (part.length < 6) part.push(part[0]); const o = path.join(dir, 'contact-frames-' + String(i / 6 + 1).padStart(2, '0') + '.png'); execFileSync('ffmpeg', ['-v', 'error', '-y', ...part.flatMap(f => ['-i', f]), '-filter_complex', 'hstack=6,scale=1620:-1', o]);}
    fs.writeFileSync(path.join(dir, 'contact-frames-index.json'), JSON.stringify(extra.map((e, i) => ({sheet: 'contact-frames-' + String(Math.floor(i / 6) + 1).padStart(2, '0') + '.png', col: i % 6 + 1, frame: e.f, label: e.label})), null, 1));
  }
  fs.writeFileSync(path.join(dir, 'contact-sheet-index.json'), JSON.stringify(rows.map((r, i) => ({sheet: 'contact-sheet-' + String(Math.floor(i / per) + 1).padStart(2, '0') + '.png', row: i % per + 1, label: r.label, columns: 'start | 33% | riskiest | 66% | end'})), null, 1));
  fs.writeFileSync(path.join(dir, 'frame-qc-5.json'), JSON.stringify(qc, null, 2));
  return {frames: qc.length, blank: qc.filter(x => x.blank).map(x => x.shot + '@' + x.frame)};
}
if (process.argv[2] && process.argv[1].endsWith('frames4f.mjs')) console.log(JSON.stringify(sample(path.resolve(process.argv[2]))));
