// V5.3 character previews, action demo and accessory clearance check (renders with the V5.3 bundle; no voice).
//   node v53/tools/preview53.mjs sheet <id|name> [...]      front-facing preview sheet per character (+ recorded for approval)
//   node v53/tools/preview53.mjs lineup <id|name> [...]     cast line-up at true relative size (world scale x drawing height)
//   node v53/tools/preview53.mjs demo <id|name> x2..5       animated action demo in real staged scenes (MP4, silent)
//   node v53/tools/preview53.mjs clearance <id|name> [...]  raster check: hair / accessories never cover the face zone
// Writes only out/v53-characters-<time>/ (or --out=<new dir>), v53/data/preview.json and preview records in the registry.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {bake, poseAt} from '../../m4/rig/performer.ts';
import {resolve, recordPreview, listAll, CharacterError} from '../characters/registry.ts';
import {bodyOf, OUTFITS, ACCESSORIES, SKIN_TONES} from '../characters/schema.ts';
import {PRESETS} from '../characters/presets.ts';
import {stage} from '../rig/stage53.ts';
import {solveShot} from '../qc/framing53.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), V53 = path.resolve(HERE, '..'), ROOT = path.resolve(V53, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '').replace('T', '-');

// ------------------------------------------------------------------ poses from the real rig (m4 performer)
const FACES = [['NEUTRAL', 'neutral'], ['HAPPY', 'happy'], ['SAD', 'sad'], ['ANGRY', 'angry'], ['SHOCKED', 'shocked'], ['TALKING', 'neutral']];
export function posesFor(r) {
  const body = bodyOf(r.profile);
  const keys = FACES.map(([, e], i) => ({f: i * 40, e}));
  const a = {id: 'a', character: r.id, scale: .8, height: body.height, seed: 11, path: [{f: 0, x: 0, z: 0}], emotions: keys, actions: [], surface: 'floor',
    words: [{text: 'hello', start: 205 / 30, end: 215 / 30}, {text: 'there', start: 215 / 30, end: 226 / 30}]};
  const b = bake({fps: 30, frames: 260, actors: [a], props: []});
  const ref = f => poseAt(b, 'a', f, {reference: true});
  return {full: ref(25), faces: FACES.map(([label], i) => ({label, pose: ref(i === 5 ? 210 : i * 40 + 25)}))};
}
/** Head-local box -> drawing box (head scale around the neck, then drawing height around the feet). */
export function headBox(r, x0 = 62, y0 = -14, x1 = 338, y1 = 250, aspect = 390 / 270) {
  const {height: h, headScale: k} = bodyOf(r.profile);
  const map = (x, y) => [200 + ((200 + (x - 200) * k) - 200) * h, 556 + ((215 + (y - 215) * k) - 556) * h];
  const [ax, ay] = map(x0, y0), [bx, by] = map(x1, y1);
  let w = bx - ax, hh = by - ay, cx = (ax + bx) / 2, cy = (ay + by) / 2;
  if (w / hh < aspect) w = hh * aspect; else hh = w / aspect;
  return [+(cx - w / 2).toFixed(1), +(cy - hh / 2).toFixed(1), +w.toFixed(1), +hh.toFixed(1)];
}
const status = r => r.builtin ? 'APPROVED (built-in V4 design)' : r.approved ? `APPROVED by ${r.approval.by}` : 'DRAFT - not approved';
function describe(r) {
  const p = r.profile;
  if (p.kind === 'noa-original') return ["Noa - the approved hand-drawn V4 design (fixed, not editable)"];
  if (p.kind === 'v4-legacy') return [`V4 cast design: ${p.legacy.hair} hair, ${p.legacy.head} head, ${p.legacy.eyes} eyes${p.legacy.glasses ? ', glasses' : ''}`, 'built in (read-only)'];
  return [`${p.presentation} · ${p.age} · ${p.build} · ${p.stature}`, `skin ${p.skin} · ${p.head} head · ${p.eyes} eyes · ${p.hair.style} ${p.hair.style === 'bald' ? '' : p.hair.color + ' '}hair`,
    `${OUTFITS[p.outfit.style].label} (${OUTFITS[p.outfit.style].group})${p.outfit.color ? ' ' + p.outfit.color : ''}`, `accessories: ${p.accessories.map(a => ACCESSORIES[a].label).join(', ') || 'none'}`,
    `role preset: ${p.role ? PRESETS[p.role].label : 'none'}`];
}
const NOTES = ['Front view only: these are flat 2D cutouts on billboards. Turning is a horizontal squash, not a true side/back view, and there is no 3D model.',
  'Rig: the shared M3/M4 skeleton (same IK, blink, gaze, lip sync, hand sockets) for every body; build changes the drawn torso width and limb weight, not the bones.'];

