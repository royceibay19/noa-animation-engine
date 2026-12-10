// V5.2 Tagalog timing (pure).
// 1) alignTagalog: script words <-> multilingual Whisper words (language "tl"), global alignment over normalised tokens
//    (Unicode NFC, contractions expanded, punctuation stripped, fuzzy match for spelling variants such as
//    "kaniyang/kanyang", "nang/ng"). Unmatched script words are interpolated (flagged), unscripted spoken runs reported.
// 2) sharedTiming: the storyboard is planned ONCE from the approved English script; its word anchors get times from
//    the corresponding Tagalog sentence (same sentence index, proportional position inside the sentence). Shot cuts
//    therefore follow the Tagalog narration; captions use the real Tagalog word times.
import {expandToken, wordsOf, sentencesOf} from './tl.ts';

export type WT = {start: number; end: number; interpolated?: boolean};
export type Speech = {ready?: boolean; duration: number; words: {text: string; start: number; end: number}[]; language?: string; languageProbability?: number};
export type TlTiming = {sentences: {text: string; words: string[]}[]; wordTimes: WT[][]; duration: number; alignment: {matchRate: number; matched: number; scriptWords: number; insertions: {start: number; end: number; text: string}[]; deletions: string[]}};

const VARIANTS: [RegExp, string][] = [[/^kaniya/, 'kanya'], [/^nang$/, 'ng'], [/^mga$/, 'mga'], [/^o$/, 'o'], [/^u/, 'o'], [/ij/, 'iy']];
const canon = (t: string) => {let x = t.replace(/-/g, ''); for (const [re, r] of VARIANTS) x = x.replace(re, r); return x.replace(/u/g, 'o').replace(/e/g, 'i');};   // Tagalog o/u and e/i alternate in spelling
function lev(a: string, b: string) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i, ...new Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export const similar = (a: string, b: string) => {const x = canon(a), y = canon(b); if (x === y) return 1; const L = Math.max(x.length, y.length); return L ? 1 - lev(x, y) / L : 0;};

