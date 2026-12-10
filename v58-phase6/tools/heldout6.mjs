// V5.8 Phase 6 - held-out evaluation of the semantic planner (rules frozen BEFORE these scripts were inspected).
// Compares the Phase 2 debt-only planner with semantic6 on every timed script that was NOT used to write the rules.
// usage: node --no-warnings v58-phase6/tools/heldout6.mjs [out.json]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), require = createRequire(import.meta.url);
const {plan: plan2} = require(path.join(root, 'v58-phase2/context.cjs'));
const {planStory} = await import('./semantic6.mjs');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

/** held-out set: [name, lang, speech.json, story json with cast (or null)] - none of these was used to write the rules (dev set =
 *  the approved debt story, unfinished-bridge EN, the Phase 6 Tagalog test story) */
export const HELDOUT = [
  ['lost-puppy', 'en', 'out/v56-lost-puppy-en-20261130-080608'], ['short-cup', 'en', 'out/v56-short-cup-en-20261130-081719'],
  ['flood-barrier', 'en', 'out/v56-flood-barrier-en-20261130-081107'], ['unpaid-fee', 'en', 'out/v51-unpaid-fee-20261127-034509'],
  ['flood-story', 'en', 'out/v51-flood-story-20261127-034938'],
  ['vote-selling', 'en', 'timing/vote-selling.speech.json'], ['good-people-corrupt', 'en', 'timing/good-people-corrupt.speech.json'],
  ['lonely', 'en', 'timing/lonely.speech.json'], ['zero-corruption', 'en', 'timing/zero-corruption.speech.json'],
  ...['01-hook-question', '02-lonely', '03-taglish', '04-peso-contraction'].map(id => [`tl-${id}`, 'tl', `out/v52-tl-zonos3-auditions-20261127-143553/${id}-noref.speech.json`]),
];
export function loadHeldout([name, lang, p]) {
  const abs = path.join(root, p), isDir = fs.existsSync(abs) && fs.statSync(abs).isDirectory(), sp = read(isDir ? path.join(abs, 'speech.json') : abs);
  if (!sp.duration) sp.duration = sp.words.at(-1).end;
  let cast = [{role: 'lead', character: 'lead'}], names = [];
  const sj = isDir ? ['story-final.json', 'story.json'].map(f => path.join(abs, f)).find(f => fs.existsSync(f)) : null;
  if (sj) {const st = read(sj); cast = st.cast; names = st.names ?? [];}
  else {const cap = [...new Set(sp.words.map(w => w.text.replace(/[^\p{L}'-]/gu, '')).filter((t, i, a) => /^\p{Lu}\p{Ll}+$/u.test(t) && !/^(Why|What|When|Would|Have|How|If|The|A|An|And|But|So|In|On|It|He|She|They|We|You|I|Imagine|Nobody|For|Bakit|Ito|Noong|Nagbayad|Kapag|Sa|Ang|Pero|At|Every|This|That|One|Some|Most|Many|Then|Last|Our|Their|His|Her|Your|My|There|Not|No)$/.test(t)))];
    names = cap.slice(0, 1); cast = [{role: (names[0] ?? 'lead').toLowerCase(), character: 'lead'}];}
  return {name, lang, speech: sp, meta: {lang, cast, names}};
}
export function evaluate() {
  const rules = crypto.createHash('sha256').update(fs.readFileSync(path.join(here, 'semantic6.mjs'))).digest('hex').slice(0, 16), rows = [];
  for (const h of HELDOUT) {
    const {name, lang, speech, meta} = loadHeldout(h), old = plan2(speech), neu = planStory(speech, meta), W = speech.words.length;
    const oldCont = old.events.filter(e => e.kind === 'continuation'), oldWords = oldCont.reduce((n, e) => n + e.wordEnd - e.wordStart + 1, 0);
    const cover = new Array(W).fill(0); for (const e of neu.events) for (let w = e.wordStart; w <= e.wordEnd; w++) cover[w]++;
    rows.push({name, lang, words: W, phase2: {events: old.events.length, continuationRate: +(oldCont.length / old.events.length).toFixed(3), continuationWordShare: +(oldWords / W).toFixed(3)},
      phase6: {...neu.stats, everyWordOnce: cover.every(c => c === 1)}, beats: neu.events.map(e => ({id: e.id, kind: e.kind + (e.sub ? ':' + e.sub : ''), conf: e.confidence, word: e.triggerWord, env: e.slots.env, agent: e.slots.agent, target: e.slots.target, prop: e.slots.prop?.visual ?? null, phrase: e.phrase, uncertain: e.uncertain, unsupported: e.unsupported}))});
  }
  const mean = k => +(rows.reduce((s, r) => s + k(r), 0) / rows.length).toFixed(3);
  return {rulesSha256: rules, frozen: 'rules frozen before any held-out script was inspected; dev set = approved debt story (tl), unfinished-bridge (en), Phase 6 Tagalog test story', stories: rows.length,
    summary: {phase2ContinuationRate: mean(r => r.phase2.continuationRate), phase6ContinuationRate: mean(r => r.phase6.continuationRate), phase2ContinuationWordShare: mean(r => r.phase2.continuationWordShare),
      phase6MeaningfulWordCoverage: mean(r => r.phase6.meaningfulWordCoverage), phase6RuleBackedWordCoverage: mean(r => r.phase6.ruleBackedWordCoverage), fallbackBeats: rows.reduce((s, r) => s + r.phase6.fallbackBeats, 0), everyWordOnce: rows.every(r => r.phase6.everyWordOnce), uncertainBeats: rows.reduce((s, r) => s + r.phase6.uncertain, 0), beats: rows.reduce((s, r) => s + r.phase6.events, 0)}, rows};
}
if (process.argv[1]?.endsWith('heldout6.mjs')) {
  const r = evaluate(); if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(r, null, 1));
  console.log('rules', r.rulesSha256, JSON.stringify(r.summary));
  for (const x of r.rows) console.log(x.name.padEnd(22), x.lang, 'P2 cont', String(x.phase2.continuationRate).padEnd(5), '-> P6 cont', String(x.phase6.continuationRate).padEnd(6), 'coverage', x.phase6.meaningfulWordCoverage, 'rule-backed', x.phase6.ruleBackedWordCoverage, 'fallback', x.phase6.fallbackBeats, 'uncertain', x.phase6.uncertain + '/' + x.phase6.events, JSON.stringify(x.phase6.categories));
}
