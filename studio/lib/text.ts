// Big on-screen words that stay readable: long text wraps into more lines and never shrinks below FLOOR.
// Sizes are in the drawing's own units (400 wide). As a Banner with share .8, size 44 is about 47 px
// on a 540 px wide screen, bigger than the captions (40 px).
const INK = '#241612';
export const FLOOR = 44;
const wrap = (inside: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1800" viewBox="0 0 400 600">${inside}</svg>`;
const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Every way to break the words into `n` lines; the one whose longest line is shortest. */
function split(words: string[], n: number): string[] {
  if (n === 1) return [words.join(' ')];
  let best: string[] = [];
  const longest = (rows: string[]) => Math.max(...rows.map(r => r.length));
  for (let i = 1; i <= words.length - n + 1; i++) {
    const rows = [words.slice(0, i).join(' '), ...split(words.slice(i), n - 1)];
    if (!best.length || longest(rows) < longest(best)) best = rows;
  }
  return best;
}
/** The fewest lines (1 to 3) that reach a good size. `width` is the room in units of one capital letter's height. */
function fit(text: string, width: number, most: number) {
  const words = text.trim().split(/\s+/);
  let found = {rows: [text], size: 0};
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    const rows = split(words, n), size = Math.floor(Math.min(most, width / Math.max(3, ...rows.map(r => r.length))));
    if (size > found.size) found = {rows, size};
    if (found.size >= FLOOR * 1.12) break;          // good enough: fewer lines cover less of the picture
  }
  if (found.size < FLOOR) throw Error(`"${text}" is too long to read on screen; shorten it`);
  return found;
}
const draw = (rows: string[], size: number, attrs: string) => rows.map((r, i) =>
  `<text x="200" y="${Math.round(300 + size * .36 + (i - (rows.length - 1) / 2) * size * 1.08)}" text-anchor="middle" font-family="Arial Black, Arial" font-size="${size}" ${attrs}>${safe(r)}</text>`).join('');

/** Yellow words with a thick outline. */
export function headline(words: string, fill = '#FFD93A') {
  const {rows, size} = fit(words, 500, 110);
  return wrap(draw(rows, size, `fill="${fill}" stroke="${INK}" stroke-width="20" stroke-linejoin="round" paint-order="stroke"`));
}
/** Words on a card. */
export function note(text: string, fill = '#FFF4D8', color = INK) {
  const {rows, size} = fit(text, 459, 72), high = Math.round(rows.length * size * 1.08 + 76);
  return wrap(`<rect x="12" y="${300 - high / 2}" width="376" height="${high}" rx="26" fill="${fill}" stroke="${INK}" stroke-width="14"/>` + draw(rows, size, `fill="${color}"`));
}
