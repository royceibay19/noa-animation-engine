import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const make = path.join(root, 'v58-phase7', 'make7.mjs');
const story = path.join(root, 'v58-phase7', 'stick', 'stories', 'debt-noa.json');
const run = (args, cwd) => spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', make, ...args], {encoding: 'utf8', env: {...process.env, NOA_CWD: cwd ?? root}, timeout: 60000});
const runs = () => fs.readdirSync(path.join(root, 'out')).filter(d => d.startsWith('stick-')).length;
function fakeVoice(dir) {
  const v = path.join(dir, 'voice'); fs.mkdirSync(v, {recursive: true});
  fs.writeFileSync(path.join(v, 'narration.wav'), 'not an approved recording');
  fs.writeFileSync(path.join(v, 'speech.json'), JSON.stringify({duration: 1, words: [{text: 'a', start: 0, end: 1}]}));
  return v;
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'noa stick '));

test('no voice: says how to get one', () => {
  const r = run(['--scenes', story]);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /--voice/);
  assert.match(r.stderr, /stick-voice/);
});

test('a recording that is not approved is refused and nothing is created', () => {
  const dir = tmp(), before = runs();
  const r = run(['--scenes', story, '--voice', fakeVoice(dir)]);
  assert.equal(r.status, 6, r.stderr);
  assert.match(r.stderr, /VOICE NOT APPROVED/);
  assert.match(r.stderr, /approve-voice/);
  assert.equal(runs(), before);
});

test('a bad scene file shows what is wrong', () => {
  const dir = tmp(), bad = path.join(dir, 'bad.json');
  fs.writeFileSync(bad, JSON.stringify({scenes: [{say: 'x', place: 'moon'}]}));
  const r = run(['--scenes', bad, '--voice', fakeVoice(dir)]);
  assert.equal(r.status, 2, r.stderr);
  assert.match(r.stderr, /place "moon"/);
});

test('relative paths work from a folder with a space', () => {
  const dir = tmp(); fakeVoice(dir); fs.copyFileSync(story, path.join(dir, 'my story.json'));
  const r = run(['--scenes', 'my story.json', '--voice', 'voice'], dir);
  assert.equal(r.status, 6, r.stderr);
  assert.match(r.stderr, /VOICE NOT APPROVED/);
});
