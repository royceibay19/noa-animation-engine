import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {makeVoice} from '../voice.mjs';
import {loadScenes, timeScenes} from '../scenes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stick-voice-'));
const scenesFile = path.join(tmp, 's.json');
fs.writeFileSync(scenesFile, JSON.stringify({scenes: [{say: 'Isa dalawa', place: 'home'}]}));
const tone = mp3 => execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=2', '-ar', '24000', mp3]);
// stands in for the online service only; everything after it is real
const fake = words => async (textFile, mp3, wordsOut) => {tone(mp3); fs.writeFileSync(wordsOut, JSON.stringify(words));};

test('voice folder has a 16-bit mono 44100 wav and timed words', async () => {
  const out = path.join(tmp, 'ok');
  const r = await makeVoice({scenesFile, outDir: out, synth: fake([{text: 'Isa', start: .1, end: .5}, {text: 'dalawa', start: .6, end: 1.2}])});
  const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_name,channels,sample_rate', '-of', 'csv=p=0', r.wav]).toString().trim();
  assert.equal(probe, 'pcm_s16le,44100,1');
  const speech = JSON.parse(fs.readFileSync(r.speech, 'utf8'));
  assert.equal(speech.ready, true);
  assert.equal(speech.words.length, 2);
  assert.ok(Math.abs(speech.duration - 2) < .15, String(speech.duration));
  assert.equal(fs.readFileSync(path.join(out, 'narration.txt'), 'utf8'), 'Isa dalawa');
});

test('no word timings fails and leaves no speech.json', async () => {
  const out = path.join(tmp, 'nowords');
  await assert.rejects(makeVoice({scenesFile, outDir: out, synth: fake([])}), /no word timings/);
  assert.equal(fs.existsSync(path.join(out, 'speech.json')), false);
});

test('service failure is explained', async () => {
  const out = path.join(tmp, 'offline');
  await assert.rejects(makeVoice({scenesFile, outDir: out, synth: async () => {throw Error('getaddrinfo failed');}}), /internet.*getaddrinfo failed/s);
  assert.equal(fs.existsSync(path.join(out, 'speech.json')), false);
});

test('the debt story loads with its 17 scenes', () => {
  assert.equal(loadScenes(path.join(here, '..', 'stories', 'debt-noa.json')).scenes.length, 17);
});

test('the debt story matches the approved Noa recording word for word', () => {
  const rec = path.resolve(here, '../../../out/v57-escape-debt-tl-tl-20261130-103720');
  const speech = JSON.parse(fs.readFileSync(path.join(rec, 'speech.json'), 'utf8'));
  const timed = timeScenes(loadScenes(path.join(here, '..', 'stories', 'debt-noa.json')), speech.words, speech.duration);
  assert.equal(timed.length, 17);
  assert.equal(timed.at(-1).to, Math.ceil((speech.duration + .5) * 30));
});
