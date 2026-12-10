// V5.5: back-to-back hands-on interactions and the food bowl's appearance (added after the first story render).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../rig/performer55.ts';
import {detectAnimals} from '../animals/detect.ts';
import {applyStoryAnimals, parseAnimalArgs, splitSentences} from '../animals/story55.ts';

test('pet then feed by the same person run one after the other, and the bowl only appears when feeding starts', () => {
  const sentences = splitSentences('Lito petted a dog. Then Lito fed the dog.').map(s => ({...s, words: s.text.split(/\s+/)}));
  // both sentences close together (2.5 s apart): the pet window would still be running when feeding starts
  const wordTimes = sentences.map((s, i) => s.words.map((_, k) => ({start: i * 2.5 + .3 + k * .35, end: i * 2.5 + .6 + k * .35})));
  const story = {id: 'seq', fps: 30, durationInFrames: 420,
    shots: [0, 1].map(i => ({id: `P${i}`, startFrame: i * 75, endFrame: i ? 420 : 75, anchor: {sentence: i}, camera: {size: 'MS', subject: 'x'}, cast: [{role: 'lito'}], location: {timeOfDay: 'day', weather: 'clear'}})),
    runs: [{key: 'run0', location: 'barangay_street', from: 0, to: 420, subjects: {}, visuals: [], scene: {fps: 30, frames: 420, props: [], actors: [{id: 'lito', character: 'ben', scale: .8, height: 1, seed: 3, path: [{f: 0, x: 0, z: .2}], emotions: [], actions: [], surface: 'ground'}]}}]} as never as Parameters<typeof applyStoryAnimals>[0];
  const man = applyStoryAnimals(story, detectAnimals(sentences, ['Lito']), {wordTimes, sentences}, {...parseAnimalArgs('', '', '', ''), seed: 5, log: () => {}});
  assert.match(man.interactions.join(), /pets dog1/);
  assert.match(man.interactions.join(), /places a bowl/);
  assert.ok(!man.unsupported.some(u => /busy/.test(u)), man.unsupported.join());
  const run = story.runs[0] as never as {scene: V.Scene}, bowl = run.scene.props.find(p => p.kind === 'bowl')!, b = V.bake(run.scene);
  assert.ok(bowl.from! > 0);
  assert.ok(!V.propState(b, bowl.id, bowl.from! - 1).holder && V.propState(b, bowl.id, bowl.from!).holder);
  assert.equal(V.heldIn(b, 'lito', bowl.heldBy!.hand, bowl.from! - 1), null);
});
