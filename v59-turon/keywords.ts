// The words that carry the turon story: shown in yellow, with a small zoom and a soft hit.
import type {Word} from './timeline.ts';

const KEY = /^(turon|turr[oó]n|espanyol|ibang-iba|aling|nena|hinog|saging|saba|brown|sugar|langka|lumpia|wrapper|matamis|ipiprito|malutong|ginto|karamel|asukal|ingat|mainit|almendras|tsino|batangas|cavite|quezon|sagimis|malabon|monggo|valencia|merienda|kanto|palengke|paaralan|sino|walang|nakakaalam|wala|i-comment)$/;
export const isKey = (text: string) => KEY.test(text.toLowerCase().replace(/^[^a-z0-9ó]+|[^a-z0-9ó]+$/g, ''));

/** When to accent: the start of a key word, at least `gap` seconds after the last accent. */
export const keyTimes = (words: Word[], gap = 1.2) => words.reduce<number[]>((out, w) => {
  if (isKey(w.text) && (!out.length || w.start - out[out.length - 1] >= gap)) out.push(w.start);
  return out;
}, []);