function sheetFor(r, key) {
  const {full, faces} = posesFor(r);
  return {key, title: r.name, mode: 'single', notes: NOTES, chars: [{id: r.id, name: r.name, version: r.version, status: status(r), lines: describe(r), entry: {id: r.id, profile: r.profile}, full, faces, head: headBox(r), relSize: 1}]};
}
function lineupFor(rs, key) {
  return {key, title: 'Cast line-up (true relative size)', mode: 'lineup', notes: NOTES.slice(0, 1), chars: rs.map(r => {
    const b = bodyOf(r.profile), {full} = posesFor(r);
    return {id: r.id, name: r.name, version: r.version, status: status(r), lines: [r.profile.kind === 'custom' ? `${r.profile.age} · ${r.profile.build}` : 'built-in'], entry: {id: r.id, profile: r.profile}, full, faces: [], head: headBox(r), relSize: (b.worldScale ?? .8) * b.height, worldScale: b.worldScale ?? .8};
  })};
}

// ------------------------------------------------------------------ action demo: real staging + production StoryScene
export function demoStory(rs) {
  const roles = rs.map((r, i) => `actor${i + 1}`), [A, B, C = A, D = B, E = A] = roles;
  const S = (id, from, to, loc, layout, cast, props, actions, cam, emotion = 'neutral', extra = {}) => ({id, startFrame: from, endFrame: to, purpose: 'demo', beat: {emotion, intensity: .6},
    location: {id: loc, layout, timeOfDay: 'day', weather: loc === 'flooded_street' ? 'rain' : 'clear'}, cast: cast.map(([role, position]) => ({role, position})), props, actions,
    camera: {size: cam[0], angle: 'eye', move: 'static', subject: cam[1], screenPos: 'center'}, lighting: 'neutral', transitionIn: 'cut', ...extra});
  const shots = [
    S('D1', 0, 150, 'gov_office', 'office_floor', [[A, 'left']], [], [{actor: A, verb: 'walk', start: .05, end: .7}, {actor: A, verb: 'look', start: .75, end: 1}], ['WS', A], 'curious', {continuity: {timeJump: true}}),
    S('D2', 150, 330, 'barangay_street', 'doorstep', [[A, 'left'], [B, 'right']], [{id: 'envelope', holder: A}], [{actor: A, verb: 'hand-over', target: 'envelope', to: B, start: .1, end: .9}], ['MS', 'envelope'], 'hopeful'),
    S('D3', 330, 540, 'family_kitchen', 'table', [[C, 'left'], [D, 'center']], [{id: 'rice_container', holder: null}], [{actor: C, verb: 'sit', start: .02, end: .3}, {actor: D, verb: 'serve-food', target: 'rice_container', start: .2, end: .95}], ['WS', 'table'], 'happy'),
    S('D4', 540, 690, 'flooded_street', 'default', [[E, 'left']], [], [{actor: E, verb: 'run', start: .1, end: .85}], ['WS', E], 'fear'),
    S('D5', 690, 900, 'mind_space', 'default', roles.slice(0, 3).map((r, i) => [r, ['left', 'center', 'right'][i]]), [], [{actor: A, verb: 'shock', start: .05, end: .4}, {actor: roles[1], verb: 'smile', start: .3, end: .7}, ...(roles[2] ? [{actor: roles[2], verb: 'point', target: A, start: .5, end: .95}] : [])], ['MS', 'stage'], 'neutral'),
  ];
  const cast = roles.map((role, i) => ({role, character: rs[i].id}));
  const bodies = Object.fromEntries(rs.filter(r => r.profile.kind === 'custom').map(r => [r.id, bodyOf(r.profile)]));
  const staged = stage({story: 'v53-demo', cast, shots, bodies});
  for (const run of staged.runs) for (const a of run.scene.actors) {
    const r = rs[roles.indexOf(a.id)]; a.headScale = bodyOf(r.profile).headScale;
    if (run.key === `run${staged.runs.length - 1}`) a.words = [{text: 'look', start: 23.6 + roles.indexOf(a.id) * 1.6, end: 24.2 + roles.indexOf(a.id) * 1.6}, {text: 'here', start: 24.2 + roles.indexOf(a.id) * 1.6, end: 24.9 + roles.indexOf(a.id) * 1.6}];
  }
  const story = {id: 'v53-demo-' + rs.map(r => r.id).join('-').slice(0, 40), fps: 30, durationInFrames: 900, narration: {file: '', endFrame: 0, sha256: '', source: ''}, words: [], cast, shots, runs: staged.runs,
    castProfiles: Object.fromEntries(rs.map(r => [r.id, {version: r.version, sha256: r.sha256, profile: r.profile}])), camera51: Object.fromEntries(shots.map(s => [s.id, {family: 'hold', intensity: 0, dir: 1, reasons: ['demo'], source: 'auto'}]))};
  const solved = shots.map(s => solveShot(story, s.id, () => [], {}, 1, 6, story.camera51[s.id]));
  story.corrections = Object.fromEntries(solved.map(r => [r.shot, r.correction]));
  // V5.3.1: the demo reports what the framing QC could not fix (same checks as production) instead of hiding it
  const qc = solved.map(r => ({shot: r.shot, fixes: r.fixes, remaining: Object.entries(r.remaining.reduce((m, v) => ({...m, [`${v.kind}: ${v.detail.replace(/[0-9.]+%|f\d+/g, '').trim()}`]: (m[`${v.kind}: ${v.detail.replace(/[0-9.]+%|f\d+/g, '').trim()}`] ?? 0) + 1}), {})).map(([k, n]) => `${k} (${n} frames)`)}));
  const nm = i => rs[i]?.name ?? '';
  const labels = [
    {from: 0, to: 150, title: 'WALK IN', sub: `${nm(0)} walks in (gait, planted feet) and looks around`},
    {from: 150, to: 330, title: 'HAND-OVER', sub: `${nm(0)} gives the envelope to ${nm(1)} (prop moves hand socket to hand socket)`},
    {from: 330, to: 540, title: 'SIT + SERVE', sub: `${nm(rs.length > 2 ? 2 : 0)} sits · ${nm(rs.length > 3 ? 3 : 1)} scoops rice (ladle in hand)`},
    {from: 540, to: 690, title: 'RUN', sub: `${nm(rs.length > 4 ? 4 : 0)} runs through the flood`},
    {from: 690, to: 900, title: 'EXPRESSIONS', sub: 'shock · smile · point · blink, gaze and lip sync'},
  ];
  return {story, labels, report: {...staged.report, framingQC: qc}};
}

