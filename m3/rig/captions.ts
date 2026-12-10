// Caption grouping: readable phrases, never splitting number phrases or leaving a dangling function word.
export type Word = {text: string; start: number; end: number};
export type Group = {text: string; start: number; end: number; words: Word[]};

const NUMBER = /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|billions|millions|[\d,.]+|₱[\d,.]+)$/i;
const UNIT = /^(pesos?|percent|dollars?|times|hundred|thousand|million|billion)$/i;
// Words that must not end a caption (they bind to the next word).
const BINDING = /^(a|an|the|of|for|to|in|on|at|by|with|from|and|or|but|so|your|my|our|their|his|her|its|this|that|very|more|less|than|is|are|was|were|be|can|will|would|why|who|what|where|when|not|no|just)$/i;
const clean = (w: string) => w.replace(/[^\p{L}\p{N}₱]/gu, '');
const endsSentence = (w: string) => /[.!?…]["')\]]*$/.test(w);
const endsClause = (w: string) => /[,;:—–]$/.test(w);

export const MAX_CHARS = 30;   // two lines of the approved 72px caption style
export const MIN_SECONDS = .6;

function breakAllowed(words: Word[], i: number) {
  // Break allowed AFTER words[i]?
  const a = clean(words[i].text), b = words[i + 1] ? clean(words[i + 1].text) : '';
  if (!b) return true;
  if (BINDING.test(a)) return false;
  if (NUMBER.test(a) && (NUMBER.test(b) || UNIT.test(b))) return false;
  return true;
}

const textLen = (ws: Word[]) => ws.map(w => w.text).join(' ').length;

/** Split one clause into the fewest, most balanced parts using only allowed break points. */
function splitClause(ws: Word[]): Word[][] {
  if (textLen(ws) <= MAX_CHARS) return [ws];
  const n = ws.length;
  let best: {cuts: number[]; worst: number} | null = null;
  for (let parts = 2; parts <= 4 && !(best && best.worst <= MAX_CHARS); parts++) {
    // DP over break positions: dp[k][i] = minimal worst-part length covering words[0..i) with k parts.
    const dp = Array.from({length: parts + 1}, () => new Array(n + 1).fill(Infinity));
    const from = Array.from({length: parts + 1}, () => new Array(n + 1).fill(-1));
    dp[0][0] = 0;
    for (let k = 1; k <= parts; k++) for (let i = 1; i <= n; i++) for (let j = k - 1; j < i; j++) {
      if (dp[k - 1][j] === Infinity) continue;
      if (j > 0 && !breakAllowed(ws, j - 1)) continue;
      const seg = ws.slice(j, i), l = textLen(seg) + (seg.length === 1 ? 8 : 0); // discourage 1-word parts
      const v = Math.max(dp[k - 1][j], l);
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

export function groupCaptions(words: Word[]): Group[] {
  const ws = words.filter(w => w.text.trim() && Number.isFinite(w.start));
  // 1) clauses: sentence ends, clause punctuation (if >= 2 words) and pauses.
  const clauses: Word[][] = [];
  let cur: Word[] = [];
  ws.forEach((w, i) => {
    cur.push(w);
    const next = ws[i + 1];
    const gap = next ? next.start - w.end : 99;
    if (!next || endsSentence(w.text) || gap > .55 || (endsClause(w.text) && cur.length >= 2 && breakAllowed(ws, i))) {clauses.push(cur); cur = [];}
  });
  // 2) balanced split of long clauses at allowed breaks.
  const groups: Group[] = clauses.flatMap(splitClause).map(g => ({text: g.map(w => w.text).join(' '), start: g[0].start, end: g[g.length - 1].end, words: g}));
  // Display timing: hold until the next caption (no flicker), at least MIN_SECONDS, short tail after the last.
  return groups.map((g, i) => ({...g, end: i + 1 < groups.length ? Math.max(Math.min(groups[i + 1].start, g.end + .7), Math.min(groups[i + 1].start, g.start + MIN_SECONDS)) : g.end + .6}));
}

/** Overflow-safe: if a group still exceeds the limit (no allowed break), report it for tests. */
export const overLong = (gs: Group[]) => gs.filter(g => g.text.length > MAX_CHARS + 6);
