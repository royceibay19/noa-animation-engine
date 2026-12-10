// V5.5 diagnostic walking showcase (V5.4 top vs V5.5 bottom, same path, same camera).
//   node v55/tools/walkshow.mjs [--frames=a,b,c]  -> out/v55-walkshow-<time>/walkshow.mp4 (+ sheet, report)
// --frames renders only those frames as PNG stills (quick look) instead of the video.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve as resolveCharacter} from '../../v53/characters/registry.ts';
import {startMonitor} from '../../v54/tools/perfmon.mjs';

const V55 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V55, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const opt = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const FRONT = {pos: [0, 1.25, 5.6], look: [0, .9, 0]}, ARC = {pos: [2.2, 1.35, 5.1], look: [0, .9, 0]}, WIDE = {pos: [0, 1.6, 8.2], look: [0, .9, 0]}, HIGH = {pos: [0, 3.2, 5.0], look: [0, .6, 0]};
const walkR = [{f: 0, x: -1.6, z: 0}, {f: 15, x: -1.6, z: 0}, {f: 95, x: 1.4, z: 0}, {f: 125, x: 1.4, z: 0}];
const segments = [
  {label: 'walk to screen right, stop', character: 'mang-tonyo', turn: true, frames: 125, path: walkR, cam: [FRONT]},
  {label: 'walk to screen left, stop, turn back', character: 'mang-tonyo', turn: true, frames: 160, path: [{f: 0, x: 1.4, z: 0}, {f: 15, x: 1.4, z: 0}, {f: 95, x: -1.4, z: 0}, {f: 120, x: -1.4, z: 0}, {f: 150, x: -.6, z: 0}, {f: 160, x: -.6, z: 0}], cam: [FRONT]},
  {label: 'toward the camera, then away (rear travel)', character: 'mang-tonyo', turn: true, frames: 200, path: [{f: 0, x: 0, z: -2.4}, {f: 15, x: 0, z: -2.4}, {f: 85, x: 0, z: .8}, {f: 110, x: 0, z: .8}, {f: 180, x: 0, z: -2.4}, {f: 200, x: 0, z: -2.4}], cam: [FRONT]},
  {label: 'run, stop', character: 'mang-tonyo', turn: true, frames: 90, path: [{f: 0, x: -3.2, z: 0}, {f: 8, x: -3.2, z: 0}, {f: 60, x: 2.1, z: 0}, {f: 90, x: 2.1, z: 0}], cam: [WIDE]},
  {label: 'tired walk', character: 'mang-tonyo', turn: true, frames: 150, path: [{f: 0, x: -1.4, z: 0}, {f: 15, x: -1.4, z: 0}, {f: 135, x: 1.2, z: 0}, {f: 150, x: 1.2, z: 0}], gait: [{f: 0, style: 'tired'}], cam: [FRONT]},
  {label: 'carrying a bag in the RIGHT hand', character: 'mang-tonyo', turn: true, frames: 125, path: walkR, bag: 'L', cam: [FRONT]},
  {label: 'camera changes: front -> three-quarter -> high', character: 'mang-tonyo', turn: true, frames: 160, path: [{f: 0, x: -1.4, z: -.4}, {f: 10, x: -1.4, z: -.4}, {f: 140, x: 1.4, z: .4}, {f: 160, x: 1.4, z: .4}], cam: [FRONT, ARC, HIGH], camCut: [55, 110]},
  {label: 'slow motion 0.5x: walk right', character: 'mang-tonyo', turn: true, frames: 125, path: walkR, cam: [FRONT], slow: 2},
  {label: 'Noa (front-only artwork): right, then left', character: 'noa', turn: false, frames: 200, path: [{f: 0, x: -1.4, z: 0}, {f: 15, x: -1.4, z: 0}, {f: 90, x: 1.4, z: 0}, {f: 110, x: 1.4, z: 0}, {f: 185, x: -1.4, z: 0}, {f: 200, x: -1.4, z: 0}], cam: [FRONT]},
];
const castProfiles = {};
for (const id of new Set(segments.map(s => s.character))) {const r = resolveCharacter(id); castProfiles[id] = {version: r.version, sha256: r.sha256, profile: r.profile};}
const data = {segments, castProfiles};
fs.mkdirSync(path.join(V55, 'data'), {recursive: true});
fs.writeFileSync(path.join(V55, 'data', 'walkshow.json'), JSON.stringify(data));
const total = segments.reduce((x, s) => x + s.frames * (s.slow ?? 1), 0);
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V55, 'render', 'index.ts'), publicDir: path.join(ROOT, 'v54', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: 'WALK55', inputProps: data, browserExecutable: CHROME});
if (opt('frames')) {
  const dir = path.join(V55, 'tmp', 'walk'); fs.mkdirSync(dir, {recursive: true});
  for (const f of opt('frames').split(',').map(Number)) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(dir, `f${f}.png`), inputProps: data, browserExecutable: CHROME, scale: .5});
  console.log('stills in', dir); process.exit(0);
}
const out = path.join(ROOT, 'out', `v55-walkshow-${stamp}`); fs.mkdirSync(out, {recursive: true});
const video = path.join(out, 'walkshow.mp4'), t0 = Date.now(), mon = startMonitor();
await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: video, concurrency: 2, browserExecutable: CHROME, muted: true, inputProps: data});
const perf = mon.stop(), secs = (Date.now() - t0) / 1000;
let acc = 0; const picks = segments.map(s => {const f = acc + Math.round(s.frames * (s.slow ?? 1) * .45); acc += s.frames * (s.slow ?? 1); return f;});
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='${picks.map(f => `eq(n\\,${f})`).join('+')}',scale=270:480,tile=${picks.length}x1:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, 'walkshow-sheet.png')]);
fs.writeFileSync(path.join(out, 'walkshow-report.json'), JSON.stringify({video, frames: total, seconds: +secs.toFixed(1), fps: +(total / secs).toFixed(2), perf, segments: segments.map(s => ({label: s.label, character: s.character, turnArt: s.turn ? 'DRAFT (pending approval)' : 'front-only (approved)', frames: s.frames, slow: s.slow ?? 1}))}, null, 1));
console.log(JSON.stringify({video, frames: total, renderSeconds: +secs.toFixed(1), perf}));
