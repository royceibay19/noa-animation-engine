// When everything happens, taken from the word times of the recording.
import type {Speech} from '../lib/word.ts';
import type {Story, Timeline} from './types.ts';

const LEAD = .2, TAIL = 1.2;
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9ñ]+/g, '');

export function buildTimeline(story: Story, speech: Speech): Timeline {
  const said = speech.words.map(w => plain(w.text));
  const find = (phrase: string, after = 0) => {
    const want = phrase.split(' ').map(plain);
    const i = said.findIndex((_, i) => speech.words[i].start >= after && want.every((w, k) => said[i + k] === w));
    if (i < 0) throw Error(`the recording never says "${phrase}"`);
    return speech.words[i].start;
  };
  const seconds = +(speech.duration + TAIL).toFixed(3);
  const starts: number[] = [];
  story.scenes.forEach((s, i) => starts.push(i ? +(find(s.opens, starts[i - 1] + LEAD) - LEAD).toFixed(3) : 0));
  const scenes = story.scenes.map((s, i) => ({id: s.id, from: starts[i], to: starts[i + 1] ?? seconds}));
  const cues = Object.fromEntries(story.scenes.map((s, i) => [s.id, Object.fromEntries(Object.entries(s.cues).map(([name, phrase]) => [name, find(phrase, starts[i])]))]));
  return {seconds, words: speech.words, scenes, cues};
}
