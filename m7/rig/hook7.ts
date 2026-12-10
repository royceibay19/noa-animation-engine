// M7 adaptive hooks: 3-9 s, chosen from the narration, without delaying the narration unnecessarily.
//  - pre-roll (picture-only teaser before the voice starts) is ONE beat (0.6 s) when the opening line is itself a
//    hook (a question or a number), otherwise two beats (1.2 s, the M5/M6 length) - never longer
//  - the hook then continues OVER the narration (hook banner) until a sentence / caption-phrase end in 3-9 s
//  - history + repetition detection: M5 candidates / repetition penalties + M6 visual penalties (re-used)
//  - comment CTA near the ending, TheQuietWhy end card (same layout as M6)
// Output has the same shape as the M6 hook plan, so the M6 player / QC are re-used unchanged.
import {candidates, checkRepetition, pickMusic, signatureOf, titleOf, clean, NUMBER, FPS, BEAT, TEMPLATES} from '../../m5/rig/hook.ts';
import type {HookInput, HistoryEntry} from '../../m5/rig/hook.ts';
import {OUTRO6, COMMENT_LEAD} from '../../m6/rig/hook6.ts';
import type {HookPlan6, HookOptions} from '../../m6/rig/hook6.ts';
import {groupCaptions} from '../../m3/rig/captions.ts';

export const HOOK7_MIN = 3 * FPS, HOOK7_MAX = 9 * FPS;
const FILLER = /^(so|but|and|then|now|well)$/i;
const YES_NO = /^(would|do|does|did|is|are|was|were|can|could|should|have|has|will)$/i;

/** Pre-roll length (frames before the narration starts). */
export function preRollFor(inp: HookInput): {offset: number; teaser: number; rewind: number; why: string} {
  const first = inp.sentences[0];
  const strong = /\?\s*$/.test(first.text) || first.words.some(w => NUMBER.test(clean(w)) && !/^(one|a)$/i.test(clean(w)));
  return strong ? {offset: BEAT, teaser: BEAT - 6, rewind: 6, why: 'opening line is already a hook (question/number): 0.6 s pre-roll'}
    : {offset: 2 * BEAT, teaser: 2 * BEAT - 8, rewind: 8, why: 'opening line needs a visual teaser: 1.2 s pre-roll'};
}

/** Hook end: the end of the opening idea (sentence end) inside 3-9 s; else the caption phrase end nearest 6 s. */
export function hookEnd7(inp: HookInput, offset: number, want: number | 'auto' = 'auto'): {end: number; why: string} {
  const sentIds = [...new Set(inp.words.map(w => w.s))];
  const lastOf = (s: number) => inp.words.filter(w => w.s === s).reduce((a, b) => b.i > a.i ? b : a);
  const sentenceEnds = sentIds.map(s => offset + Math.round(lastOf(s).end * FPS) + 3);
  const phraseEnds = groupCaptions(inp.words).map(g => offset + Math.round(g.end * FPS));
  const ok = (f: number) => f >= HOOK7_MIN && f <= HOOK7_MAX;
  if (want === 'auto') {
    const s = sentenceEnds.find(ok);
    if (s) return {end: s, why: `auto: end of the opening idea (first sentence end inside 3-9 s) = ${(s / FPS).toFixed(2)} s`};
    const p = phraseEnds.filter(ok).sort((a, b) => Math.abs(a - 180) - Math.abs(b - 180))[0];
    if (p) return {end: p, why: `auto: caption phrase end nearest 6 s = ${(p / FPS).toFixed(2)} s`};
    return {end: Math.min(HOOK7_MAX, Math.max(HOOK7_MIN, sentenceEnds[0] ?? 180)), why: 'auto: no boundary inside 3-9 s; clamped'};
  }
  const target = Math.round(Math.max(3, Math.min(9, want)) * FPS);
  const near = [...sentenceEnds, ...phraseEnds].filter(ok).filter(f => Math.abs(f - target) <= 15).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return near ? {end: near, why: `requested ${want} s -> phrase end ${(near / FPS).toFixed(2)} s`} : {end: target, why: `requested ${want} s`};
}

