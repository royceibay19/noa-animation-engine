import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const tl = buildTimeline(speech);
const scene = id => tl.scenes.find(s => s.id === id);

test('eight scenes in order, with no gaps, as long as the recording', () => {
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'cook', 'sugars', 'field', 'muscovado', 'today', 'mystery', 'ask']);
  tl.scenes.forEach((s, i) => assert.equal(s.from, i ? tl.scenes[i - 1].to : 0));
  assert.equal(scene('ask').to, tl.seconds);
  assert.ok(tl.seconds > speech.duration && tl.seconds < speech.duration + 2);
});
test('every moment on screen falls inside its own scene', () => {
  for (const [id, cues] of Object.entries(tl.cues)) for (const [name, at] of Object.entries(cues))
    assert.ok(at >= scene(id).from && at <= scene(id).to, `${id}.${name} at ${at} is outside ${scene(id).from}-${scene(id).to}`);
});
test('the cooking steps happen in the order they are spoken', () => {
  const c = tl.cues.cook, order = ['saba', 'peel', 'fry', 'sugar', 'melt', 'coat', 'glossy', 'skewer', 'hot'].map(k => c[k]);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});
test('the history picture points at the second "tubo", not the one in the sugar scene', () => {
  assert.ok(tl.cues.field.tubo > scene('field').from);
});
