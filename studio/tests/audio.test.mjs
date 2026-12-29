import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {direct, moodOf, sentences, choose} from '../audio/director.mjs';

const lib = fileURLToPath(new URL('../audio/library/', import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(lib, 'catalog.json'), 'utf8'));
const words = text => text.split(' ').map((t, i) => ({text: t, start: i, end: i + .8}));
const scenes = [{id: 'a', from: 0, to: 8, mood: 'worried'}, {id: 'b', from: 8, to: 20, mood: 'hopeful'}];
const story = words('Sarado na ang karinderya. Walang dumating kahit isa. Kinuha ko ang kutsara... at napaupo ako. Turon sa umaga, nagtulak ng kariton.');
const sheet = () => direct({words: story, scenes, seconds: 20, catalog});

test('the library covers all fourteen categories, every file present and licensed', () => {
  assert.equal(new Set(Object.values(catalog).map(a => a.category)).size, 14);
  for (const [name, a] of Object.entries(catalog)) {
    assert.ok(fs.statSync(path.join(lib, name + '.wav')).size > 1000, name);
    assert.match(a.licence, /original/);
  }
});
test('mood follows the words', () => {
  const [s] = sentences(words('Tawa sila, hindi ako makatingin.'));
  assert.equal(moodOf(s, 'warm'), 'mocked');
  assert.equal(moodOf(sentences(words('Kumusta po.'))[0], 'warm'), 'warm');
});
test('trailing words get silence, a riser and a hit; word sounds land on their words', () => {
  const c = sheet(), dots = story.find(w => w.text.endsWith('...'));
  assert.ok(c.silences.some(s => Math.abs(s.from - dots.end) < .1));
  assert.ok(c.sfx.some(x => x.asset === 'riser_short'));
  assert.ok(c.sfx.some(x => x.asset === 'shutter_down' && x.at < 1));
  assert.ok(c.sfx.some(x => x.asset === 'spoon_clink'));
});
test('music covers the whole video without gaps, assets exist, same input gives the same sheet', () => {
  const c = sheet();
  assert.equal(c.music[0].from, 0);
  assert.equal(c.music.at(-1).to, 20);
  c.music.slice(1).forEach((m, i) => assert.equal(m.from, c.music[i].to));
  for (const x of [...c.music, ...c.sfx, ...c.ambience]) assert.ok(catalog[x.asset], x.asset);
  assert.deepEqual(c, sheet());
});
test('a track already used gives way to another of the same mood', () => {
  const first = choose(catalog, 'sad', [], {});
  assert.notEqual(choose(catalog, 'sad', [first], {}), first);
  assert.notEqual(choose(catalog, 'sad', [], {[first]: 3}), first);
});
test('the mixer writes separate stems, ducks under the voice and does not clip', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-audio-'));
  const voice = path.join(dir, 'voice.wav'), cues = path.join(dir, 'cues.json');
  execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=3', '-af', "volume=enable='between(t,1,2)':volume=0", voice]);
  fs.writeFileSync(cues, JSON.stringify({seconds: 6, levels: {voice: -18, music: -28, duck: -4.5, ambience: -37, master: -15},
    music: [{asset: 'sad_piano', from: 0, to: 6, fadeIn: .2, fadeOut: .2}], ambience: [{asset: 'amb_street', from: 0, to: 6}],
    sfx: [{asset: 'tin_tap', at: 4, gain: -10}], silences: [{from: 4.6, to: 5.2}]}));
  execFileSync('python', [fileURLToPath(new URL('../audio/mix.py', import.meta.url)), cues, voice, dir], {timeout: 120000});
  for (const f of ['voice.wav', 'music.wav', 'ambience.wav', 'sfx.wav', 'mix.wav', 'mix.mp3']) assert.ok(fs.existsSync(path.join(dir, f)), f);
  const pcm = f => {const b = fs.readFileSync(path.join(dir, f)); return new Int16Array(b.buffer, b.byteOffset + 44, (b.length - 44) >> 1);};
  const level = (f, a, b) => {const x = pcm(f).subarray(a * 88200, b * 88200); return Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);};
  assert.ok(level('music.wav', 4.8, 5.1) < 5, 'silence is silent');
  assert.ok(level('sfx.wav', 0, 3) < 1, 'effects stem holds only effects');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'mix-report.json'))).clipped_samples, 0);
  fs.rmSync(dir, {recursive: true});
});
