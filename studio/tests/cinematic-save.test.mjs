import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {loadScene, nameFor, saveScene} from '../cinematic/load.mjs';
import {startServer} from '../cinematic/serve.mjs';

const folder = () => fs.mkdtempSync(path.join(os.tmpdir(), 'noa-save-'));
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));

test('a title becomes a safe file name', () => {
  assert.equal(nameFor('  Ang Tindahan ni Aling Nena! '), 'ang-tindahan-ni-aling-nena');
  assert.equal(nameFor('Piñata 2'), 'pinata-2');
  assert.equal(nameFor('../../secret'), 'secret');
  for (const bad of ['', '...', 'con', 'NUL', undefined]) assert.throws(() => nameFor(bad), /name/);
});
test('saving makes a new file, and saving again keeps the version before', () => {
  const dir = folder(), {doc} = loadScene('sample-champorado');
  const first = saveScene({id: 'sample-champorado', title: 'My test', doc}, dir);
  assert.equal(first, 'my-test');
  assert.deepEqual(read(path.join(dir, 'my-test.json')), {...doc, title: 'My test'});
  const changed = structuredClone(doc); changed.scenes[0].view = {view: 'wide'};
  assert.equal(saveScene({id: first, title: 'My test', doc: changed}, dir), 'my-test');
  assert.deepEqual(read(path.join(dir, 'my-test.json')).scenes[0].view, {view: 'wide'});
  const old = fs.readdirSync(path.join(dir, 'history'));
  assert.equal(old.length, 1); assert.equal(read(path.join(dir, 'history', old[0])).scenes[0].view, undefined);
  fs.rmSync(dir, {recursive: true});
});
test('saving never replaces a different scene file, and never writes a broken one', () => {
  const dir = folder(), {doc} = loadScene('sample-champorado');
  saveScene({id: 'x', title: 'One', doc}, dir);
  assert.throws(() => saveScene({id: 'two', title: 'One', doc}, dir), /already a scene file called/);
  assert.throws(() => saveScene({id: 'one', title: 'One', doc: {...doc, fps: 24}}, dir), /fps must be 30/);
  assert.throws(() => saveScene({id: 'one', title: 'One', doc: {...doc, voice: '../../../secret.mp3'}}, dir), /outside/);
  assert.deepEqual(fs.readdirSync(dir), ['one.json']);
  fs.rmSync(dir, {recursive: true});
});
test('a V4 episode is saved as a scene file of its own', () => {
  const dir = folder(), {doc} = loadScene('v4:episode.json');
  assert.equal(saveScene({id: 'v4:episode.json', title: 'V4 episode', doc}, dir), 'v4-episode');
  fs.rmSync(dir, {recursive: true});
});
test('only the studio page itself can save', async () => {
  const {url, close} = await startServer(0), {doc} = loadScene('sample-champorado'), {port, host} = new URL(url);
  const post = (headers, body = JSON.stringify({id: 'x', title: '...', doc})) => new Promise(ok => {
    const r = http.request({host: '127.0.0.1', port, path: '/api/save', method: 'POST', headers: {Host: host, ...headers}}, a => {let t = ''; a.on('data', d => {t += d;}); a.on('end', () => ok([a.statusCode, t]));});
    r.end(body);
  });
  const json = {'Content-Type': 'application/json'};
  try {
    assert.equal((await post(json))[0], 403);
    assert.equal((await post({...json, Origin: 'https://evil.example'}))[0], 403);
    assert.equal((await post({'Content-Type': 'text/plain', Origin: url}))[0], 403);
    // from the page it is accepted, and here refused only because of the name
    assert.match((await post({...json, Origin: url})).join(), /400.*name/);
    assert.match((await post({...json, Origin: url}, 'not json')).join(), /400/);
    assert.match((await post({...json, Origin: url}, 'x'.repeat(6e6))).join(), /413/);
  } finally {await close();}
});
