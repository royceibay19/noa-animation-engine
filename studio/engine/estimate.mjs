// Guessed word times from a script alone, so pictures can be checked before the recording exists.
// Never used for a finished video.
//   node --no-warnings studio\engine\estimate.mjs <script.txt> <out speech.json>
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';

export function estimate(script) {
  let t = .1;
  const words = script.split(/\s+/).filter(Boolean).map(text => {
    const start = +t.toFixed(3), end = +(t + .1 + .045 * text.replace(/[^\p{L}\p{N}]/gu, '').length).toFixed(3);
    t = end + (/[.!?]"?$/.test(text) ? .4 : /[,:…]"?$/.test(text) ? .2 : .03);
    return {text, start, end};
  });
  return {ready: true, estimated: true, duration: +t.toFixed(3), words};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [from, to] = process.argv.slice(2);
  fs.writeFileSync(to, JSON.stringify(estimate(fs.readFileSync(from, 'utf8')), null, 1));
}
