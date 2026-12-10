// M5 renderer. node m5/render-m5.mjs [storyId ...] [--dry] [--stills-only] [--m4] [--identity]
// Selects a hook for each story (history-aware), writes m5/data/render.json, renders M5 (and optional M4) clips.
// History (m5/history/hooks.json) is appended ONLY after the renders succeed. Remotion is loaded READ-ONLY from
// V4's node_modules (no install, bundle cache off, default GL, concurrency 2 = measured best on this PC).
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {selectHook, historyEntry} from './rig/hook.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const V4NM = path.resolve(ROOT, '..', 'noa-engine', 'node_modules');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const HISTORY = path.join(HERE, 'history', 'hooks.json');
const args = process.argv.slice(2), flag = k => args.includes(`--${k}`);
const ids = args.filter(a => !a.startsWith('--'));

const stories = JSON.parse(fs.readFileSync(path.join(ROOT, 'm4', 'data', 'stories.json'), 'utf8')).filter(s => !ids.length || ids.includes(s.id));
const history = fs.existsSync(HISTORY) ? JSON.parse(fs.readFileSync(HISTORY, 'utf8')) : [];
const inputOf = s => ({story: s.id, sentences: s.sentences, words: s.words, names: s.names, planShots: s.planShots, clipShots: s.shots, clipFrames: s.durationInFrames, narrationEnd: s.narration.endFrame});

// ---- hook selection (each story sees the hooks chosen before it, so a batch never repeats itself)
const working = [...history], items = [], newEntries = [];
const stamp = new Date().toISOString();
for (const s of stories) {
  const hook = selectHook(inputOf(s), working);
  const entry = historyEntry(s.id, hook, inputOf(s), stamp);
  working.push(entry); newEntries.push(entry); items.push({story: s, hook});
  console.log(`\n== ${s.id}: ${hook.template} + ${hook.music} (score ${hook.score}) total ${(hook.total / 30).toFixed(2)} s`);
  console.log('   why: ' + hook.reasons.join(' | '));
  console.log('   title: ' + JSON.stringify(hook.title));
  console.log('   candidates: ' + hook.candidates.map(c => `${c.template}=${c.score}${c.rejected ? ' REJECTED' : ''}`).join(', '));
}
fs.mkdirSync(path.join(HERE, 'data'), {recursive: true});
fs.writeFileSync(path.join(HERE, 'data', 'render.json'), JSON.stringify(items));
if (flag('dry')) process.exit(0);

// ---- render
const req = createRequire(path.join(V4NM, 'noop.js'));
const {bundle} = req('@remotion/bundler');
const {selectComposition, renderMedia, renderStill} = req('@remotion/renderer');
const runDir = path.join(ROOT, 'out', `m5-${Date.now()}`);
fs.mkdirSync(runDir, {recursive: true});
const t0 = Date.now();
const serveUrl = await bundle({entryPoint: path.join(HERE, 'render', 'index.ts'), publicDir: path.join(HERE, 'public'), enableCaching: false,
  webpackOverride: c => ({...c, resolve: {...c.resolve, modules: [V4NM, 'node_modules']}})});
const report = {run: runDir, bundleSeconds: (Date.now() - t0) / 1000, results: [], identity: []};

if (flag('identity')) for (const c of ['noa', 'sam', 'mia', 'alex', 'emma', 'james']) {
  const composition = await selectComposition({serveUrl, id: `ID-${c}`, browserExecutable: CHROME});
  const png = path.join(runDir, `identity-${c}.png`);
  await renderStill({composition, serveUrl, frame: 0, output: png, browserExecutable: CHROME});
  const err = String(spawnSync('ffmpeg', ['-hide_banner', '-i', png, '-filter_complex', '[0:v]split[x][y];[x]crop=800:1200:0:0[a];[y]crop=800:1200:800:0[b];[a][b]ssim', '-f', 'null', '-'], {encoding: 'utf8'}).stderr);
  const ssim = (err.match(/All:([\d.]+)/) || [])[1]; report.identity.push({character: c, ssim}); console.log(`identity ${c}: SSIM ${ssim}`);
}

for (const {story, hook} of items) {
  const dir = path.join(runDir, story.id); fs.mkdirSync(path.join(dir, 'stills'), {recursive: true});
  const entry = {id: story.id, template: hook.template, music: hook.music, frames: hook.total};
  const comp = await selectComposition({serveUrl, id: `M5-${story.id}`, browserExecutable: CHROME});
  const trap = Array.from({length: 13}, (_, i) => i * 4);                                        // 0..48: hook + rewind + first beat
  const qa = [...trap, 60, hook.comment.from + 4, 120, 150, hook.offset + Math.round(story.durationInFrames / 2), hook.subscribe.from - 10, hook.subscribe.from + 8, hook.subscribe.press + 6, hook.total - 2];
  const s0 = Date.now();
  for (const f of [...new Set(qa)].filter(f => f < hook.total)) await renderStill({composition: comp, serveUrl, frame: f, output: path.join(dir, 'stills', `m5-f${String(f).padStart(3, '0')}.png`), browserExecutable: CHROME, scale: .5});
  if (flag('m4')) {
    const c4 = await selectComposition({serveUrl, id: `M4-${story.id}`, browserExecutable: CHROME});
    for (const sh of story.shots) await renderStill({composition: c4, serveUrl, frame: Math.round((sh.startFrame + sh.endFrame) / 2), output: path.join(dir, 'stills', `m4-${sh.id}.png`), browserExecutable: CHROME, scale: .5});
    if (!flag('stills-only')) {const out = path.join(dir, `${story.id}-m4.mp4`); await renderMedia({composition: c4, serveUrl, codec: 'h264', outputLocation: out, concurrency: 2, browserExecutable: CHROME}); entry.m4video = out;}
  }
  entry.stillSeconds = (Date.now() - s0) / 1000;
  if (!flag('stills-only')) {
    const r0 = Date.now(), out = path.join(dir, `${story.id}-m5.mp4`);
    await renderMedia({composition: comp, serveUrl, codec: 'h264', outputLocation: out, concurrency: 2, browserExecutable: CHROME});
    entry.video = out; entry.bytes = fs.statSync(out).size; entry.renderSeconds = (Date.now() - r0) / 1000;
  }
  report.results.push(entry); console.log(JSON.stringify(entry));
}
report.hooks = items.map(({story, hook}) => ({story: story.id, ...hook}));
fs.writeFileSync(path.join(runDir, 'report.json'), JSON.stringify(report, null, 2));
if (!flag('stills-only')) {
  fs.mkdirSync(path.dirname(HISTORY), {recursive: true});
  fs.writeFileSync(HISTORY, JSON.stringify([...history, ...newEntries], null, 2));
  console.log(`hook history: ${history.length} -> ${history.length + newEntries.length} entries`);
}
console.log('Run folder: ' + runDir);
