import test from 'node:test';
import assert from 'node:assert/strict';
import {TREES, trafficAt, skyAt, VEHICLE_KINDS, VEHICLE_SIZE, LAND, ROAD_Z} from '../scenery.ts';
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

test('every vehicle has someone driving, and cars and jeepneys carry passengers', () => {
  const least = {jeepney: 5, car: 3, sports: 2, motorcycle: 1, bicycle: 1};
  const all = new Map(frames.flatMap(t => trafficAt(t)).map(v => [v.id, v]));
  for (const v of all.values()) {
    assert.ok(v.riders.length >= least[v.kind], `${v.kind} has ${v.riders.length}`);
    assert.ok(['man', 'woman', 'teen'].includes(v.riders[0].who), `${v.kind} driven by ${v.riders[0].who}`);
    for (const r of v.riders) assert.ok(!['noa', 'jun', 'liza', 'bea', 'nena', 'rico'].includes(r.who), 'a story character is in traffic');
  }
});

test('vehicles on the near road are big enough to see who is inside', () => {
  assert.ok(VEHICLE_SIZE.front >= .85);
});

test('every place has a whole tree planted beside it that the wide shot can see', () => {
  for (const k of ORDER.filter(k => k !== 'street')) {
    const near = TREES.filter(t => t.z > -3.3 && Math.abs(t.x - SPOTS[k].x) < 2.2);
    assert.ok(near.some(t => {
      const wide = Array.from({length: Math.floor(TOUR_SECONDS * 30)}, (_, f) => shotAt(f / 30)).find(s => s.spot === k && s.phase === 'wide');
      const halfWidth = (wide.pos[2] - .25 - t.z) * Math.tan(19 * Math.PI / 180) * 9 / 16;
      return Math.abs(t.x - SPOTS[k].x) < halfWidth - .05;
    }), `no tree in view at ${k}`);
  }
});

test('every tree stands on the ground', () => {
  for (const t of TREES) assert.ok(t.z > LAND.back + .5 && t.z < LAND.front, `${t.kind} at z ${t.z} is off the ground`);
});

test('the wide shot looks over passing vehicles to the people behind them', () => {
  const cam = Array.from({length: 300}, (_, f) => shotAt(f / 30)).find(s => s.phase === 'wide').pos;
  const roofTop = 1.75 * VEHICLE_SIZE.front;   // the tallest vehicle, the jeepney
  const heightSeenAt = z => cam[1] - (cam[1] - roofTop) * (cam[2] - z) / (cam[2] - ROAD_Z);
  assert.ok(heightSeenAt(-2) < .7, `hides people up to ${heightSeenAt(-2).toFixed(2)} high`);
});