// ------------------------------------------------------------------ clearance: hair / accessories vs the face zone
const ZONE = {x0: 145, x1: 255, y0: 72, y1: 194};
function clearanceJobs(r) {
  if (r.profile.kind !== 'custom') return [];
  const p = r.profile, bare = {...p, accessories: p.accessories.filter(a => ACCESSORIES[a].slot === 'eyes'), hair: {style: 'bald', color: p.hair.color}};
  const box = headBox(r, ZONE.x0, ZONE.y0, ZONE.x1, ZONE.y1, 400 / 300);
  const jobs = [];
  for (const [label, e] of [['shocked', 4], ['talking', 5], ['neutral', 0]]) {
    const pose = posesFor(r).faces[e].pose;
    jobs.push({label, a: {key: `${r.id}-${label}-bare`, pose, entry: {id: r.id, profile: bare}, box}, b: {key: `${r.id}-${label}-full`, pose, entry: {id: r.id, profile: p}, box}});
  }
  return jobs;
}
const grayOf = file => {const q = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], {maxBuffer: 1 << 26}); return new Uint8Array(q.stdout);};

// ------------------------------------------------------------------ main
export async function run(mode, refs, {out, log = console.log} = {}) {
  if (!['sheet', 'lineup', 'demo', 'clearance'].includes(mode)) throw new CharacterError('usage: preview53.mjs sheet|lineup|demo|clearance <id|name> [...]');
  if (!refs.length) throw new CharacterError('name at least one character (make-characters-v53.cmd list)');
  const all = listAll(), rs = refs.map(x => resolve(x, undefined, all));
  if (mode === 'demo' && (rs.length < 2 || rs.length > 5)) throw new CharacterError('the action demo needs 2 to 5 characters');
  if (mode === 'demo' && rs.some(r => r.id === 'noa')) throw new CharacterError('Noa is the narrator; the action demo shows story characters');
  const dir = out ? path.resolve(out) : path.join(ROOT, 'out', `v53-characters-${stamp()}`);
  fs.mkdirSync(dir, {recursive: false});
  const data = {sheets: [], demos: [], clear: []};
  let demo;
  if (mode === 'sheet') rs.forEach((r, i) => data.sheets.push(sheetFor(r, `${r.id}-v${r.version}`)));
  if (mode === 'lineup') data.sheets.push(lineupFor(rs, 'lineup'));
  if (mode === 'demo') {demo = demoStory(rs); data.demos.push({key: 'demo', frames: 900, story: demo.story, labels: demo.labels}); fs.writeFileSync(path.join(dir, 'demo-staging.json'), JSON.stringify(demo.report, null, 1)); for (const q of demo.report.framingQC) log(`demo ${q.shot}: ${q.fixes.join('; ') || 'no framing change'}${q.remaining.length ? ' | QC remaining: ' + q.remaining.join('; ') : ' | QC clean'}`);}
  const jobs = mode === 'clearance' ? rs.flatMap(clearanceJobs) : [];
  for (const j of jobs) data.clear.push(j.a, j.b);
  fs.writeFileSync(path.join(V53, 'data', 'preview.json'), JSON.stringify(data));
  const req = createRequire(path.join(V4NM, 'noop.js'));
  const {bundle} = req('@remotion/bundler'), {selectComposition, renderStill, renderMedia} = req('@remotion/renderer');
  const t0 = Date.now();
  const serveUrl = await bundle({entryPoint: path.join(V53, 'render', 'index.ts'), publicDir: path.join(V53, 'public'), enableCaching: false, webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
  log(`bundle ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const files = [];
  for (const s of data.sheets) {
    const comp = await selectComposition({serveUrl, id: `SHEET-${s.key}`, inputProps: s, browserExecutable: CHROME});
    const file = path.join(dir, `${s.key}.png`); await renderStill({composition: comp, serveUrl, output: file, inputProps: s, browserExecutable: CHROME}); files.push(file);
    if (s.mode === 'single') {const c = s.chars[0]; if (!rs.find(r => r.id === c.id).builtin) recordPreview(c.id, c.version, file);}
    log(`sheet ${file}`);
  }
  if (demo) {
    const d = data.demos[0], comp = await selectComposition({serveUrl, id: 'DEMO-demo', inputProps: d, browserExecutable: CHROME});
    const file = path.join(dir, 'character-demo.mp4'), t = Date.now();
    await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: file, inputProps: d, concurrency: Number(process.env.NOA_CONCURRENCY ?? 2), browserExecutable: CHROME, muted: true});
    log(`demo ${file} (${((Date.now() - t) / 1000).toFixed(1)} s render)`); files.push(file);
    // contact sheet: one frame per second
    const sheet = path.join(dir, 'character-demo-contact.png');
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', 'fps=1,scale=216:384,tile=10x3', '-frames:v', '1', sheet]); files.push(sheet);
  }
  const results = [];
  for (const j of jobs) {
    const png = {};
    for (const side of ['a', 'b']) {
      const c = j[side], comp = await selectComposition({serveUrl, id: `CLEAR-${c.key}`, inputProps: c, browserExecutable: CHROME});
      png[side] = path.join(dir, `clear-${c.key}.png`); await renderStill({composition: comp, serveUrl, output: png[side], inputProps: c, browserExecutable: CHROME});
    }
    const A = grayOf(png.a), B = grayOf(png.b);
    // only the zone itself (the tile is 400x300; the box was padded to 4:3 around the zone)
    const [, , bw, bh] = j.a.box, k = Math.min(400 / bw, 300 / bh), zw = (ZONE.x1 - ZONE.x0) * bodyOf(rs.find(r => j.a.key.startsWith(r.id + '-')).profile).height * k, zh = (ZONE.y1 - ZONE.y0) * bodyOf(rs.find(r => j.a.key.startsWith(r.id + '-')).profile).height * k;
    let n = 0, diff = 0;
    for (let y = Math.round(150 - zh / 2); y < Math.round(150 + zh / 2); y++) for (let x = Math.round(200 - zw / 2); x < Math.round(200 + zw / 2); x++) {n++; if (Math.abs(A[y * 400 + x] - B[y * 400 + x]) > 24) diff++;}
    results.push({character: j.a.key.replace(/-[^-]+-bare$/, ''), face: j.label, changedPixels: diff, zonePixels: n, fraction: +(diff / n).toFixed(4), bare: png.a, full: png.b});
  }
  if (jobs.length) {fs.writeFileSync(path.join(dir, 'clearance.json'), JSON.stringify(results, null, 1)); for (const x of results) log(`clearance ${x.character} ${x.face}: ${x.changedPixels}/${x.zonePixels} face-zone pixels changed by hair/accessories (${(x.fraction * 100).toFixed(2)}%)`);}
  return {dir, files, results, demo};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, ...rest] = process.argv.slice(2), out = (rest.find(a => a.startsWith('--out=')) ?? '').slice(6);
  run(mode, rest.filter(a => !a.startsWith('--')), {out}).catch(e => {console.error(`ERROR: ${e instanceof CharacterError ? e.message : e.stack}`); process.exitCode = e instanceof CharacterError ? 2 : 1;});
}
