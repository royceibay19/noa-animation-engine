// V5.8 Phase 6 - prepare a story for the general pipeline in a NEW folder (the source folder is only read, never written).
//   node --no-warnings --experimental-strip-types v58-phase6/tools/prepare6.mjs --from <source out dir> [--cast <cast.json>] [--lang en|tl] [--name <short name>]
// Copies narration.wav (sha256 recorded and re-checked) + speech.json, builds story-final.json (cast, approved character profiles,
// actor body templates, narration reference), copies the narration into v58-phase6/public/narration/ for the renderer, and writes the
// semantic plan (semantic-events-6.json, contextual-events format + semantic fields). Prints the new folder.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), p6 = path.resolve(here, '..'), root = path.resolve(p6, '..');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const {readWav} = await import('./narr5.mjs');
const {planStory} = await import('./semantic6.mjs');

export async function prepare({from, cast: castFile, lang, name, outDir, id: givenId, voiceStatus}) {   // Phase 7: outDir / id / voiceStatus given by make7 (story built inside the run folder)
  const src = path.resolve(from); if (!fs.existsSync(path.join(src, 'narration.wav')) || !fs.existsSync(path.join(src, 'speech.json'))) throw Error('source needs narration.wav + speech.json: ' + src);
  const storyFile = ['story-final.json', 'story.json'].map(f => path.join(src, f)).find(f => fs.existsSync(f)), base = storyFile ? read(storyFile) : {};
  const spec = castFile ? read(castFile) : {}, L = lang ?? spec.lang ?? base.lang ?? read(path.join(src, 'speech.json')).language ?? 'en';
  const id = givenId ?? `v58-phase7-story-${name ?? path.basename(src).replace(/-\d{8}-\d{6}$/, '')}-${Date.now()}`, out = outDir ? path.resolve(outDir) : path.join(root, 'out', id);
  fs.mkdirSync(out, {recursive: !!outDir});
  const srcHash = sha(path.join(src, 'narration.wav'));
  fs.copyFileSync(path.join(src, 'narration.wav'), path.join(out, 'narration.wav')); fs.copyFileSync(path.join(src, 'speech.json'), path.join(out, 'speech.json'));
  if (sha(path.join(out, 'narration.wav')) !== srcHash) throw Error('narration copy differs from the source');
  for (const f of ['narration.txt', 'voice.json', 'whisper-tl.json']) if (fs.existsSync(path.join(src, f))) fs.copyFileSync(path.join(src, f), path.join(out, f));
  const speech = read(path.join(out, 'speech.json')), wav = readWav(path.join(out, 'narration.wav'));
  if (!speech.duration) speech.duration = wav.duration;
  // cast: explicit cast file > source story cast; profiles from the source story or the approved V5.3 library
  const cast = (spec.cast ?? base.cast ?? []).map(c => ({role: c.role, character: c.character, ...(c.aliases ? {aliases: c.aliases} : {})}));
  if (!cast.length) throw Error('no cast: give --cast <cast.json>');
  const reg = await import('../../v53/characters/registry.ts'), schema = await import('../../v53/characters/schema.ts');
  const castProfiles = {...(base.castProfiles ?? {})}, actorTemplates = {};
  for (const c of cast) if (!castProfiles[c.character]) {const r = reg.resolve(c.character); castProfiles[c.character] = {version: r.version, sha256: r.sha256, profile: r.profile};}
  for (const r of base.runs ?? []) for (const a of r.scene.actors) if (!actorTemplates[a.character]) {const {id: _i, path: _p, emotions, actions, present, words, sitting, seed, gait, ...rest} = a; actorTemplates[a.character] = rest;}
  for (const c of cast) if (!actorTemplates[c.character] && castProfiles[c.character]) {const b = schema.bodyOf(castProfiles[c.character].profile); actorTemplates[c.character] = {character: c.character, scale: b.worldScale ?? .8, height: +b.height.toFixed(4), surface: 'floor', headScale: b.headScale, torso53: b.torso};}
  const names = spec.names ?? base.names ?? [];
  const fps = 30, frames = base.durationInFrames ?? Math.ceil(wav.duration * fps), narrFile = `narration/${id}.wav`;
  fs.mkdirSync(path.join(p6, 'public', 'narration'), {recursive: true}); fs.copyFileSync(path.join(out, 'narration.wav'), path.join(p6, 'public', narrFile));
  const story = {id, fps, durationInFrames: frames, narration: {file: narrFile, source: path.relative(root, path.join(src, 'narration.wav')).replace(/\\/g, '/'), sha256: srcHash, endFrame: frames},
    words: speech.words, cast, castProfiles, names, lang: L, runs: base.runs ?? [], actorTemplates, sentences: base.sentences,
    phase6: {preparedFrom: path.relative(root, src).replace(/\\/g, '/'), testAsset: !!spec.note || /tlvoice/.test(src), note: spec.note ?? null, voice: voiceStatus ?? (fs.existsSync(path.join(src, 'voice.json')) ? read(path.join(src, 'voice.json')).status ?? 'approved narration' : 'approved narration (source story)')}};
  fs.writeFileSync(path.join(out, 'story-final.json'), JSON.stringify(story));
  const plan = planStory(speech, {lang: L, cast, names});
  fs.writeFileSync(path.join(out, 'semantic-events-6.json'), JSON.stringify(plan, null, 1));
  return {out, id, plan};
}

if (process.argv[1]?.endsWith('prepare6.mjs')) {
  const arg = k => {const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined;};
  const r = await prepare({from: arg('from'), cast: arg('cast'), lang: arg('lang'), name: arg('name')});
  console.log(JSON.stringify({out: r.out, events: r.plan.events.length, stats: r.plan.stats}));
}
