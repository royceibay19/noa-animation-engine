'use strict';
// Script parsing and token normalisation shared by the analyzer and the timing aligner.

const UNITS = {zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10,
  eleven:11, twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19};
const TENS = {twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90};
const SCALES = {hundred:100, thousand:1000, million:1e6, billion:1e9};

/** Lines starting with '#' are comments/labels (used to mark test scripts). */
function scriptBody(raw) {
  return raw.replace(/^﻿/, '').split(/\r?\n/).filter(l => !/^\s*#/.test(l)).join('\n').trim();
}

/** Split script into sentences, keeping original wording. */
function splitSentences(raw) {
  const body = scriptBody(raw).replace(/\s+/g, ' ').trim();
  const parts = body.match(/[^.!?…]+(?:[.!?…]+["'”’)]*|$)/g) || [];
  return parts.map(s => s.trim()).filter(Boolean).map((text, id) => ({id, text, words: text.split(/\s+/)}));
}

function baseTokens(word) {
  return word.toLowerCase()
    .replace(/[’‘`]/g, "'")
    .split(/[-—–\/]+/)
    .map(p => p.replace(/[^a-z0-9']/g, '').replace(/'/g, ''))
    .filter(Boolean);
}

/** Convert runs of number words to digit tokens so "five hundred" matches "500". */
function mergeNumbers(tokens) {
  const out = [];
  const isNum = w => w in UNITS || w in TENS || w in SCALES;
  let i = 0;
  while (i < tokens.length) {
    if (!isNum(tokens[i].t)) { out.push(tokens[i]); i++; continue; }
    let total = 0, current = 0, j = i;
    const words = [];
    while (j < tokens.length && isNum(tokens[j].t)) {
      const w = tokens[j].t;
      if (w in UNITS) current += UNITS[w];
      else if (w in TENS) current += TENS[w];
      else { current = (current || 1) * SCALES[w]; if (SCALES[w] >= 1000) { total += current; current = 0; } }
      words.push(...tokens[j].words);
      j++;
    }
    out.push({t: String(total + current), words: [...new Set(words)]});
    i = j;
  }
  return out;
}

/** Tokens for a list of words; each token remembers which word indices produced it. */
function tokenize(words) {
  const raw = [];
  words.forEach((w, wi) => baseTokens(w).forEach(t => raw.push({t, words: [wi]})));
  return mergeNumbers(raw);
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const dp = Array.from({length: b.length + 1}, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0]; dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** 0 = identical, 1 = unrelated. Fuzzy so "noaa"~"noa", "waiting"~"wading". */
function tokenDistance(a, b) {
  if (a === b) return 0;
  const d = levenshtein(a, b) / Math.max(a.length, b.length);
  return d;
}

module.exports = {scriptBody, splitSentences, tokenize, tokenDistance, baseTokens};
