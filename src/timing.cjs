'use strict';
// Aligns the ORIGINAL script (meaning) to the real narration word timings (sync).
// Whisper text is never used for meaning - only for its timestamps.
const {tokenize, tokenDistance} = require('./text.cjs');

const FPS = 30;
const MATCH_MAX = 0.4;   // token distance treated as "same word" (handles NOAA/Noa, waiting/wading)

function flattenScript(sentences) {
  const out = [];
  for (const s of sentences) {
    for (const tok of tokenize(s.words)) out.push({t: tok.t, sentence: s.id, words: tok.words});
  }
  return out;
}

function flattenSpeech(words) {
  const out = [];
  words.forEach((w, wi) => {
    const toks = tokenize([w.text]);
    const span = (w.end - w.start) / Math.max(1, toks.length);
    toks.forEach((tok, k) => out.push({t: tok.t, start: w.start + k * span, end: w.start + (k + 1) * span, wi}));
  });
  return out;
}

/** Global alignment (Needleman-Wunsch). Returns pairs [scriptIdx|null, speechIdx|null, dist]. */
function align(a, b) {
  const n = a.length, m = b.length, GAP = 1;
  const cost = Array.from({length: n + 1}, () => new Float64Array(m + 1));
  const move = Array.from({length: n + 1}, () => new Uint8Array(m + 1)); // 1 diag, 2 up (del script), 3 left (ins speech)
  for (let i = 1; i <= n; i++) { cost[i][0] = i * GAP; move[i][0] = 2; }
  for (let j = 1; j <= m; j++) { cost[0][j] = j * GAP; move[0][j] = 3; }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const d = tokenDistance(a[i - 1].t, b[j - 1].t);
      const sub = cost[i - 1][j - 1] + (d <= MATCH_MAX ? d * 0.5 : 0.9);
      const del = cost[i - 1][j] + GAP, ins = cost[i][j - 1] + GAP;
      if (sub <= del && sub <= ins) { cost[i][j] = sub; move[i][j] = 1; }
      else if (del <= ins) { cost[i][j] = del; move[i][j] = 2; }
      else { cost[i][j] = ins; move[i][j] = 3; }
    }
  }
  const pairs = [];
  let i = n, j = m;
  while (i > 0 || j > 0) {
    const mv = move[i][j];
    if (mv === 1) { pairs.push([i - 1, j - 1, tokenDistance(a[i - 1].t, b[j - 1].t)]); i--; j--; }
    else if (mv === 2) { pairs.push([i - 1, null, 1]); i--; }
    else { pairs.push([null, j - 1, 1]); j--; }
  }
  return pairs.reverse();
}

function alignToNarration(sentences, speech, fps = FPS) {
  if (!speech || !speech.ready || !Array.isArray(speech.words) || !speech.words.length) throw Error('Invalid speech timing data');
  const script = flattenScript(sentences);
  const spoken = flattenSpeech(speech.words);
  const pairs = align(script, spoken);

  const tokTime = new Array(script.length).fill(null);
  let matched = 0, substituted = 0;
  const substitutions = [], deletions = [], insertions = [];
  let run = [];
  const flushRun = () => {
    if (run.length >= 3) insertions.push({start: spoken[run[0]].start, end: spoken[run[run.length - 1]].end, text: run.map(k => spoken[k].t).join(' ')});
    run = [];
  };
  for (const [si, ti, d] of pairs) {
    if (si !== null && ti !== null) {
      flushRun();
      tokTime[si] = {start: spoken[ti].start, end: spoken[ti].end};
      if (d <= MATCH_MAX) matched++;
      else { substituted++; substitutions.push(`${script[si].t} -> ${spoken[ti].t}`); }
    } else if (si !== null) { flushRun(); deletions.push(script[si].t); }
    else run.push(ti);
  }
  flushRun();

  // Interpolate unaligned tokens between known neighbours.
  for (let k = 0; k < tokTime.length; k++) {
    if (tokTime[k]) continue;
    let p = k - 1; while (p >= 0 && !tokTime[p]) p--;
    let q = k + 1; while (q < tokTime.length && !tokTime[q]) q++;
    const a = p >= 0 ? tokTime[p].end : 0;
    const b = q < tokTime.length ? tokTime[q].start : speech.duration;
    const u = (k - p) / (q - p);
    tokTime[k] = {start: a + (b - a) * u, end: a + (b - a) * u, interpolated: true};
  }

  // Word-level times per sentence.
  const wordTimes = sentences.map(s => s.words.map(() => null));
  script.forEach((tok, k) => {
    for (const w of tok.words) {
      const cur = wordTimes[tok.sentence][w];
      if (!cur || tokTime[k].start < cur.start) wordTimes[tok.sentence][w] = {...tokTime[k]};
    }
  });
  fillWordGaps(wordTimes, speech.duration);

  return finish(sentences, wordTimes, speech.duration, fps, 'narration', {
    scriptTokens: script.length, spokenTokens: spoken.length, matched, substituted,
    matchRate: +(matched / Math.max(1, script.length)).toFixed(3),
    substitutions, deletions, insertions,
  });
}

/** Used only when no narration exists yet (M1 forbids generating voice). Clearly marked "estimated". */
function estimateTiming(sentences, {wordsPerSecond = 3.1, sentencePause = 0.35, lead = 0.1} = {}, fps = FPS) {
  let t = lead;
  const wordTimes = sentences.map(s => {
    const times = s.words.map(() => { const w = {start: t, end: t + 1 / wordsPerSecond}; t = w.end; return w; });
    t += sentencePause;
    return times;
  });
  return finish(sentences, wordTimes, t + 0.4, fps, 'estimated', null);
}

function fillWordGaps(wordTimes, duration) {
  const flat = wordTimes.flat();
  for (let k = 0; k < flat.length; k++) {
    if (flat[k]) continue;
    let p = k - 1; while (p >= 0 && !flat[p]) p--;
    flat[k] = {start: p >= 0 ? flat[p].end : 0, end: p >= 0 ? flat[p].end : 0, interpolated: true};
  }
  let idx = 0;
  for (const row of wordTimes) for (let w = 0; w < row.length; w++) row[w] = flat[idx++] || {start: duration, end: duration};
}

function finish(sentences, wordTimes, duration, fps, source, alignment) {
  const spans = sentences.map((s, i) => ({
    sentence: s.id,
    start: i === 0 ? 0 : wordTimes[i][0].start,
    end: i + 1 < sentences.length ? wordTimes[i + 1][0].start : duration,
  }));
  return {source, fps, duration, durationInFrames: Math.ceil(duration * fps), wordTimes, sentenceSpans: spans, alignment};
}

/** Time (seconds) at which a shot anchor starts. */
function anchorTime(timing, anchor) {
  const row = timing.wordTimes[anchor.sentence];
  if (!row) return null;
  const w = row[anchor.word];
  if (!w) return null;
  return anchor.sentence === 0 && anchor.word === 0 ? 0 : w.start;
}

module.exports = {alignToNarration, estimateTiming, anchorTime, FPS};
