// V5.6 vs V5.5 regression: same narration bytes, same shots and timing, same story actors (paths, actions, expressions),
// same animals; lists every camera size / framing change (with its reason) and the narrator mode per shot; writes a
// contact sheet with V5.5 on top and V5.6 below (middle frame of every story shot, from the two real videos).
//   node v56/tools/compare56.mjs <v55 run> <v56 run>   -> <v56 run>/regression-vs-v55.json + compare-v55-top-v56-bottom.png
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';

const [A, B] = process.argv.slice(2).map(d => path.resolve(d));
const J = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const sa = J(A, 'story.json'), sb = J(B, fs.existsSync(path.join(B, 'story-final.json')) ? 'story-final.json' : 'story.json'), ra = J(A, 'report.json'), rb = J(B, 'report.json');
const out = {v55: A, v56: B, narrationSame: sha(path.join(A, 'narration.wav')) === sha(path.join(B, 'narration.wav')), shots: [], actors: [], animals: [], differences: []};
const strip = a => {const {words: _w, words56: _x, ...r} = a; return JSON.stringify(r);};
for (const s of sa.shots) {
  const t = sb.shots.find(x => x.id === s.id);
  const same = t && t.startFrame === s.startFrame && t.endFrame === s.endFrame && JSON.stringify(t.actions) === JSON.stringify(s.actions) && t.location.id === s.location.id;
  const sizeA = ra.qc.shots.find(x => x.id === s.id)?.size ?? s.camera.size, sizeB = rb.qc.shots.find(x => x.id === s.id)?.size ?? t?.camera.size;
  const nm = rb.qc.narrator?.modes?.find(x => x.shot === s.id);
  out.shots.push({shot: s.id, timingAndActionsSame: !!same, sizeV55: sizeA, sizeV56: sizeB, framingV56: (sb.corrections?.[s.id]?.why ?? []).join('; '), narrator: nm ? `${nm.mode}${nm.side ? ' ' + nm.side : ''}${nm.camera ? ' [' + nm.camera + ']' : ''}` : null});
  if (!same) out.differences.push(`${s.id}: timing / actions differ`);
}
for (const r of sa.runs) {
  const r2 = sb.runs.find(x => x.key === r.key);
  for (const a of r.scene.actors) {
    const b = r2?.scene.actors.find(x => x.id === a.id), same = !!b && strip(a) === strip(b);
    out.actors.push({run: r.key, actor: a.id, same}); if (!same) out.differences.push(`${r.key}/${a.id}: staging differs`);
  }
  for (const t of r.animals ?? []) {const u = r2?.animals?.find(x => x.id === t.id), same = !!u && JSON.stringify(u) === JSON.stringify(t); out.animals.push({run: r.key, animal: t.id, same}); if (!same) out.differences.push(`${r.key}/${t.id}: animal differs`);}
  const extra = (r2?.scene.actors ?? []).filter(x => !r.scene.actors.some(y => y.id === x.id)).map(x => x.id);
  if (extra.some(x => !x.startsWith('narr'))) out.differences.push(`${r.key}: unexpected new actors ${extra.join(', ')}`);
}
out.hook = {v55: ra.qc.hook.template, v56: rb.qc.hook.template};
out.warnings = {v55: ra.qc.findings.filter(f => f.level !== 'info').map(f => `${f.check} ${f.at}: ${f.detail}`), v56: rb.qc.findings.filter(f => f.level !== 'info').map(f => `${f.check} ${f.at}: ${f.detail}`)};
out.timing = {v55: {total: ra.elapsedSeconds, render: ra.qc.renderSeconds, ramAddedPeakGB: ra.perf?.ramAddedPeakGB}, v56: {total: rb.elapsedSeconds, render: rb.qc.renderSeconds, ramAddedPeakGB: rb.perf?.ramAddedPeakGB, narratorStage: rb.stages?.['6b visible narrator (V5.6)']}};
fs.writeFileSync(path.join(B, 'regression-vs-v55.json'), JSON.stringify(out, null, 1));
// contact sheet: middle frame of each story shot (video frame = hook offset + story frame)
const strip2 = (dir, rep, st, file) => {const o = Math.round(rep.qc.hook.offsetSeconds * 30), pick = st.shots.map(s => o + Math.round((s.startFrame + s.endFrame) / 2));
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', rep.outputs.video, '-vf', `select='${pick.map(f => `eq(n\\,${f})`).join('+')}',scale=180:320,tile=${pick.length}x1:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', file]);};
const ta = path.join(B, '_a.png'), tb = path.join(B, '_b.png'), cmp = path.join(B, 'compare-v55-top-v56-bottom.png');
strip2(A, ra, sa, ta); strip2(B, rb, sb, tb);
spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', ta, '-i', tb, '-filter_complex', 'vstack', cmp]); fs.rmSync(ta); fs.rmSync(tb);
console.log(JSON.stringify({narrationSame: out.narrationSame, differences: out.differences, hook: out.hook, warnings: out.warnings, timing: out.timing}, null, 1));
for (const s of out.shots) console.log(`${s.shot} ${s.sizeV55}->${s.sizeV56} ${s.timingAndActionsSame ? 'same' : 'DIFF'} | ${s.narrator} | ${s.framingV56}`);
