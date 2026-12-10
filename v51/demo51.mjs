// V5.1 labeled eight-move camera demo from EXISTING approved assets (no voice generation):
//   node v51/demo51.mjs [--source=<staged story.json of an earlier M7/V5.1 run>] [--stills-only]
// Each camera family gets one whole shot of the staged story (the shot whose story features suit the family best and
// on which the move passes the V5.1 camera safety QC at its default intensity), rendered with the production
// StoryScene and camera math. Picture only + the CC0 music bed (the narration would not match the re-ordered shots).
// Writes only out/v51-demo-<time>/ and v51/data/demo.json.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {FAMILIES} from './rig/camera51.ts';
import {features, score, shape} from './rig/select51.ts';
import {checkMove} from './qc/plan51.ts';
import {frameState51} from './rig/sceneState51.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const args = process.argv.slice(2), opt = k => (args.find(a => a.startsWith(`--${k}=`)) ?? '').slice(k.length + 3);
const src = path.resolve(opt('source') || path.join(ROOT, 'out', 'm7-unpaid-fee-20261126-200033', 'story.json'));
const story = JSON.parse(fs.readFileSync(src, 'utf8'));
const TITLE = {'dolly-in': 'DOLLY IN', 'dolly-out': 'DOLLY OUT', truck: 'TRUCK', pan: 'PAN', tilt: 'TILT', pedestal: 'PEDESTAL', arc: 'ARC', crane: 'CRANE / JIB'};
const NOTE = {
  'dolly-in': 'camera physically travels toward the subject - field of view fixed (not a zoom)',
  'dolly-out': 'camera physically travels away - field of view fixed',
  truck: 'camera slides sideways, orientation unchanged',
  pan: 'camera stays put and turns horizontally onto the subject',
  tilt: 'camera stays put and turns vertically onto the subject',
  pedestal: 'camera rises / sinks straight up or down, orientation unchanged',
  arc: 'bounded arc around the subject (capped for flat 2D characters)',
  crane: 'jib sweep: rises and swings sideways, aim locked on the subject',
};
const LABEL_BANDS = () => [{name: 'demo label', y0: .03, y1: .15}, {name: 'demo readout', y0: .9, y1: .96}];

