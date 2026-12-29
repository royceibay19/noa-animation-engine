// The format and size of the finished video.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {loadScene} from '../cinematic/load.mjs';
import {problems, RESOLUTIONS, scaleOf, shapeOf, sizeOf} from '../cinematic/format.ts';
import {applyView, VIEWS} from '../cinematic/view.ts';
import {onScreen} from '../cinematic/library.ts';
import {slide} from '../cinematic/place.ts';
import {begin, describe, record, undo} from '../cinematic/history.ts';
import {renders} from '../cinematic/renders.mjs';

const {doc} = loadScene('sample-champorado'), wide = {...doc, frame: '16:9'}, WIDE = 16 / 9;
const base = {pos: [.05, 1.644, 4.95], look: [.05, 1, .35], fov: 38};

test('both formats and every size are accepted, and come out in whole, even dots', () => {
  assert.deepEqual([sizeOf(doc), sizeOf(wide)], [[540, 960], [960, 540]]); assert.equal(shapeOf(wide), WIDE);
  for (const d of [doc, wide]) for (const resolution of RESOLUTIONS) {
    assert.deepEqual(problems({...d, resolution}), []);
    const dots = sizeOf(d).map(n => n * scaleOf(resolution));
    assert.ok(dots.every(n => Math.abs(n - Math.round(n)) < 1e-6 && Math.round(n) % 2 === 0), dots.join(' x ')); assert.equal(Math.round(Math.min(...dots)), resolution);
  }
});
test('a wide picture keeps the camera and its lens: people stay as tall, and there is more at the sides', () => {
  for (const s of doc.scenes) {const own = applyView({...base, shape: WIDE}, {...s, view: undefined}, 0, 30, 90); assert.deepEqual([own.pos, own.look, own.fov], [base.pos, base.look, base.fov]);}
  const [x, y, far] = onScreen(base, [1, .4, .2]), [a, b, c] = onScreen({...base, shape: WIDE}, [1, .4, .2]);
  assert.equal(b, y); assert.equal(c, far); assert.ok(Math.abs(a / x - (9 / 16) / WIDE) < 1e-9);
});
test('every preset shows everyone from head to foot in both formats', () => {
  for (const s of doc.scenes) for (const view of VIEWS.filter(v => v !== 'video')) for (const shape of [9 / 16, WIDE]) {
    const eye = applyView({...base, shape}, {...s, view: {view}}, 0, 30, 90);
    assert.equal(eye.shape, shape);
    for (const a of s.actors) for (const [dx, y] of [[-.3, 0], [.3, 0], [0, 1.7]]) {
      const [x, h] = onScreen(eye, [a.at[0] + dx, a.at[1] + y * (a.size ?? 1), a.at[2]]);
      assert.ok(Math.abs(x) < 1 && Math.abs(h) < 1, `${s.id} ${view} ${shape.toFixed(2)}: ${a.id} at ${x.toFixed(2)}, ${h.toFixed(2)}`);
    }
  }
});
test('dragging keeps the thing under the pointer in a wide picture too', () => {
  const eye = {...base, shape: WIDE}, at = [.2, 0, .5], [x, y] = onScreen(eye, at), [a, b] = onScreen(eye, slide(eye, at, .2, -.1));
  assert.ok(Math.abs(a - x - .2) < 1e-6 && Math.abs(b - y + .1) < 1e-6);
});
test('format and size can be undone, and say what they are', () => {
  const steps = record(begin(doc), wide, 1); assert.equal(undo(steps).now, doc);
  assert.equal(describe(doc, wide), 'change the format to 16:9'); assert.equal(describe(doc, {...doc, resolution: 720}), 'change the resolution');
});
test('no render yet: nothing to show, stop or open', () => {
  const work = renders(fs.mkdtempSync(path.join(os.tmpdir(), 'noa-renders-')));
  assert.deepEqual([work.status(), work.stop(), work.file()], [null, null, null]);
});
