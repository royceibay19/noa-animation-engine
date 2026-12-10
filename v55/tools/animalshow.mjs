// V5.5 animal lineup + action showcase + interactions.
//   node v55/tools/animalshow.mjs [--frames=a,b,c] [--only=label-substring]  -> out/v55-animals-<time>/animals.mp4 (+ sheet, report)
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve as resolveCharacter} from '../../v53/characters/registry.ts';
import {SPECIES, REGISTRY, designOf} from '../animals/species.ts';
import {applyInteractions} from '../animals/interact.ts';
import {bakeAnimal} from '../animals/rig.ts';
import {startMonitor} from '../../v54/tools/perfmon.mjs';

const V55 = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ROOT = path.resolve(V55, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules'), CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const opt = k => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const human = (id, character, path, extra = {}) => ({id, character, scale: .8, height: character === 'ate-joy' ? .95 : 1, seed: 11, path, emotions: [{f: 0, e: 'neutral'}], actions: [], surface: 'ground', turn: true, ...extra});
const camFor = (size, x = 0, z = 0) => {const d = Math.max(3.8, size * 7.6); return {pos: [x, Math.max(.7, size * .9), z + d], look: [x, Math.max(.2, size * .4), z], fov: 34};};
const segments = [];

// 1) lineups (two rows, staggered, a person for scale)
const lineup = (label, ids, rows, cam) => {
  const animals = ids.map((id, i) => ({id: `a${i}`, design: id, role: 'story', path: [{f: 0, x: rows[i][0], z: rows[i][1]}, {f: 1, x: rows[i][0] + .001, z: rows[i][1]}], actions: [{type: 'look', start: 30, end: 80, target: [rows[i][0] - 1, 0, 2]}]}));
  segments.push({label, frames: 110, humans: [human('p', 'mang-tonyo', [{f: 0, x: rows.at(-1)[0] + 1.1, z: rows.at(-1)[1]}])], props: [], animals, cam, notes: [{from: 0, to: 110, text: ids.map(id => `${id}`).join(' · ')}],
    tags: ids.map((id, i) => ({animal: `a${i}`, text: `${SPECIES[designOf(id).species].label.split(' (')[0]}`}))});
};
lineup('Animal lineup: small animals', ['bird' === 'x' ? '' : 'maya-brown', 'puppy-brown', 'cat-orange', 'hen-brown', 'rooster-red', 'dog-brown'], [[-.9, .8], [0, .8], [.9, .8], [-1.0, -.6], [.1, -.6], [1.2, -.6]], {pos: [0, 1.7, 9.5], look: [.2, .3, 0], fov: 34});
lineup('Animal lineup: farm animals', ['pig-pink', 'goat-white', 'cow-brown', 'carabao-grey'], [[-1.1, .9], [1.2, .9], [-1.3, -1.8], [1.7, -1.8]], {pos: [0, 2.6, 17], look: [.3, .6, -.5], fov: 34});

// 2) one action segment per species: walk in, actions, leave
const PLAN = {
  'dog-brown': ['sniff', 'wag', 'bark', 'sit', 'rest'], 'puppy-spotted': ['wag', 'bark', 'sit', 'whimper', 'rest'], 'cat-grey': ['sit', 'meow', 'purr', 'rest'],
  'hen-white': ['peck', 'cluck', 'flap'], 'rooster-red': ['crow', 'peck', 'flap'], 'maya-brown': ['peck', 'chirp', 'flap', 'fly', 'land'],
  'carabao-grey': ['graze', 'moo', 'tail-swish', 'rest'], 'cow-brown': ['graze', 'moo', 'tail-swish'], 'pig-pink': ['sniff', 'oink', 'eat', 'rest'], 'goat-white': ['graze', 'bleat', 'rest'],
};
for (const [id, acts] of Object.entries(PLAN)) {
  const d = designOf(id), sp = SPECIES[d.species], L = sp.length * d.size, H = sp.height * d.size;
  const enter = 60, per = 42, x0 = -Math.max(1.4, L * 1.6), x1 = 0;
  const actions = [], notes = [{from: 0, to: enter, text: `walk in (${sp.kind === 'bird' && sp.gaits.includes('hop') ? 'hop' : 'walk'})`}];
  let f = enter + 6, flight;
  for (const a of acts) {
    const len = a === 'rest' ? 60 : a === 'fly' ? 50 : per;
    actions.push({type: a, start: f, end: f + len - 6});
    notes.push({from: f - 3, to: f + len - 3, text: a});
    if (a === 'fly') flight = [{f, y: 0}, {f: f + 30, y: .9}, {f: f + len + 30, y: .9}];
    if (a === 'land') flight = [...flight.slice(0, 2), {f: f - 2, y: .9}, {f: f + 26, y: 0}];
    f += len;
  }
  const leave = f + 6, run = sp.run > 1.5 ? Math.max(1.8, L * 3.5) : L * 2;
  const pathA = [{f: 0, x: x0, z: 0}, {f: 8, x: x0, z: 0}, {f: enter, x: x1, z: 0}, {f: leave, x: x1, z: 0}, {f: leave + Math.round(run / sp.run * 30 * 1.6), x: x1 + run, z: 0}, {f: leave + 60, x: x1 + run, z: 0}];
  notes.push({from: leave, to: leave + 60, text: sp.kind === 'bird' && sp.flies ? 'hop away' : 'run'});
  const t = {id: 'a', design: id, role: 'story', path: pathA, actions, ...(flight ? {flight} : {})};
  const b = bakeAnimal(t, leave + 60);
  segments.push({label: `${sp.label} - actions (${id})`, frames: leave + 60, humans: [], props: [], animals: [t], cam: camFor(Math.max(L, H * 1.3), L * .4, 0), notes, diag: b.diagnostics});
}

// 3) interactions (person + animal, contact constraints from v55/animals/interact.ts)
const inter = (label, kind, design, person, animalPath, frames, start, end, humanPath, extraNotes = []) => {
  const humans = [human('p', person, humanPath)], props = [], tracks = [{id: 'a', design, role: 'story', path: animalPath, actions: []}];
  const r = applyInteractions(humans, props, tracks, [{kind, human: 'p', animal: 'a', start, end}], frames);
  segments.push({label, frames, humans, props, animals: tracks, cam: kind === 'follow' ? {pos: [0, 1.5, 10.2], look: [0, .62, 0], fov: 34} : {pos: [-.1, 1.4, 7.6], look: [-.1, .62, 0], fov: 34}, notes: [...extraNotes, ...r.report.map(text => ({from: start, to: end, text})), ...r.unsupported.map(text => ({from: 0, to: frames, text: 'NOT PERFORMED: ' + text}))]});
};
inter('Interaction: petting a dog', 'pet', 'dog-brown', 'ate-joy', [{f: 0, x: -1.6, z: .3}], 170, 50, 150, [{f: 0, x: .2, z: 0}]);
inter('Interaction: feeding a cat', 'feed', 'cat-orange', 'mang-tonyo', [{f: 0, x: 1.4, z: .2}], 200, 30, 190, [{f: 0, x: -.1, z: 0}]);
inter('Interaction: rescuing and carrying a puppy', 'rescue', 'puppy-brown', 'ate-joy', [{f: 0, x: .7, z: .2}], 200, 40, 200, [{f: 0, x: -.2, z: 0}, {f: 110, x: -.2, z: 0}, {f: 180, x: -1.1, z: .3}, {f: 200, x: -1.1, z: .3}]);
inter('Interaction: a dog follows a person', 'follow', 'dog-black', 'mang-tonyo', [{f: 0, x: -1.3, z: -.2}], 260, 0, 260, [{f: 0, x: -.6, z: 0}, {f: 15, x: -.6, z: 0}, {f: 100, x: 1.1, z: .2}, {f: 150, x: 1.1, z: .2}, {f: 235, x: -.6, z: 0}, {f: 260, x: -.6, z: 0}]);

const only = opt('only'); const segs = only ? segments.filter(s => s.label.toLowerCase().includes(only.toLowerCase())) : segments;
const castProfiles = {};
for (const id of new Set(segs.flatMap(s => s.humans.map(h => h.character)))) {const r = resolveCharacter(id); castProfiles[id] = {version: r.version, sha256: r.sha256, profile: r.profile};}
const data = {segments: segs, castProfiles};
fs.writeFileSync(path.join(V55, 'data', 'animalshow.json'), JSON.stringify(data));
const total = segs.reduce((x, s) => x + s.frames, 0);
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler'), {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const serveUrl = await bundle({entryPoint: path.join(V55, 'render', 'index.ts'), publicDir: path.join(ROOT, 'v54', 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const comp = await selectComposition({serveUrl, id: 'ANIMALS55', inputProps: data, browserExecutable: CHROME});
if (opt('frames')) {
  const dir = path.join(V55, 'tmp', 'animals'); fs.mkdirSync(dir, {recursive: true});
  for (const f of opt('frames').split(',').map(Number)) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(dir, `f${f}.png`), inputProps: data, browserExecutable: CHROME, scale: .5});
  console.log('stills in', dir, 'segments', JSON.stringify(segs.map(s => [s.label, s.frames]))); process.exit(0);
}
const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');
const out = path.join(ROOT, 'out', `v55-animals-${stamp}`); fs.mkdirSync(out, {recursive: true});
const video = path.join(out, 'animals.mp4'), t0 = Date.now(), mon = startMonitor();
await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: video, concurrency: 2, browserExecutable: CHROME, muted: true, inputProps: data});
const perf = mon.stop(), secs = (Date.now() - t0) / 1000;
let acc = 0; const picks = segs.map(s => {const f = acc + Math.round(s.frames * .55); acc += s.frames; return f;});
spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', video, '-vf', `select='${picks.map(f => `eq(n\\,${f})`).join('+')}',scale=216:384,tile=${Math.ceil(picks.length / 2)}x2:padding=4:color=white`, '-frames:v', '1', '-fps_mode', 'vfr', path.join(out, 'animals-sheet.png')]);
fs.writeFileSync(path.join(out, 'animals-report.json'), JSON.stringify({video, frames: total, seconds: +secs.toFixed(1), fps: +(total / secs).toFixed(2), perf, artwork: 'DRAFT procedural animal artwork, pending approval', sounds: 'none in this video (silent); synthesized animal sounds listed in v55/audio/PROVENANCE.md',
  segments: segs.map(s => ({label: s.label, frames: s.frames, notes: s.notes.map(n => n.text), diagnostics: s.diag ?? []}))}, null, 1));
console.log(JSON.stringify({video, frames: total, renderSeconds: +secs.toFixed(1), perf}));