export function selectHook7(inp: HookInput, history: HistoryEntry[], opt: HookOptions = {}): HookPlan6 & {preRollWhy: string} {
  const cands = candidates(inp);
  if (!cands.length) throw Error(`${inp.story}: no hook template fits (needs a question, number, contrast, named character or a later shot)`);
  const {music, why: musicWhy} = pickMusic(inp.planShots[0].beat.emotion, history);
  const scored = cands.map(c => {
    const r = checkRepetition(c, music, inp.story, history, inp.clipShots[0].id);
    const extra = opt.extraPenalty?.[c.template];
    if (extra) {r.penalty += extra.p; r.reasons.push(`${extra.why} (-${extra.p})`);}
    return {c, score: +(c.fit - r.penalty).toFixed(3), r};
  });
  const ok = scored.filter(s => !s.r.reject);
  if (!ok.length) throw Error(`${inp.story}: every hook candidate duplicates the hook history`);
  const best = ok.reduce((a, b) => b.score > a.score || (b.score === a.score && TEMPLATES.indexOf(b.c.template) < TEMPLATES.indexOf(a.c.template)) ? b : a);
  const c = best.c;
  const pre = preRollFor(inp);
  const {end: hookEnd, why: hookWhy} = hookEnd7(inp, pre.offset, opt.hookSeconds ?? 'auto');
  const storyEnd = pre.offset + inp.clipFrames, total = storyEnd + OUTRO6;
  // a flash-forward teaser plays half-speed: it must fit in the (possibly shorter) pre-roll
  const visual = c.visual.mode === 'flashforward' ? {...c.visual, span: Math.round(pre.teaser / 2)} : c.visual;
  // the CTA sits at the end, so its wording follows the story's LAST question (else none -> open question)
  const q = inp.sentences.filter(s => /\?\s*$/.test(s.text)).at(-1);
  const lead = q ? (q.words.map(clean).filter(Boolean).find(w => !FILLER.test(w)) ?? '') : '';
  const kind: 'yesno' | 'open' = q && YES_NO.test(lead) ? 'yesno' : 'open';
  const comment = {from: Math.max(hookEnd + 30, storyEnd - COMMENT_LEAD), to: total - 4, kind,
    line1: kind === 'yesno' ? 'YES OR NO?' : (/^why$/i.test(lead) ? 'WHY DO YOU THINK?' : 'WHAT DO YOU THINK?'), line2: kind === 'yesno' ? 'COMMENT BELOW' : 'TELL US IN THE COMMENTS'};
  const outroPlan = {from: storyEnd, to: total, logo: storyEnd + 2, word: storyEnd + 8, button: storyEnd + 16, press: storyEnd + 2 * BEAT + 4};
  const emphasis: string[] = [];
  for (const s of inp.sentences) s.words.forEach((w, i) => {const x = clean(w); if (NUMBER.test(x) || inp.names.includes(x) || s.negations.some(n => clean(n.cue).toLowerCase() === x.toLowerCase()) || (s.mustQualify && x.toLowerCase() === s.mustQualify.toLowerCase())) emphasis.push(`${s.id}:${i}`);});
  const punches: {f: number; strength: number}[] = [];
  for (const w of inp.words) {const f = pre.offset + Math.round(w.start * FPS); if (f >= hookEnd) break; if (emphasis.includes(`${w.s}:${w.i}`) && (!punches.length || f - punches[punches.length - 1].f >= 12)) punches.push({f, strength: .08});}
  const sfx = [
    {f: 0, id: 'impact', gain: .95}, {f: 2, id: visual.mode === 'flashforward' ? 'riser' : 'whoosh', gain: .55},
    {f: Math.max(3, pre.teaser - 2), id: visual.mode === 'flashforward' ? 'rewind' : 'whoosh', gain: .7}, {f: pre.offset, id: 'hit', gain: .8},
    {f: hookEnd - 4, id: 'whoosh', gain: .35}, {f: comment.from, id: 'pop', gain: .7}, {f: outroPlan.from, id: 'whoosh', gain: .5}, {f: outroPlan.logo + 4, id: 'hit', gain: .45},
    {f: outroPlan.press, id: 'click', gain: .9}, {f: outroPlan.press + 4, id: 'bell', gain: .8}, ...punches.map(p => ({f: p.f, id: 'tick', gain: .35})),
  ].filter(s => s.f >= 0 && s.f < total);
  const title = titleOf(c);
  return {template: c.template, music, score: best.score, signature: signatureOf(c.template, title, c.teaserSig, music),
    reasons: [c.fitWhy, ...best.r.reasons, musicWhy, pre.why, hookWhy], total, offset: pre.offset, teaser: pre.teaser, rewind: pre.rewind,
    hookEnd, hookSeconds: +(hookEnd / FPS).toFixed(2), hookWhy, preRollWhy: pre.why, outro: OUTRO6, visual, title: c.title, comment, outroPlan, punches, emphasis, sfx,
    candidates: scored.map(s => ({template: s.c.template, score: s.score, reasons: [s.c.fitWhy, ...s.r.reasons], ...(s.r.reject ? {rejected: true} : {})}))};
}
