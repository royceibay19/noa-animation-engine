import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync, execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openVideo} from '../engine/videos.mjs';
import {revise, compare, copiedShare} from '../reference/blueprint.mjs';
import {isApprovalPhrase} from '../reference/gate.mjs';

const tool = fileURLToPath(new URL('../reference.mjs', import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'noa-ref-'));
process.env.NOA_REFERENCES = path.join(tmp, 'references');
const run = (...args) => spawnSync(process.execPath, ['--no-warnings', '--experimental-strip-types', tool, ...args], {encoding: 'utf8', timeout: 300000, env: process.env});
const ok = (...args) => {const r = run(...args); assert.equal(r.status, 0, r.stderr); return r.stdout;};
const write = (name, data) => {const f = path.join(tmp, name); fs.writeFileSync(f, JSON.stringify(data)); return f;};
const project = f => path.join(process.env.NOA_REFERENCES, 'clip', f);
const read = f => JSON.parse(fs.readFileSync(project(f), 'utf8'));

const BP = {mode: 'original-adaptation', title: 'T', characters: [{id: 'v', name: 'Ana', cast: 'tala'}],
  scenes: [{id: 'a', time: '0-2', action: 'x', dialogue: 'one', camera: 'still'}, {id: 'b', time: '2-4', action: 'y', dialogue: 'two', camera: 'push'}]};

test('a revision changes only what was asked and leaves the input alone', () => {
  const {blueprint, diff} = revise(BP, [{path: 'scenes[b].dialogue', value: 'bago'}, {path: 'characters[v].name', value: 'Bea'}]);
  assert.equal(blueprint.scenes[1].dialogue, 'bago');
  assert.equal(blueprint.characters[0].name, 'Bea');
  assert.deepEqual(blueprint.scenes[0], BP.scenes[0]);
  assert.equal(blueprint.scenes[1].camera, 'push');
  assert.equal(BP.scenes[1].dialogue, 'two');
  assert.equal(diff.length, 2);
  assert.equal(revise(BP, [{op: 'remove', path: 'scenes[a]'}]).blueprint.scenes.length, 1);
  assert.equal(revise(BP, [{op: 'add', path: 'scenes', value: {id: 'c'}}]).blueprint.scenes.length, 3);
});
test('bad changes are refused', () => {
  assert.throws(() => revise(BP, [{path: 'scenes[zz].dialogue', value: 1}]), /zz/);
  assert.throws(() => revise(BP, [{path: '__proto__.x', value: 1}]), /bad path/);
  assert.throws(() => revise(BP, [{op: 'remove', path: 'characters[v]'}]), /non-empty/);
});
test('copied lines and kept names are reported', () => {
  const line = 'ang una nilang tinanong ay kung nasaan ang titulo';
  const bp = {...BP, scenes: [{id: 'a', time: '0-2', dialogue: line}]};
  assert.equal(copiedShare(bp, line), 1);
  const r = compare(bp, {scenes: [{id: 'a', time: '0-2'}], characters: [{name: 'ana'}]}, line);
  assert.equal(r.warnings.length, 2);
});
test('only the exact approval phrase counts', () => {
  assert.ok(isApprovalPhrase('APPROVED — PROCEED TO PRODUCTION'));
  assert.ok(isApprovalPhrase('APPROVED - PROCEED TO PRODUCTION'));
  for (const no of ['approved', 'ok proceed', 'APPROVED', 'approved — proceed to production', 'NOT APPROVED — PROCEED TO PRODUCTION']) assert.ok(!isApprovalPhrase(no), no);
});

test('whole flow on a made-up video: analyze, report, revise, approve, produce, reset', async () => {
  const video = path.join(tmp, 'clip.mp4');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=360x640:d=2:r=24', '-f', 'lavfi', '-i', 'testsrc=s=360x640:d=2:r=24',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-filter_complex', '[0][1]concat=n=2:v=1[v]', '-map', '[v]', '-map', '2:a', '-pix_fmt', 'yuv420p', '-shortest', video]);
  ok('analyze', 'clip', '--video', video, '--no-speech');
  const m = read('analysis/measured.json');
  assert.equal(m.shots.length, 2);
  assert.ok(Math.abs(m.shots[1].from - 2) < 0.2);
  assert.ok(m.sound.present && m.sheets.length);
  assert.ok(fs.existsSync(project('analysis/spectrum.png')));
  assert.match(run('analyze', 'clip', '--video', video).stderr, /already exists/);
  assert.match(run('analyze', 'two', '--url', 'https://example.com/v').stderr, /Ask the user/);

  const unfilled = run('report', 'clip');
  assert.equal(unfilled.status, 1);
  assert.match(unfilled.stderr, /not filled in/);
  const obs = read('observations.json');
  Object.assign(obs, {summary: 's', storyline: 's', camera: 'c', effects: 'e', characters: [{id: 'v', name: 'Zed'}], improvements: ['i'], unverified: ['u'],
    capabilities: [{need: 'n', noa: 'can', note: ''}]});
  fs.writeFileSync(project('observations.json'), JSON.stringify(obs));
  ok('blueprint', 'clip', write('bp.json', BP));
  ok('report', 'clip');
  const report = fs.readFileSync(project('REPORT.md'), 'utf8');
  for (let n = 1; n <= 14; n++) assert.match(report, new RegExp(`## ${n}\\. `), `section ${n}`);

  const name = `zz-test-${process.pid}`, made = fileURLToPath(new URL(`../videos/${name}`, import.meta.url));
  assert.match(run('produce', 'clip', name).stderr, /not approved/);
  assert.equal(run('approve', 'clip', 'yes go').status, 1);
  ok('approve', 'clip', 'APPROVED — PROCEED TO PRODUCTION');
  try {
    ok('produce', 'clip', name);
    ok('revise', 'clip', write('c.json', [{path: 'title', value: 'New'}]), '--said', 'palitan ang title');
    assert.equal(read('state.json').version, 2);
    assert.equal(read('blueprint.v1.json').title, 'T');
    assert.equal(read('blueprint.v2.json').title, 'New');
    // a change after approval closes the gate, both for produce and for any renderer
    await assert.rejects(openVideo(name), /not approved/);
    ok('approve', 'clip', 'APPROVED - PROCEED TO PRODUCTION');
    fs.appendFileSync(project('blueprint.v2.json'), ' ');
    await assert.rejects(openVideo(name), /edited after approval/);
    ok('restore', 'clip', '1');
    assert.equal(read('blueprint.v3.json').title, 'T');
    assert.match(ok('history', 'clip'), /palitan ang title/);
    ok('compare', 'clip');
    ok('limits', 'clip');
    ok('reset', 'clip');
    assert.ok(!fs.existsSync(project('state.json')));
    assert.equal(fs.readdirSync(path.join(process.env.NOA_REFERENCES, '_reset')).length, 1);
    await assert.rejects(openVideo(name), /missing/);
  } finally {
    fs.rmSync(made, {recursive: true, force: true}); // only the folder this test made
  }
});
