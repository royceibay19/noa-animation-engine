// V5.2 caption grouping per language. English: exactly M3's groupCaptions (unchanged behaviour). Tagalog: the same
// algorithm (fork of m3/rig/captions.ts) with Tagalog + English binding words (Taglish), Tagalog number words and
// "piso" as a unit, and Unicode-safe word cleaning (ñ, apostrophes in 'di / ko'y).
import {groupCaptions as groupEn} from '../../m3/rig/captions.ts';
import type {Word, Group} from '../../m3/rig/captions.ts';
import {TL_BINDING, isLinker} from './tl.ts';
import type {Lang} from './strings.ts';
export type {Word, Group};

const NUMBER_TL = /^(isa|isang|dalawa|dalawang|tatlo|tatlong|apat|lima|limang|anim|pito|pitong|walo|walong|siyam|sampu|sampung|daan|raan|libo|milyon|bilyon|[\d,.]+|₱[\d,.]+)$/i;
const UNIT_TL = /^(piso|pesos?|porsiyento|porsyento|beses|daan|raan|libo|milyon|bilyon)$/i;
const BINDING_EN = /^(a|an|the|of|for|to|in|on|at|by|with|from|and|or|but|so|your|my|our|their|his|her|its|this|that|very|more|less|than|is|are|was|were|be|can|will|would|why|who|what|where|when|not|no|just)$/i;
const clean = (w: string) => w.normalize('NFC').replace(/[^\p{L}\p{N}₱'-]/gu, '').replace(/^'+|'+$/g, '');
const endsSentence = (w: string) => /[.!?…]["')\]]*$/.test(w);
const endsClause = (w: string) => /[,;:—–]$/.test(w);
export const MAX_CHARS = 30, MIN_SECONDS = .6;

function breakAllowedTl(ws: Word[], i: number) {
  const a = clean(ws[i].text), b = ws[i + 1] ? clean(ws[i + 1].text) : '';
  if (!b) return true;
  if (TL_BINDING.test(a) || BINDING_EN.test(a) || (isLinker(a) && !/[,.;:!?…]["')\]]*$/.test(ws[i].text))) return false;   // a linker before punctuation is just a word ending in -ng
  if (NUMBER_TL.test(a) && (NUMBER_TL.test(b) || UNIT_TL.test(b))) return false;
  return true;
}
const textLen = (ws: Word[]) => ws.map(w => w.text).join(' ').length;
function splitClause(ws: Word[]): Word[][] {
  if (textLen(ws) <= MAX_CHARS) return [ws];
  const n = ws.length;
  let best: {cuts: number[]; worst: number} | null = null;
  for (let parts = 2; parts <= 4 && !(best && best.worst <= MAX_CHARS); parts++) {
    const dp = Array.from({length: parts + 1}, () => new Array(n + 1).fill(Infinity));
    const from = Array.from({length: parts + 1}, () => new Array(n + 1).fill(-1));
    dp[0][0] = 0;
    for (let k = 1; k <= parts; k++) for (let i = 1; i <= n; i++) for (let j = k - 1; j < i; j++) {
      if (dp[k - 1][j] === Infinity || (j > 0 && !breakAllowedTl(ws, j - 1))) continue;
      const seg = ws.slice(j, i), l = textLen(seg) + (seg.length === 1 ? 8 : 0), v = Math.max(dp[k - 1][j], l);
      if (v < dp[k][i]) {dp[k][i] = v; from[k][i] = j;}
    }
    if (dp[parts][n] === Infinity) continue;
    const cuts: number[] = []; let i = n;
    for (let k = parts; k > 0; k--) {const j = from[k][i]; if (j > 0) cuts.unshift(j); i = j;}
    if (!best || dp[parts][n] < best.worst) best = {cuts, worst: dp[parts][n]};
  }
  if (!best) return [ws];
  const out: Word[][] = []; let s = 0;
  for (const c of [...best.cuts, n]) {out.push(ws.slice(s, c)); s = c;}
  return out;
}
function groupTl(words: Word[]): Group[] {
  const ws = words.filter(w => w.text.trim() && Number.isFinite(w.start));
  const clauses: Word[][] = []; let cur: Word[] = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const next = ws[i + 1], gap = next ? next.start - w.end : 99;   // same clause / pause rules as M3
    if (!next || endsSentence(w.text) || gap > .55 || (endsClause(w.text) && cur.length >= 2 && breakAllowedTl(ws, i))) {clauses.push(cur); cur = [];}
  });
  const groups: Group[] = clauses.flatMap(splitClause).map(g => ({text: g.map(w => w.text).join(' '), start: g[0].start, end: g[g.length - 1].end, words: g}));
  // same display timing as M3: hold until the next caption, at least MIN_SECONDS, short tail after the last
  return groups.map((g, i) => ({...g, end: i + 1 < groups.length ? Math.max(Math.min(groups[i + 1].start, g.end + .7), Math.min(groups[i + 1].start, g.start + MIN_SECONDS)) : g.end + .6}));
}
/** Caption groups for a language. English is M3's function, untouched. */
export const groupCaptions52 = (words: Word[], lang: Lang = 'en'): Group[] => lang === 'tl' ? groupTl(words) : groupEn(words);
