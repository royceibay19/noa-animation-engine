import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const make = fileURLToPath(new URL('../make.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', make, ...args], {encoding: 'utf8', timeout: 60000});

test('an unknown video name stops and lists the ones that exist', () => {
  const r = run('nothing-here', 'voice.mp3');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /turon/);
});
test('a missing recording stops before anything is made', () => {
  const r = run('turon', 'no such file.mp3');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /no such file\.mp3/);
  assert.equal(r.stdout, '');
});
