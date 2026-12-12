// The words that carry a story: shown in yellow, with a small zoom and a soft hit.
import type {Word} from '../lib/word.ts';
import type {Story} from './types.ts';

const plain = (s: string) => s.toLowerCase().replace(/^[^a-z0-9ñáéíóú]+|[^a-z0-9ñáéíóú]+$/g, '');
export const isKey = (story: Story, text: string) => story.keywords.some(k => plain(k) === plain(text));

/** When to accent: the start of a key word, at least `gap` seconds after the last accent. */
export const keyTimes = (story: Story, words: Word[], gap = 1.2) => words.reduce<number[]>((out, w) => {
  if (isKey(story, w.text) && (!out.length || w.start - out[out.length - 1] >= gap)) out.push(w.start);
  return out;
}, []);
