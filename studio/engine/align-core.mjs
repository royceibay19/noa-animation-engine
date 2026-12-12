// V5.8 Phase 6 - script-to-transcript word alignment for TEST narrations (local, deterministic).
// Whisper hears the words (timings) but may spell them differently ("nagpa siya" for "nagpasya", "doctor" for "doktor"); the script
// has the right words. Characters of both are aligned with a Levenshtein DP; each script word takes the time span of the whisper
// characters it aligns to (whisper word times spread evenly over their letters). Reports the character match rate.
// usage: node align6.mjs <script.txt> <whisper.json> <out speech.json>
import fs from 'node:fs';
const letters = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export function alignScript(scriptText, whisperWords) {
  const sw = scriptText.split(/\s+/).filter(Boolean);
  const A = [], B = [];   // script chars (word index) / whisper chars (time)
  sw.forEach((w, i) => {for (const c of letters(w)) A.push({c, i});});
  for (const w of whisperWords) {const L = letters(w.text); [...L].forEach((c, k) => B.push({c, t0: w.start + (w.end - w.start) * k / L.length, t1: w.start + (w.end - w.start) * (k + 1) / L.length}));}
  const n = A.length, m = B.length, D = Array.from({length: n + 1}, () => new Int32Array(m + 1));
  for (let i = 0; i <= n; i++) D[i][0] = i; for (let j = 0; j <= m; j++) D[0][j] = j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (A[i - 1].c === B[j - 1].c ? 0 : 1));
  const map = new Array(n).fill(null); let i = n, j = m, same = 0;
  while (i > 0 && j > 0) {
    if (D[i][j] === D[i - 1][j - 1] + (A[i - 1].c === B[j - 1].c ? 0 : 1)) {map[i - 1] = j - 1; if (A[i - 1].c === B[j - 1].c) same++; i--; j--;}
    else if (D[i][j] === D[i - 1][j] + 1) i--; else j--;
  }
  const out = sw.map((text, wi) => {const js = A.map((a, k) => a.i === wi ? map[k] : null).filter(x => x !== null); return {text, js};});
  // words with no aligned character (rare) take the gap between their neighbours
  const words = out.map((w, k) => w.js.length ? {text: w.text, start: +B[Math.min(...w.js)].t0.toFixed(3), end: +B[Math.max(...w.js)].t1.toFixed(3)} : {text: w.text, start: null, end: null});
  words.forEach((w, k) => {if (w.start === null) {const p = words.slice(0, k).reverse().find(x => x.end !== null), q = words.slice(k + 1).find(x => x.start !== null); w.start = p ? p.end : 0; w.end = q ? q.start : w.start + .2; if (w.end <= w.start) w.end = +(w.start + .05).toFixed(3);}});
  for (let k = 1; k < words.length; k++) if (words[k].start < words[k - 1].end) words[k].start = words[k - 1].end;   // monotonic, no overlap
  for (const w of words) if (w.end <= w.start) w.end = +(w.start + .04).toFixed(3);
  return {words, charMatch: +(same / Math.max(1, n)).toFixed(3), scriptChars: n, whisperChars: m};
}

if (process.argv[1] && process.argv[1].endsWith('align-core.mjs')) {
  const [script, wj, out] = process.argv.slice(2), W = JSON.parse(fs.readFileSync(wj, 'utf8'));
  const r = alignScript(fs.readFileSync(script, 'utf8'), W.words);
  fs.writeFileSync(out, JSON.stringify({ready: true, duration: W.duration, words: r.words, language: W.language, model: W.model + ' + script alignment (align6)', alignment: {charMatch: r.charMatch, scriptChars: r.scriptChars, whisperChars: r.whisperChars, whisperWords: W.words.length}, languageCheck: W.languageCheck}, null, 1));
  console.log(JSON.stringify({words: r.words.length, charMatch: r.charMatch}));
}
