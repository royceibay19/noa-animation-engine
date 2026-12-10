import test from 'node:test';
import assert from 'node:assert/strict';
import {TREES, trafficAt, skyAt, VEHICLE_KINDS} from '../scenery.ts';
import {ORDER, SPOTS, HALF, shotAt, TOUR_SECONDS} from '../barangay.ts';

const frames = Array.from({length: Math.floor(TOUR_SECONDS * 30)}, (_, f) => f / 30);

test('there are bamboo, coconut and mango trees all along the barangay', () => {
  for (const kind of ['bamboo', 'coconut', 'mango']) assert.ok(TREES.filter(t => t.kind === kind).length >= 3, kind);
  for (const k of ORDER) assert.ok(TREES.some(t => Math.abs(t.x - SPOTS[k].x) < 3), `no tree near ${k}`);
});

test('no tree stands in front of a place', () => {
  for (const t of TREES) if (t.z > -3.3) for (const k of ORDER) assert.ok(Math.abs(t.x - SPOTS[k].x) >= HALF, `${t.kind} blocks ${k}`);
});

test('jeepneys, sports cars, cars, motorcycles and bicycles all pass by', () => {
  assert.deepEqual([...VEHICLE_KINDS].sort(), ['bicycle', 'car', 'jeepney', 'motorcycle', 'sports']);
  const seen = new Set(frames.flatMap(t => trafficAt(t).map(v => v.kind)));
  assert.equal(seen.size, 5);
});

test('each vehicle drives past once and never comes back', () => {
  const gone = new Set(), looks = new Map();
  let here = new Set();
  for (const t of frames) {
    const now = new Set(trafficAt(t).map(v => v.id));
    for (const id of now) assert.ok(!gone.has(id), `${id} came back`);
    for (const id of here) if (!now.has(id)) gone.add(id);
    for (const v of trafficAt(t)) looks.set(v.id, `${v.kind} ${v.color}`);
    here = now;
  }
  assert.equal(new Set(looks.values()).size, looks.size, 'two vehicles look the same');
});

test('no vehicle is in the way during a close-up', () => {
  for (const t of frames) if (shotAt(t).phase === 'close') assert.equal(trafficAt(t).filter(v => v.front).length, 0, `at ${t.toFixed(1)}s`);
});

test('the sky has clouds, birds and airplanes that move', () => {
  const a = skyAt(3), b = skyAt(3.5);
  assert.ok(a.clouds.length >= 5);
  assert.notEqual(a.clouds[0].x, b.clouds[0].x);
  assert.ok(frames.some(t => skyAt(t).birds.length >= 3));
  assert.ok(frames.some(t => skyAt(t).planes.length >= 1));
});
