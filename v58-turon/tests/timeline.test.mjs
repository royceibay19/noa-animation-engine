import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const tl = buildTimeline(speech);
const scene = id => tl.scenes.find(s => s.id === id);

test('twelve scenes in order, with no gaps, as long as the recording', () => {
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'meet', 'slice', 'sugar', 'wrap', 'fry', 'name', 'lumpia', 'names', 'today', 'mystery', 'ask']);
  tl.scenes.forEach((s, i) => assert.equal(s.from, i ? tl.scenes[i - 1].to : 0));
  assert.ok(tl.scenes.every(s => s.to > s.from + 1));
  assert.equal(scene('ask').to, tl.seconds);
  assert.ok(tl.seconds > speech.duration && tl.seconds < speech.duration + 2);
});
test('every moment on screen falls inside its own scene', () => {
  for (const [id, cues] of Object.entries(tl.cues)) for (const [name, at] of Object.entries(cues))
    assert.ok(at >= scene(id).from && at <= scene(id).to, `${id}.${name} at ${at} is outside ${scene(id).from}-${scene(id).to}`);
});
test('frying goes golden before it turns to caramel', () => {
  const c = tl.cues.fry, order = ['prito', 'malutong', 'ginto', 'karamel', 'ingat'].map(k => c[k]);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
