import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildTimeline} from '../timeline.ts';

const speech = JSON.parse(fs.readFileSync(new URL('../speech.json', import.meta.url), 'utf8'));
const tl = buildTimeline(speech);
const scene = id => tl.scenes.find(s => s.id === id);

test('ten scenes cover the whole recording with no gaps', () => {
  assert.deepEqual(tl.scenes.map(s => s.id), ['hook', 'pateros', 'pick', 'basket', 'watch', 'problem', 'how', 'dark', 'reveal', 'ending']);
  assert.equal(tl.scenes[0].from, 0);
  tl.scenes.slice(1).forEach((s, i) => assert.equal(s.from, tl.scenes[i].to));
  assert.ok(tl.seconds > speech.duration && scene('ending').to === tl.seconds);
});
test('every cue falls inside its own scene', () => {
  for (const s of tl.scenes) for (const [name, at] of Object.entries(tl.cues[s.id]))
    assert.ok(at >= s.from && at < s.to, `${s.id}.${name} at ${at} is outside ${s.from}-${s.to}`);
});
test('the egg lights up when the voice says it did', () => {
  assert.ok(Math.abs(tl.cues.dark.lumitaw - 58.7) < .3);
  assert.ok(Math.abs(tl.cues.reveal.penoy - 68.0) < .3);
});
