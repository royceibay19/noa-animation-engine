// Small captions, one to three words at a time.
import type {Word} from './timeline.ts';
export type Caption = {text: string; from: number; to: number};

const ends = (w: string) => /[.!?:,]"?,?$/.test(w);
export function captions(words: Word[]): Caption[] {
  const out: Caption[] = [];
  let part: Word[] = [];
  const close = () => {
    if (part.length) out.push({text: part.map(w => w.text).join(' '), from: part[0].start, to: part[part.length - 1].end});
    part = [];
  };
  for (const w of words) {
    if (part.length && (part.length === 3 || part.map(x => x.text).join(' ').length + 1 + w.text.length > 18)) close();
    part.push(w);
    if (ends(w.text)) close();
  }
  close();
  // stay up until the next one starts, unless there is a long pause
  return out.map((c, i) => ({...c, to: Math.min(out[i + 1]?.from ?? c.to + .6, c.to + .6)}));
}
export const captionAt = (list: Caption[], t: number) => list.find(c => t >= c.from && t < c.to)?.text ?? '';
