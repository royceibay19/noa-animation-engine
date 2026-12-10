// V5.4 environment showcase video: several location families with their living world, slow camera moves, varied
// time / weather.   node v54/tools/showcase.mjs [--quick]   -> out/v54-showcase-<time>/showcase.mp4 (+ sheet, manifest)
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {FAMILY} from '../env/families.ts';
import {layoutFor} from '../env/layoutCache.ts';
import {planWorld, PRESETS} from '../world/world.ts';
import {startMonitor} from './perfmon.mjs';

const V54 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V54, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PER = 120, TAN = Math.tan(20 * Math.PI / 180);
const SEG = [
  ['barangay_street/doorstep', 'night', 'clear', 'dramatic', 'Barangay street at night', 'houses, sari-sari corner, poles + wires, tricycles'],
  ['sari_sari_store/default', 'day', 'clear', 'warm', 'Sari-sari store', 'store window, shelves, vendor'],
  ['market/default', 'day', 'clear', 'neutral', 'Market aisle', 'stalls, produce, vendors, jeepneys behind'],
  ['gov_office/office_floor', 'day', 'clear', 'neutral', 'Public service office', 'counter, queue chairs, clerks at desks'],
  ['classroom/default', 'day', 'clear', 'warm', 'Public-school classroom', 'blackboard, armchairs, students'],
  ['hospital_ward/default', 'day', 'clear', 'cool', 'Hospital ward', 'beds, curtains, nurse station'],
  ['polling_area/default', 'day', 'clear', 'neutral', 'Voting area', 'registration table, ballot box, queue'],
  ['flood_control_site/default', 'day', 'rain', 'storm', 'Flood-control construction', 'unfinished wall, rebar, barriers, rain'],
  ['flood_control_site/bridge', 'day', 'clear', 'neutral', 'Unfinished bridge', 'piers + deck across the river'],
  ['flooded_street/default', 'day', 'flood', 'storm', 'Flooded street', 'water, debris, rain, wading resident'],
];
const shots = SEG.map(([key, tod, wx, light, label, sub], i) => {
  // establishing framing (about 6.5 m of frame height, camera raised) so the place, not one wall, fills the shot
  const f = FAMILY[key], c = f.def.marks.center.pos, look = [c[0], 1.35, c[2] - 1.2], d = 6.5 / (2 * TAN);
  const side = i % 2 ? 1 : -1;
  return {key, seed: 5400 + i, timeOfDay: tod, weather: wx, lighting: light, fov: 40, label, sub, world: true,
    pos: [look[0] + side * .9, look[1] + 1.2, look[2] + d], look, pos1: [look[0] - side * .3, look[1] + .8, look[2] + d * .82], look1: [look[0] - side * .2, look[1], look[2]]};
});
fs.writeFileSync(path.join(V54, 'data', 'preview.json'), JSON.stringify({shots, per: PER}));
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const out = path.join(ROOT, 'out', `v54-showcase-${stamp}`); fs.mkdirSync(out);
// manifest: what each segment contains (same planner the productions use)
const manifest = shots.map(s => {
  const L = layoutFor(s.key, s.seed, {timeOfDay: s.timeOfDay, weather: s.weather}), f = FAMILY[s.key], m = f.def.marks;
  const w = planWorld({family: f.id, layout: L, seed: s.seed, from: 0, to: PER, preset: PRESETS.high, storyActors: [], usedDesigns: [], marksZ: Math.min(m.left.pos[2], m.center.pos[2], m.right.pos[2]), marksX: [m.left.pos[0], m.center.pos[0], m.right.pos[0]]});
  return {label: s.label, key: s.key, seed: s.seed, timeOfDay: s.timeOfDay, weather: s.weather, modules: L.counts, primitives: L.prims.length, colliders: L.colliders.length, signs: L.signs.map(x => x.lines.join(' / ')), extras: w.extras.map(e => `${e.id} ${e.character}`), vehicles: w.vehicles.map(v => `${v.kind} f${v.f0}-${v.f1}`), worldLog: w.log};
});
fs.writeFileSync(path.join(out, 'showcase-manifest.json'), JSON.stringify(manifest, null, 1));
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V54, 'render', 'index.ts'), publicDir: path.join(V54, 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: 'EnvPreview', browserExecutable: CHROME});
const video = path.join(out, 'showcase.mp4'), t0 = Date.now(), mon = startMonitor();
await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: video, concurrency: 2, browserExecutable: CHROME, muted: true});
const perf = mon.stop(), secs = (Date.now() - t0) / 1000;
const pick = shots.map((_, i) => i * PER + 70);
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='${pick.map(f => `eq(n\\,${f})`).join('+')}',scale=270:480,tile=5x2:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, 'showcase-sheet.png')]);
for (const [i, f] of [[0, pick[0]], [2, pick[2]], [4, pick[4]], [7, pick[7]]]) spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='eq(n\\,${f})'`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, `frame-${String(i).padStart(2, '0')}-${shots[i].key.replace(/\//g, '_')}.png`)]);
fs.writeFileSync(path.join(out, 'showcase-report.json'), JSON.stringify({video, seconds: +secs.toFixed(1), frames: shots.length * PER, fps: +(shots.length * PER / secs).toFixed(2), perf}, null, 1));
console.log(JSON.stringify({video, renderSeconds: +secs.toFixed(1), perf}));