const t0 = Date.now();
const runDir = path.join(ROOT, 'out', `v51-demo-${new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-')}`);
fs.mkdirSync(runDir, {recursive: false});
const log = (...a) => {const l = a.join(' '); console.log(l); fs.appendFileSync(path.join(runDir, 'log.txt'), l + '\n');};
log(`V5.1 camera demo from ${src}`);
const usable = story.shots.map((s, i) => ({s, i, F: features(story, i)})).filter(x => x.F.seconds >= 2.4 && x.F.seconds <= 5.4);
const used = new Set(), segments = [], report = [];
for (const [n, fam] of FAMILIES.entries()) {
  const ranked = usable.map(x => ({...x, sc: score(x.F, []).find(c => c.family === fam).score})).sort((a, b) => (used.has(a.s.id) - used.has(b.s.id)) || b.sc - a.sc || a.i - b.i);
  let pick = null;
  for (const c of ranked) {
    const req = {...shape(fam, c.F, [], 1), intensity: 1, source: 'override', reasons: [`demo: ${fam}`], requested: {family: fam, intensity: 1}};
    const r = checkMove(story, c.s.id, req, LABEL_BANDS);
    log(`  ${fam} on ${c.s.id} (fit ${c.sc}): ${r.decision.outcome}${r.decision.outcome === 'accepted' ? '' : ' - ' + r.decision.reason}`);
    if (r.decision.outcome === 'accepted') {pick = {c, r}; break;}
    if (!pick && r.decision.outcome === 'reduced') pick = {c, r};
  }
  if (!pick) {log(`  ${fam}: no shot of this story takes the move safely - segment skipped`); continue;}
  used.add(pick.c.s.id);
  const mv = pick.r.decision.final, corr = pick.r.framing.correction, sh = pick.c.s;
  const at = f => {const st = frameState51({...story, camera51: {[sh.id]: mv}}, f, corr); return {pos: st.cam.pos.map(v => +v.toFixed(3)), look: st.cam.look.map(v => +v.toFixed(3)), fov: st.cam.fov, dist: +Math.hypot(...st.cam.pos.map((v, k) => v - st.subject[k])).toFixed(3)};};
  const qc = pick.r.decision.outcome === 'accepted' ? `pass (${pick.r.framing.remaining.length} issue frames)` : `${pick.r.decision.outcome}`;
  segments.push({n: n + 1, family: fam, title: TITLE[fam], note: NOTE[fam], shot: sh.id, srcFrom: sh.startFrame, srcTo: sh.endFrame, move: mv, corr, qc});
  report.push({family: fam, shot: sh.id, seconds: +((sh.endFrame - sh.startFrame) / 30).toFixed(2), fit: pick.c.sc, outcome: pick.r.decision.outcome, intensity: mv.intensity, dir: mv.dir, correction: corr, start: at(sh.startFrame), end: at(sh.endFrame - 1), attempts: pick.r.decision.attempts});
}
const total = segments.reduce((n, s) => n + s.srcTo - s.srcFrom, 0);
const item = {id: `${story.id}-camera-demo`, story, segments, total, music: 'm5audio/music_pulse.wav'};
fs.writeFileSync(path.join(HERE, 'data', 'demo.json'), JSON.stringify([item]));
fs.writeFileSync(path.join(runDir, 'demo-report.json'), JSON.stringify({source: src, segments: report}, null, 2));
log(`  ${segments.length} segments, ${(total / 30).toFixed(1)} s; QC ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler');
const {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(HERE, 'public'), enableCaching: false,
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: `DEMO-${item.id}`, inputProps: item, browserExecutable: CHROME});
const video = path.join(runDir, 'camera-demo.mp4');
if (args.includes('--stills-only')) {
  let off = 0;
  for (const s of segments) {for (const u of [0, .5, 1]) {const f = off + Math.min(s.srcTo - s.srcFrom - 1, Math.round(u * (s.srcTo - s.srcFrom - 1))); await renderStill({composition: comp, serveUrl, frame: f, output: path.join(runDir, `seg${s.n}-${s.family}-${u}.png`), inputProps: item, browserExecutable: CHROME, scale: .3});} off += s.srcTo - s.srcFrom;}
  log('stills only'); process.exit(0);
}
const r0 = Date.now();
await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: video, inputProps: item, concurrency: Number(process.env.NOA_CONCURRENCY ?? 2), browserExecutable: CHROME});
const renderSeconds = (Date.now() - r0) / 1000;
const pj = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=width,height', '-of', 'json', video], {encoding: 'utf8'}).stdout);
const vs = pj.streams.find(s => s.width);
// contact sheet: first / middle / last frame of every segment (8 rows x 3)
const picks = []; let off = 0;
for (const s of segments) {const L = s.srcTo - s.srcFrom; picks.push(off + 2, off + Math.round(L / 2), off + L - 2); off += L;}
const sheet = path.join(runDir, 'camera-demo-sheet.png');
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='${picks.map(f => `eq(n\\,${f})`).join('+')}',scale=240:426,tile=6x${Math.ceil(picks.length / 6)}:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', sheet]);
log(`render ${renderSeconds.toFixed(1)} s, ${vs.width}x${vs.height}, ${(+pj.format.duration).toFixed(2)} s -> ${video}\nsheet ${sheet}\ntotal ${((Date.now() - t0) / 1000).toFixed(1)} s`);
fs.writeFileSync(path.join(runDir, 'demo-report.json'), JSON.stringify({source: src, video, sheet, renderSeconds, width: vs.width, height: vs.height, duration: +pj.format.duration, segments: report}, null, 2));