export function alignTagalog(text: string, speech: Speech): TlTiming {
  if (!speech || !Array.isArray(speech.words) || !speech.words.length) throw new Error('Invalid Tagalog transcript (no words)');
  const sentences = sentencesOf(text).map(s => ({text: s, words: wordsOf(s)}));
  const script: {t: string; s: number; w: number}[] = [];
  sentences.forEach((s, si) => s.words.forEach((w, wi) => expandToken(w).forEach(t => script.push({t, s: si, w: wi}))));
  const spoken: {t: string; start: number; end: number}[] = [];
  for (const w of speech.words) {const ts = expandToken(w.text); ts.forEach((t, k) => {const d = (w.end - w.start) / ts.length; spoken.push({t, start: w.start + k * d, end: w.start + (k + 1) * d});});}
  // Needleman-Wunsch: match +2 (similar >= .75), mismatch -1, gap -1
  const n = script.length, m = spoken.length, S = Array.from({length: n + 1}, () => new Float64Array(m + 1)), B = Array.from({length: n + 1}, () => new Uint8Array(m + 1));
  for (let i = 1; i <= n; i++) {S[i][0] = -i; B[i][0] = 1;}
  for (let j = 1; j <= m; j++) {S[0][j] = -j; B[0][j] = 2;}
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const sim = similar(script[i - 1].t, spoken[j - 1].t), diag = S[i - 1][j - 1] + (sim >= .75 ? 2 : -1), up = S[i - 1][j] - 1, left = S[i][j - 1] - 1;
    if (diag >= up && diag >= left) {S[i][j] = diag; B[i][j] = 0;} else if (up >= left) {S[i][j] = up; B[i][j] = 1;} else {S[i][j] = left; B[i][j] = 2;}
  }
  const tok: (WT | null)[] = new Array(n).fill(null), ok: boolean[] = new Array(n).fill(false), extra: number[] = [];
  for (let i = n, j = m; i > 0 || j > 0;) {
    if (i > 0 && j > 0 && B[i][j] === 0) {const sim = similar(script[i - 1].t, spoken[j - 1].t); tok[i - 1] = {start: spoken[j - 1].start, end: spoken[j - 1].end}; ok[i - 1] = sim >= .75; i--; j--;}
    else if (i > 0 && (j === 0 || B[i][j] === 1)) i--;
    else {extra.unshift(j - 1); j--;}
  }
  // interpolate tokens without a time
  for (let k = 0; k < n; k++) if (!tok[k]) {
    let p = k - 1; while (p >= 0 && !tok[p]) p--; let q = k + 1; while (q < n && !tok[q]) q++;
    const a = p >= 0 ? tok[p]!.end : 0, b = q < n ? tok[q]!.start : speech.duration, u = (k - p) / (q - p);
    tok[k] = {start: a + (b - a) * u, end: a + (b - a) * u, interpolated: true};
  }
  const wordTimes: WT[][] = sentences.map(s => s.words.map(() => ({start: Infinity, end: 0})));
  const wordOk = sentences.map(s => s.words.map(() => false));
  script.forEach((t, k) => {const cur = wordTimes[t.s][t.w]; cur.start = Math.min(cur.start, tok[k]!.start); cur.end = Math.max(cur.end, tok[k]!.end); if (tok[k]!.interpolated) cur.interpolated = true; if (ok[k]) wordOk[t.s][t.w] = true;});
  const insertions: TlTiming['alignment']['insertions'] = [];
  let run: number[] = [];
  const flush = () => {if (run.length >= 3) insertions.push({start: spoken[run[0]].start, end: spoken[run.at(-1)!].end, text: run.map(k => spoken[k].t).join(' ')}); run = [];};
  for (const k of extra) {if (run.length && k !== run.at(-1)! + 1) flush(); run.push(k);} flush();
  const total = wordOk.flat().length, matched = wordOk.flat().filter(Boolean).length;
  return {sentences, wordTimes, duration: speech.duration,
    alignment: {matchRate: +(matched / Math.max(1, total)).toFixed(3), matched, scriptWords: total, insertions, deletions: sentences.flatMap((s, si) => s.words.filter((_, wi) => !wordOk[si][wi]))}};
}

/** Timing object in the M1 shape for the ENGLISH planning sentences, driven by the Tagalog narration. */
export function sharedTiming(enSentences: {id: string | number; words: string[]}[], tl: TlTiming, fps = 30) {
  if (enSentences.length !== tl.sentences.length) throw new Error(`sentence count differs: English ${enSentences.length}, Tagalog ${tl.sentences.length}`);
  const wordTimes = enSentences.map((s, i) => {
    const row = tl.wordTimes[i], a = row[0].start, z = row[row.length - 1].end, n = s.words.length;
    return s.words.map((_, k) => ({start: a + (z - a) * k / n, end: a + (z - a) * (k + 1) / n, mapped: true}));
  });
  const spans = enSentences.map((s, i) => ({sentence: s.id, start: i === 0 ? 0 : wordTimes[i][0].start, end: i + 1 < enSentences.length ? wordTimes[i + 1][0].start : tl.duration}));
  return {source: 'narration-tl', fps, duration: tl.duration, durationInFrames: Math.ceil(tl.duration * fps), wordTimes, sentenceSpans: spans,
    alignment: {matchRate: tl.alignment.matchRate, insertions: tl.alignment.insertions, deletions: tl.alignment.deletions, substitutions: [], mappedFrom: 'tl'}};
}
/** Caption / karaoke words (story.words shape) from the Tagalog timing. */
export const tlWords = (tl: TlTiming) => tl.sentences.flatMap((s, si) => s.words.map((w, i) => ({text: w, start: tl.wordTimes[si][i].start, end: tl.wordTimes[si][i].end, s: si, i})));
