// Big pop-up captions: 2 to 4 words at a time, timed to the voice.
export type Chunk = {text: string; start: number; end: number};
export type Caption = {text: string; size: number; scale: number; opacity: number};
type Spoken = {text: string; start: number; end: number};
const FULL = 52, WIDTH = 500, CHAR = .62, POP_FRAMES = 4, LINGER = .5;

const endsSentence = (t: string) => /[.?!]["”']?$/.test(t);
/** Replaces a misheard or misspelled word for display only; punctuation around it is kept. */
const spell = (text: string, fix: Record<string, string>) => text.replace(/[\p{L}\p{N}][\p{L}\p{N}-]*[\p{L}\p{N}]|[\p{L}\p{N}]/u, w => fix[w] ?? w);

export function captionChunks(words: Spoken[], fix: Record<string, string> = {}): Chunk[] {
  const chunks: Chunk[] = [];
  let sentence: Spoken[] = [];
  const flush = () => {
    for (let i = 0; i < sentence.length;) {
      const left = sentence.length - i, n = left > 4 ? 3 : left === 4 ? 2 : left;
      const part = sentence.slice(i, i + n); i += n;
      chunks.push({text: part.map(w => spell(w.text, fix)).join(' '), start: part[0].start, end: part[part.length - 1].end});
    }
    sentence = [];
  };
  // the voice timing splits "Araw-araw" into "Araw" and "-araw"
  const whole: Spoken[] = [];
  for (const w of words) {
    const last = whole[whole.length - 1];
    if (w.text.startsWith('-') && last) whole[whole.length - 1] = {text: last.text + w.text, start: last.start, end: w.end};
    else whole.push(w);
  }
  for (const w of whole) {sentence.push(w); if (endsSentence(w.text)) flush();}
  flush();
  return chunks;
}

/** Font size (px on a 540 wide frame) so the line fits. */
export const captionSize = (text: string) => Math.min(FULL, Math.floor(WIDTH / (CHAR * Math.max(1, text.length))));

/** Over 22 letters, break at the space that makes the two lines most even. */
function twoLines(text: string): string[] {
  const spaces = [...text.matchAll(/ /g)].map(m => m.index as number);
  if (text.length <= 22 || !spaces.length) return [text];
  const at = spaces.reduce((best, i) => Math.max(i, text.length - i - 1) < Math.max(best, text.length - best - 1) ? i : best);
  return [text.slice(0, at), text.slice(at + 1)];
}

export function captionAt(chunks: Chunk[], f: number, fps = 30): Caption | null {
  const t = (f + .5) / fps;
  let i = -1;
  while (i + 1 < chunks.length && chunks[i + 1].start <= t) i++;
  if (i < 0 || t > chunks[i].end + LINGER) return null;
  const n = Math.max(0, f - Math.round(chunks[i].start * fps)), k = Math.min(1, n / POP_FRAMES);
  const lines = twoLines(chunks[i].text);
  return {text: lines.join('\n'), size: Math.min(...lines.map(captionSize)), scale: 1.3 - .3 * k, opacity: Math.min(1, .7 + .3 * k)};
}
