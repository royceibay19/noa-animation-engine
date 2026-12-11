// The words that carry the story: shown in yellow, with a small zoom and a soft hit.
import type {Word} from '../v58-balut/timeline.ts';

const KEY = /^(\$?\d[\d,.]*|.*bilyo.*|.*milyo.*|piso|dolyar|pera|bangko|hacker|bangladesh|york|pilipinas|makati|printer|jupiter|barko|casino|batas|nabawi|email|(nag-)?click|holiday|weekend|sira|kape|naharang|nakalusot|marumi(ng)?|mag-isip)$/;
export const isKey = (text: string) => KEY.test(text.toLowerCase().replace(/^[^a-z0-9$]+|[^a-z0-9]+$/g, ''));

/** When to accent: the start of a key word, at least `gap` seconds after the last accent. */
export const keyTimes = (words: Word[], gap = 1.2) => words.reduce<number[]>((out, w) => {
  if (isKey(w.text) && (!out.length || w.start - out[out.length - 1] >= gap)) out.push(w.start);
  return out;
}, []);
