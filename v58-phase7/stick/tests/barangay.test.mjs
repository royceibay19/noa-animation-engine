import test from 'node:test';
import assert from 'node:assert/strict';
import {SPOTS, ORDER, HALF, shotAt, TOUR_SECONDS, PEOPLE_IN} from '../barangay.ts';
import {logoFor} from '../logos.ts';
import {noaSvg, WHO} from '../noa.ts';

const CAST = ['noa', 'jun', 'liza', 'bea', 'nena', 'rico'];
const dist = c => Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]);

test('one long street with the five story places and six more, not overlapping', () => {
  assert.deepEqual(ORDER, ['work', 'house', 'street', 'store', 'booth', 'karinderya', 'palengke', 'sanglaan', 'shed', 'court', 'hall']);
  for (let i = 1; i < ORDER.length; i++) assert.ok(SPOTS[ORDER[i]].x - SPOTS[ORDER[i - 1]].x >= 2 * HALF, `${ORDER[i]} overlaps`);
});

test('every place with a sign has its own logo', () => {
  const signs = ORDER.map(k => SPOTS[k].sign).filter(Boolean);
  assert.equal(signs.length, 10);
  const logos = signs.map(logoFor);
  assert.ok(logos.every(Boolean), String(logos));
  assert.equal(new Set(logos).size, signs.length);
});

test('the cast are six different stick figures and each is in one place only', () => {
  for (const who of CAST) assert.ok(WHO.includes(who), who);
  const drawings = CAST.map(who => noaSvg({design: 'b', view: 'front', face: 'neutral', who}));
  assert.equal(new Set(drawings).size, CAST.length);
  const placed = Object.values(PEOPLE_IN).flat();
  for (const who of CAST) assert.equal(placed.filter(p => p.who === who).length, 1, who);
  assert.equal(new Set(placed.map(p => `${p.who} ${p.shirt}`)).size, placed.length, 'no look-alikes');
});

test('at each place the camera starts close on its subject, then pulls back to show the place', () => {
  const seen = {};
  for (let f = 0; f <= TOUR_SECONDS * 30; f++) {
    const c = shotAt(f / 30);
    (seen[c.spot] ??= []).push(c);
  }
  assert.deepEqual(Object.keys(seen), ORDER);
  for (const k of ORDER) {
    const close = seen[k].find(c => c.phase === 'close'), wide = seen[k].find(c => c.phase === 'wide');
    assert.ok(dist(close) < 3, `${k} close-up is ${dist(close).toFixed(1)} m away`);
    assert.ok(dist(wide) > 6, `${k} wide shot is ${dist(wide).toFixed(1)} m away`);
    assert.ok(Math.abs(close.look[0] - (SPOTS[k].x + SPOTS[k].subject[0])) < .01, `${k} not looking at its subject`);
    assert.ok(seen[k].indexOf(close) < seen[k].indexOf(wide), `${k} wide before close`);
  }
});

test('the close-up on a person is aimed at that person', () => {
  for (const k of ['work', 'house', 'store', 'booth']) {
    const [x, , z] = SPOTS[k].subject, p = PEOPLE_IN[k][0];
    assert.ok(Math.abs(p.x - x) < .05 && Math.abs(p.z - z) < .05, k);
  }
});

test('the camera is fast and punchy but never jumps', () => {
  assert.ok(TOUR_SECONDS < 30, `tour takes ${TOUR_SECONDS.toFixed(1)}s`);
  let pull = 0;
  for (let f = 0; f <= 600; f++) if (shotAt(f / 100).phase === 'pull') pull++;
  assert.ok(pull / 100 < 1.2, 'zoom-outs are slow');
  let last = shotAt(0);
  for (let f = 1; f <= TOUR_SECONDS * 600; f++) {   // looked at very finely: a real jump stays big, a fast move does not
    const c = shotAt(f / 600);
    for (const i of [0, 1, 2]) assert.ok(Math.abs(c.pos[i] - last.pos[i]) < .2 && Math.abs(c.look[i] - last.look[i]) < .2, `jumps at ${(f / 600).toFixed(2)}s`);
    last = c;
  }
});

test('the picture blurs only while whipping to the next place', () => {
  let most = 0;
  for (let f = 0; f <= TOUR_SECONDS * 30; f++) {
    const c = shotAt(f / 30);
    if (c.phase !== 'travel') assert.equal(c.blur, 0);
    most = Math.max(most, c.blur);
  }
  assert.ok(most > .6, String(most));
});
