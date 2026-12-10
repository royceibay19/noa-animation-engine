// M6 hook timing + branded outro (pure, story-agnostic). Re-uses M5's grounded hook candidates, repetition
// detector and music rotation (read-only) and adds:
//  - 3-6 s hooks: the attention trap = pre-roll teaser + the opening narration under a hook banner, ending on a
//    sentence (or caption-phrase) boundary inside the requested 3-6 s window ("auto" or a fixed length)
//  - the comment CTA near the ENDING (last ~2.5 s of the story, staying on the end card)
//  - a TheQuietWhy branded outro
//  - extra penalties from visual (pixel) repetition, supplied by QC
import {candidates, checkRepetition, pickMusic, signatureOf, titleOf, clean, tokens, NUMBER, FPS, BEAT, TEASER, REWIND, OFFSET, TEMPLATES} from '../../m5/rig/hook.ts';
import type {HookInput, HistoryEntry, Template} from '../../m5/rig/hook.ts';
import {groupCaptions} from '../../m3/rig/captions.ts';

export const BRAND = {name: 'TheQuietWhy', parts: ['The', 'Quiet', 'Why'], line: 'MORE STORIES LIKE THIS'} as const;
export const HOOK_MIN = 3 * FPS, HOOK_MAX = 6 * FPS;
export const OUTRO6 = 4 * BEAT;                       // 2.4 s branded end card
export const COMMENT_LEAD = 75;                       // comment CTA appears this many frames before the story ends
/** Screen zones (fraction of height). titleBig only during the pre-roll; banner only while the hook runs. */
export const ZONES6 = {titleBig: [.03, .34], banner: [.02, .16], captions: [.63, .79], comment: [.81, .95], brand: [.20, .50], subscribe: [.52, .67]} as const;
export const overlaps = (a: readonly [number, number], b: readonly [number, number]) => a[0] < b[1] && b[0] < a[1];

const FILLER = /^(so|but|and|then|now|well)$/i;
const YES_NO = /^(would|do|does|did|is|are|was|were|can|could|should|have|has|will)$/i;

export type HookPlan6 = {
  template: Template; music: string; score: number; reasons: string[]; signature: string;
  total: number; offset: number; teaser: number; rewind: number; hookEnd: number; hookSeconds: number; hookWhy: string; outro: number;
  visual: {mode: 'flashforward' | 'freeze' | 'split'; src: number; srcB?: number; span: number; shot: string};
  title: {top: string | null; bottom: string | null; left?: string; right?: string; tag?: string; note: string | null};
  comment: {from: number; to: number; line1: string; line2: string; kind: 'yesno' | 'open'};
  outroPlan: {from: number; to: number; logo: number; word: number; button: number; press: number};
  punches: {f: number; strength: number}[]; emphasis: string[];
  sfx: {f: number; id: string; gain: number}[];
  candidates: {template: Template; score: number; reasons: string[]; rejected?: boolean}[];
};
export type HookOptions = {hookSeconds?: number | 'auto'; extraPenalty?: Partial<Record<Template, {p: number; why: string}>>};

/** Where the hook may end: word-end boundaries (after the pre-roll), sentence ends preferred. */
export function hookEndFor(inp: HookInput, want: number | 'auto' = 'auto'): {end: number; why: string} {
  const lastWord = (s: number) => inp.words.filter(w => w.s === s).reduce((a, b) => b.i > a.i ? b : a);
  const sentenceEnds = [...new Set(inp.words.map(w => w.s))].map(s => OFFSET + Math.round(lastWord(s).end * FPS) + 3);
  const phraseEnds = groupCaptions(inp.words).map(g => OFFSET + Math.round(g.end * FPS));
  const inRange = (f: number) => f >= HOOK_MIN && f <= HOOK_MAX;
  if (want === 'auto') {
    const s = sentenceEnds.find(inRange);
    if (s) return {end: s, why: `auto: first sentence end inside 3-6 s (${(s / FPS).toFixed(2)} s)`};
    const p = phraseEnds.filter(inRange).sort((a, b) => Math.abs(a - 135) - Math.abs(b - 135))[0];
    if (p) return {end: p, why: `auto: caption phrase end nearest 4.5 s (${(p / FPS).toFixed(2)} s)`};
    return {end: 135, why: 'auto: no boundary inside 3-6 s, using 4.5 s'};
  }
  const target = Math.round(Math.max(3, Math.min(6, want)) * FPS);
  const near = [...sentenceEnds, ...phraseEnds].filter(inRange).filter(f => Math.abs(f - target) <= 15).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  return near ? {end: near, why: `requested ${want} s -> nearest phrase end ${(near / FPS).toFixed(2)} s`} : {end: target, why: `requested ${want} s (no phrase end within 0.5 s)`};
}

