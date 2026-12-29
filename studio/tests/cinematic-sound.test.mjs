// The sound of a scene file: what may be in it, moving things, and the mix itself.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadScene} from '../cinematic/load.mjs';
import {problems} from '../cinematic/format.ts';
import {catalog, mixOf, peaksOf, suggest} from '../cinematic/mix.mjs';
import {addSound, clips, fromCues, moveSound, planOf, removeSound, setSound, soundProblems, withSound} from '../cinematic/sound.ts';
import {describe} from '../cinematic/history.ts';

const {doc, words} = loadScene('sample-champorado'), flood = loadScene('v4:episode.json').doc, known = catalog();
const samples = file => {const b = fs.readFileSync(file), at = b.indexOf('data') + 8; return {rate: b.readUInt32LE(24), x: new Int16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + b.length - (b.length - at) % 4))};};
const loud = (x, from, to) => {let s = 0; const a = Math.round(from * 44100) * 2, b = Math.min(x.length, Math.round(to * 44100) * 2); for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a));};

test('a sound list is checked, with the place of the mistake', () => {
  const says = (sound, text) => assert.match(soundProblems(sound, known).join('\n'), text);
  assert.deepEqual(soundProblems({music: [{id: 'a', sound: 'rondalla_warm', from: 0, to: 50}], effects: [{id: 'b', sound: 'pot_stir', at: 3}], off: ['music'], duck: 6}, known), []);
  says({music: [{id: 'a', sound: 'nothing_like_it', from: 0, to: 50}]}, /music "a": there is no sound called/); says({music: [{id: 'a', sound: '../../secret', from: 0, to: 50}]}, /no sound called/); says({music: [{id: 'a', sound: 'constructor', from: 0, to: 50}]}, /no sound called/);
  says({music: [{id: 'a', sound: 'rondalla_warm', from: 50, to: 50}]}, /end after the start/); says({effects: [{id: 'a', sound: 'pot_stir', at: 1.5}]}, /whole frames/); says({effects: [{id: 'a', sound: 'pot_stir', at: 1, gain: 99}]}, /gain/);
  says({music: [{id: 'a', sound: 'rondalla_warm', from: 0, to: 9}], effects: [{id: 'a', sound: 'pot_stir', at: 1}]}, /same id/); says({off: ['drums']}, /off/); says({voice: 99}, /voice/); says([], /list of tracks/); says({music: [null]}, /needs an id/);
  assert.match(problems({...doc, sound: {duck: -1}}).join(), /duck/);
});
test('sounds are added, moved, changed and taken out', () => {
  let {doc: d, id} = addSound(doc, 'rondalla_warm', known, 100); assert.deepEqual(d.sound, {music: [{id, sound: 'rondalla_warm', from: 100, to: 680}]});
  assert.equal(describe(doc, d), 'add Rondalla warm'); assert.equal(describe(d, doc), 'remove Rondalla warm');
  const two = addSound(d, 'rondalla_warm', known, 0); assert.deepEqual(two.doc.sound.music.map(m => [m.id, m.from, m.to]), [['rondalla_warm', 100, 680], ['rondalla_warm-2', 0, 100]]);
  const place = addSound(doc, 'amb_barangay', known, 150).doc.sound.ambience[0]; assert.deepEqual([place.from, place.to], [150, 415]);
  assert.equal(addSound(doc, 'pot_stir', known, 679).doc.sound.effects[0].at, 679);
  assert.deepEqual([[-900, 'all', 0, 580], [9999, 'all', 665, 1245], [9999, 'from', 665, 680], [0, 'to', 100, 115], [9999, 'to', 100, 680]].map(([f, part]) => {const m = moveSound(d, id, part, f).sound.music[0]; return [m.from, m.to];}), [[0, 580], [665, 1245], [665, 680], [100, 115], [100, 680]]);
  assert.equal(setSound(d, id, {gain: -6}).sound.music[0].gain, -6); assert.deepEqual(setSound(setSound(d, id, {gain: -6, fadeIn: 0}), id, {gain: 0, fadeIn: 24}), d);
  assert.deepEqual(removeSound(d, id), doc); assert.deepEqual(withSound(doc, {voice: 0, off: [], music: [], duck: 4.5}), doc);
  assert.equal(clips(d, known)[0].to, 680); assert.deepEqual(problems(d), []);
});
test('a suggestion fits the video, and does not count as a finished one', () => {
  const usage = new URL('../audio/library/usage.json', import.meta.url), before = fs.existsSync(usage) && fs.readFileSync(usage, 'utf8');
  for (const [d, w] of [[doc, words], [flood, loadScene('v4:episode.json').words]]) {const s = suggest(d, w); assert.ok(s.music.length && s.effects.length); assert.deepEqual(problems({...d, sound: s}), []); assert.ok([...s.music, ...s.ambience].every(c => c.to <= d.durationInFrames));}
  assert.equal(fs.existsSync(usage) && fs.readFileSync(usage, 'utf8'), before);
  const gap = fromCues({music: [{asset: 'rondalla_warm', from: 0, to: 10, fadeIn: 0, fadeOut: 0, gain: 0}], ambience: [], sfx: [], silences: [{from: 4, to: 5}]}, 30, 300).music; assert.deepEqual(gap.map(m => [m.from, m.to, m.skip]), [[0, 120, undefined], [150, 300, 150]]);
});
test('without sounds the narration comes out as it was recorded, on the same sample', async () => {
  const {file, report} = await mixOf(doc), {rate, x} = samples(file); assert.equal(rate, 44100); assert.equal(x.length, 2 * Math.round(680 / 30 * 44100)); assert.equal(report.lufs, undefined);
  // its loudness over time is that of the recording
  const a = await peaksOf(file), b = (await peaksOf(new URL('../videos/champorado/voice.mp3', import.meta.url).pathname.slice(1))).slice(0, a.length), top = Math.max(...b); assert.ok(a.every((v, i) => Math.abs(v - b[i] / top * 100) < 4), 'the same shape at the same time');
});
test('the mix does what the list says, and makes the same file twice', async () => {
  const music = addSound(doc, 'rondalla_warm', known, 300).doc, alone = d => withSound(d, {...d.sound, off: ['voice']}), m = await mixOf(alone(music)), {x} = samples(m.file);
  assert.ok(loud(x, 0, 9.9) < 2 && loud(x, 12, 20) > 300, 'music starts where it is put'); assert.equal((await mixOf(alone(music))).key, m.key);
  const hit = await mixOf(alone(addSound(doc, 'pot_stir', known, 150).doc)), h = samples(hit.file).x; assert.ok(loud(h, 0, 4.99) < 2 && loud(h, 5, 5.5) > 50);
  const full = await mixOf(music); assert.ok(Math.abs(full.report.lufs + 15) < .6 && full.report.voice_over_bed_db > 6, JSON.stringify(full.report));
  const most = samples(full.file).x.reduce((a, v) => Math.max(a, Math.abs(v)), 0); assert.ok(most < 29500, `peak ${most}`);
  const quiet = await mixOf(withSound(doc, {off: ['voice', 'music']})); assert.ok(loud(samples(quiet.file).x, 0, 20) < 2);
});
test('rain and thunder of a V4 scene are in it, and stop when the rain does', async () => {
  const plan = planOf(flood), wet = plan.wet.filter(([, w]) => w); assert.ok(wet.length, 'it rains');
  const mute = await mixOf({...flood, voice: undefined}), {x} = samples(mute.file), [from] = wet[0], after = plan.wet.find(([t, w]) => t > from && !w); assert.ok(loud(x, from + .2, from + 1.5) > 30);
  if (after) assert.ok(loud(x, after[0] + 4.2, plan.seconds) < 2);
});
