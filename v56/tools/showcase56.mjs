// V5.6 narrator showcase: labelled excerpts of REAL V5.6 production renders (no new voice, no new staging), one per case:
// wide, medium, close (inset), two-person hand-over, walking, animal interaction, camera transition (a cut), CTA.
//   node v56/tools/showcase56.mjs <v56 run> [<v56 run> ...]      -> out/v56-showcase-<time>/narrator-showcase.mp4
// Segments are chosen automatically from each run's final narrator plan (narrator-qc.json) and story; picture and
// audio are cut from the rendered MP4 (narration included), labels are drawn on top. Writes only the new folder.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..', '..');
const runs = process.argv.slice(2).map(d => path.resolve(d));
if (!runs.length) throw new Error('usage: node v56/tools/showcase56.mjs <v56 run> [...]');
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const out = path.join(ROOT, 'out', `v56-showcase-${stamp}`); fs.mkdirSync(out);
const FONT = 'C\\:/Windows/Fonts/arialbd.ttf';
const R = runs.map(dir => {
  const story = JSON.parse(fs.readFileSync(path.join(dir, fs.existsSync(path.join(dir, 'story-final.json')) ? 'story-final.json' : 'story.json'), 'utf8')), rep = JSON.parse(fs.readFileSync(path.join(dir, 'report.json'), 'utf8'));
  const nq = JSON.parse(fs.readFileSync(path.join(dir, 'narrator-qc.json'), 'utf8')), video = rep.outputs.video;
  return {dir, story, rep, plan: nq.plan, video, offset: Math.round(rep.qc.hook.offsetSeconds * 30)};
});
const mode = (r, id) => r.plan.shots.find(s => s.shot === id)?.mode;
const size = (r, s) => (r.rep.qc.shots.find(x => x.id === s.id)?.size) ?? s.camera.size;
const verbs = s => s.actions.map(a => a.verb).join(' ');
const pick = [], used = new Set();
const take = (label, sub, test) => {
  for (const r of R) for (const s of r.story.shots) {
    const k = `${r.dir}|${s.id}`; if (used.has(k) || !test(r, s)) continue;
    used.add(k); pick.push({label, sub, r, from: s.startFrame, to: s.endFrame, shots: [s.id]}); return true;
  }
  pick.push({label, sub: 'NOT AVAILABLE in these runs', r: null}); return false;
};
take('WIDE SHOT', 'Noa stands in the scene, beside the action', (r, s) => size(r, s) === 'WS' && mode(r, s.id) === 'world');
take('MEDIUM SHOT', 'world-space Noa, camera-aware placement', (r, s) => size(r, s) === 'MS' && mode(r, s.id) === 'world');
take('CLOSE SHOT', 'close framing kept - small narrator inset', (r, s) => ['MCU', 'CU'].includes(size(r, s)) && mode(r, s.id) === 'inset');
take('HAND-OVER SHOT', 'the hand-over stays clear of Noa (framing as in the earlier version)', (r, s) => /hand|give/.test(verbs(s)) && mode(r, s.id) !== 'actor');
take('WALKING', 'the actor walks, Noa stands still', (r, s) => /walk|wade|run/.test(verbs(s)) && mode(r, s.id) === 'world');
take('ANIMAL', 'the puppy stays in view', (r, s) => (r.story.runs.some(x => (x.animals ?? []).some(t => t.present[0] < s.endFrame && t.present[1] > s.startFrame))) && mode(r, s.id) === 'world');
{ // a cut between two narrated shots with different narrator placements (2 shots)
  let ok = false;
  for (const r of R) {for (let i = 1; i < r.story.shots.length && !ok; i++) {const a = r.story.shots[i - 1], b = r.story.shots[i]; if (mode(r, a.id) !== 'actor' && mode(r, b.id) !== 'actor' && mode(r, a.id) !== mode(r, b.id)) {pick.push({label: 'CAMERA CUT', sub: `${a.id} -> ${b.id}: one Noa on each side of the cut`, r, from: Math.max(a.startFrame, a.endFrame - 45), to: Math.min(b.endFrame, b.startFrame + 60), shots: [a.id, b.id]}); ok = true;}} if (ok) break;}
  if (!ok) pick.push({label: 'CAMERA CUT', sub: 'NOT AVAILABLE in these runs', r: null});
}
take('CTA', 'Noa is the actor: he speaks, no second Noa', (r, s) => s.location.id === 'mind_space' && s === r.story.shots.at(-1));
const segs = [], lines = [];
for (const [i, p] of pick.entries()) {
  if (!p.r) {lines.push(`${p.label}: ${p.sub}`); continue;}
  const len = Math.min(p.to - p.from, 120), a = (p.r.offset + p.from) / 30, file = path.join(out, `seg${String(i).padStart(2, '0')}.mp4`);
  const esc = t => t.replace(/:/g, '\\:').replace(/'/g, '');
  const story = path.basename(p.r.dir).replace(/^v56-/, '').replace(/-en-.*/, '');
  // label strip at the very bottom (below the comment CTA zone .81-.95), so it never covers captions or the CTA
  const vf = `drawbox=x=0:y=1826:w=1080:h=94:color=black@0.6:t=fill,drawtext=fontfile='${FONT}':text='${esc(p.label)}':x=30:y=1836:fontsize=40:fontcolor=#ffe45b,drawtext=fontfile='${FONT}':text='${esc(p.sub)}':x=30:y=1882:fontsize=26:fontcolor=white,drawtext=fontfile='${FONT}':text='${esc(`${story} ${p.shots.join(' ')} - V5.6 render`)}':x=760:y=1846:fontsize=22:fontcolor=#cccccc`;
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', a.toFixed(3), '-i', p.r.video, '-t', (len / 30).toFixed(3), '-vf', vf, '-af', `afade=in:d=0.15,afade=out:st=${(len / 30 - .2).toFixed(2)}:d=0.2`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-c:a', 'aac', '-ar', '48000', file], {encoding: 'utf8'});
  if (r.status) throw new Error(r.stderr);
  segs.push(file); lines.push(`${p.label}: ${p.sub} <- ${path.basename(p.r.dir)} ${p.shots.join(', ')} (story f${p.from}-${p.from + len})`);
}
fs.writeFileSync(path.join(out, 'list.txt'), segs.map(f => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
const final = path.join(out, 'narrator-showcase.mp4');
spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'list.txt'), '-c', 'copy', final]);
for (const f of segs) fs.rmSync(f); fs.rmSync(path.join(out, 'list.txt'));
const dur = +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', final], {encoding: 'utf8'}).stdout;
spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', final, '-vf', 'fps=1/2,scale=180:320,tile=8x2:padding=4:color=white', '-frames:v', '1', path.join(out, 'narrator-showcase-sheet.png')]);
fs.writeFileSync(path.join(out, 'SEGMENTS.md'), `# V5.6 narrator showcase (${dur.toFixed(1)} s)\nExcerpts of real V5.6 renders (narration = the approved recordings of those runs).\n\n${lines.map(l => `- ${l}`).join('\n')}\n`);
console.log(`${final} (${dur.toFixed(1)} s)\n${lines.join('\n')}`);