export function selectHook6(inp: HookInput, history: HistoryEntry[], opt: HookOptions = {}): HookPlan6 {
  const cands = candidates(inp);
  if (!cands.length) throw Error(`${inp.story}: no hook template fits`);
  const {music, why: musicWhy} = pickMusic(inp.planShots[0].beat.emotion, history);
  const scored = cands.map(c => {
    const r = checkRepetition(c, music, inp.story, history, inp.clipShots[0].id);
    const extra = opt.extraPenalty?.[c.template];
    if (extra) {r.penalty += extra.p; r.reasons.push(`${extra.why} (-${extra.p})`);}
    return {c, score: +(c.fit - r.penalty).toFixed(3), r};
  });
  const ok = scored.filter(s => !s.r.reject);
  if (!ok.length) throw Error(`${inp.story}: every hook candidate duplicates history`);
  const best = ok.reduce((a, b) => b.score > a.score || (b.score === a.score && TEMPLATES.indexOf(b.c.template) < TEMPLATES.indexOf(a.c.template)) ? b : a);
  const c = best.c;

  const {end: hookEnd, why: hookWhy} = hookEndFor(inp, opt.hookSeconds ?? 'auto');
  const storyEnd = OFFSET + inp.clipFrames, total = storyEnd + OUTRO6;
  // comment CTA near the ending: last ~2.5 s of the story, kept on the end card
  const q = inp.sentences.slice(0, 2).find(s => /\?\s*$/.test(s.text));
  const lead = q ? (q.words.map(clean).filter(Boolean).find(w => !FILLER.test(w)) ?? '') : '';
  const kind: 'yesno' | 'open' = q && YES_NO.test(lead) ? 'yesno' : 'open';
  const cFrom = Math.max(hookEnd + 30, storyEnd - COMMENT_LEAD);
  const comment = {from: cFrom, to: total - 4, kind, line1: kind === 'yesno' ? 'YES OR NO?' : (/^why$/i.test(lead) ? 'WHY DO YOU THINK?' : 'WHAT DO YOU THINK?'), line2: kind === 'yesno' ? 'COMMENT BELOW' : 'TELL US IN THE COMMENTS'};
  const outroPlan = {from: storyEnd, to: total, logo: storyEnd + 2, word: storyEnd + 8, button: storyEnd + 16, press: storyEnd + 2 * BEAT + 4};

  const emphasis: string[] = [];
  for (const s of inp.sentences) s.words.forEach((w, i) => {const x = clean(w); if (NUMBER.test(x) || inp.names.includes(x) || s.negations.some(n => clean(n.cue).toLowerCase() === x.toLowerCase()) || (s.mustQualify && x.toLowerCase() === s.mustQualify.toLowerCase())) emphasis.push(`${s.id}:${i}`);});
  const punches: {f: number; strength: number}[] = [];
  for (const w of inp.words) {const f = OFFSET + Math.round(w.start * FPS); if (f >= hookEnd) break; if (emphasis.includes(`${w.s}:${w.i}`) && (!punches.length || f - punches[punches.length - 1].f >= 12)) punches.push({f, strength: .08});}
  const sfx = [
    {f: 0, id: 'impact', gain: .95}, {f: 2, id: c.visual.mode === 'flashforward' ? 'riser' : 'whoosh', gain: .55},
    {f: TEASER - 2, id: c.visual.mode === 'flashforward' ? 'rewind' : 'whoosh', gain: .7}, {f: OFFSET, id: 'hit', gain: .8},
    {f: hookEnd - 4, id: 'whoosh', gain: .35},
    {f: comment.from, id: 'pop', gain: .7}, {f: outroPlan.from, id: 'whoosh', gain: .5}, {f: outroPlan.logo + 4, id: 'hit', gain: .45},
    {f: outroPlan.press, id: 'click', gain: .9}, {f: outroPlan.press + 4, id: 'bell', gain: .8},
    ...punches.map(p => ({f: p.f, id: 'tick', gain: .35})),
  ].filter(s => s.f >= 0 && s.f < total);
  const title = titleOf(c);
  return {template: c.template, music, score: best.score, signature: signatureOf(c.template, title, c.teaserSig, music),
    reasons: [c.fitWhy, ...best.r.reasons, musicWhy, hookWhy], total, offset: OFFSET, teaser: TEASER, rewind: REWIND, hookEnd, hookSeconds: +(hookEnd / FPS).toFixed(2), hookWhy, outro: OUTRO6,
    visual: c.visual, title: c.title, comment, outroPlan, punches, emphasis, sfx,
    candidates: scored.map(s => ({template: s.c.template, score: s.score, reasons: [s.c.fitWhy, ...s.r.reasons], ...(s.r.reject ? {rejected: true} : {})}))};
}

export function historyEntry6(story: string, plan: HookPlan6, inp: HookInput, at: string): HistoryEntry {
  const c = candidates(inp).find(x => x.template === plan.template)!;
  const title = titleOf(plan);
  return {story, at, template: plan.template, title, titleTokens: tokens(title), teaser: c.teaserSig, music: plan.music, signature: plan.signature};
}

/** Music level: loud in the pre-roll and on the end card, ducked under every spoken word. */
export function musicVolume6(f: number, words: {start: number; end: number}[], offset: number, total: number, outroFrom: number) {
  const base = f < offset ? .9 : f >= outroFrom ? .75 : .34;
  let duck = false;
  for (const w of words) {const a = offset + w.start * FPS - 7, z = offset + w.end * FPS + 10; if (f >= a && f <= z) {duck = true; break;}}
  return base * (duck ? .38 : 1) * Math.max(0, Math.min(1, (total - f) / 20));
}

/** Text bands visible at a VIDEO frame (for framing QC). Story frame = video frame - offset. */
export function bandsAtVideo(h: HookPlan6, words: {start: number; end: number}[], f: number): {name: string; y0: number; y1: number}[] {
  const out: {name: string; y0: number; y1: number}[] = [];
  if (f < h.teaser) out.push({name: 'hook title', y0: ZONES6.titleBig[0], y1: ZONES6.titleBig[1]});
  if (f >= h.offset && f < h.hookEnd) out.push({name: 'hook banner', y0: ZONES6.banner[0], y1: ZONES6.banner[1]});
  const t = (f - h.offset) / FPS;
  if (f >= h.offset && f < h.outroPlan.from && groupCaptions(words as never).some(g => t >= g.start && t < g.end)) out.push({name: 'captions', y0: ZONES6.captions[0], y1: ZONES6.captions[1]});
  if (f >= h.comment.from && f < h.outroPlan.from) out.push({name: 'comment CTA', y0: ZONES6.comment[0], y1: ZONES6.comment[1]});
  return out;
}
