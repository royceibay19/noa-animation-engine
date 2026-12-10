// M5 attention-trap engine (pure, story-agnostic). Every on-screen word comes from the script, the M1 plan
// (overlays, prop state text) or a fixed CTA phrase - never invented claims. Templates are chosen automatically
// from story features, minus repetition penalties computed against the hook history.

// ------------------------------------------------------------------ shared timing (100 BPM: 1 beat = 18 frames)
export const FPS = 30, BPM = 100, BEAT = Math.round(60 / BPM * FPS);
export const TEASER = 2 * BEAT - 8, REWIND = 8, OFFSET = TEASER + REWIND; // narration starts on a downbeat
export const OUTRO = 3 * BEAT;                                             // subscribe end card
export const TEMPLATES = ['flashforward', 'contrast_split', 'number_slam', 'character_intro', 'question_card'] as const;
export type Template = typeof TEMPLATES[number];
export const MUSIC = ['music_tense', 'music_pulse', 'music_suspense'] as const;

// ------------------------------------------------------------------ inputs
export type Sentence = {id: number; text: string; words: string[]; claimHint: string; negations: {cue: string}[]; mustQualify: string | null};
export type Word = {text: string; start: number; end: number; s: number; i: number};
export type PlanShot = {id: string; beat: {emotion: string; intensity: number}; meaning: {sourceNeeded?: boolean}; overlay?: {text: string}; location: {id: string}; actions: {actor: string; verb: string}[]; camera: {size: string}};
export type ClipShot = {id: string; startFrame: number; endFrame: number; props: {id: string; state?: string}[]};
export type HookInput = {story: string; sentences: Sentence[]; words: Word[]; names: string[]; planShots: PlanShot[]; clipShots: ClipShot[]; clipFrames: number; narrationEnd: number};
export type HistoryEntry = {story: string; at: string; template: Template; title: string; titleTokens: string[]; teaser: {location: string; verb: string; size: string}; music: string; signature: string};

// ------------------------------------------------------------------ text helpers (own words only)
const FILLER = /^(so|but|and|then|now|well)$/i;
const BINDING = /^(a|an|the|of|for|to|in|on|at|by|with|from|and|or|but|so|your|my|our|their|his|her|its|this|that|is|are|was|were|be|can|will|would|why|who|what|not|no|just|still|says)$/i;
export const NUMBER = /^(zero|one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|million|billion|billions|millions|[\d,.]+)$/i;
const YES_NO = /^(would|do|does|did|is|are|was|were|can|could|should|have|has|will)$/i;
export const clean = (w: string) => w.replace(/[^\p{L}\p{N}₱]/gu, '');
export const tokens = (s: string) => s.toLowerCase().split(/\s+/).map(clean).filter(Boolean);

/** Shorten words to <= max chars ending at a natural break (never after a function word or inside a number). */
export function condense(words: string[], max = 26): string {
  const ws = words.map(clean).filter(Boolean);
  while (ws.length && FILLER.test(ws[0])) ws.shift();
  let best = ws.length;
  if (ws.join(' ').length > max) {
    best = 1;
    for (let k = 1; k <= ws.length; k++) {
      if (ws.slice(0, k).join(' ').length > max) break;
      // never end on a function word, nor on a number that belongs to the next word ("one morning", "five hundred")
      if (!BINDING.test(ws[k - 1]) && !(NUMBER.test(ws[k - 1]) && ws[k])) best = k;
    }
  }
  return ws.slice(0, best).join(' ').toUpperCase() + (best < ws.length ? '…' : '');
}
const hash = (s: string) => {let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36);};

// ------------------------------------------------------------------ plan
export type HookPlan = {
  template: Template; music: string; score: number; reasons: string[]; signature: string;
  total: number; offset: number; teaser: number; rewind: number; outro: number;
  visual: {mode: 'flashforward' | 'freeze' | 'split'; src: number; srcB?: number; span: number; shot: string};
  title: {top: string | null; bottom: string | null; left?: string; right?: string; tag?: string; note: string | null};
  comment: {from: number; to: number; line1: string; line2: string; kind: 'yesno' | 'open'};
  subscribe: {from: number; to: number; press: number};
  punches: {f: number; strength: number}[];
  emphasis: string[];
  sfx: {f: number; id: string; gain: number}[];
  candidates: {template: Template; score: number; reasons: string[]; rejected?: boolean}[];
};

type Candidate = Omit<HookPlan, 'music' | 'score' | 'reasons' | 'signature' | 'candidates' | 'total' | 'offset' | 'teaser' | 'rewind' | 'outro' | 'comment' | 'subscribe' | 'punches' | 'emphasis' | 'sfx'> & {fit: number; fitWhy: string; teaserSig: {location: string; verb: string; size: string}};

/** Build every template that this story can support (requirements met), with its grounded text. */
export function candidates(inp: HookInput): Candidate[] {
  const out: Candidate[] = [];
  const shotOf = (id: string) => inp.planShots.find(p => p.id === id)!;
  const clip = inp.clipShots;
  const firstQ = inp.sentences.slice(0, 2).find(s => /\?\s*$/.test(s.text));
  const opening = clip[0], openPlan = shotOf(opening.id);
  const overlayTop = openPlan.overlay?.text ? openPlan.overlay.text.replace(/\s*\(.*\)\s*$/, '').toUpperCase() : null;
  const note = openPlan.meaning.sourceNeeded ? 'source: to be added before publishing' : null;
  const sig = (id: string) => {const p = shotOf(id); return {location: p.location.id, verb: p.actions[0]?.verb ?? 'none', size: p.camera.size};};
  const mid = (c: ClipShot) => Math.round((c.startFrame + c.endFrame) / 2);

  // flash-forward: the most intense LATER shot, replayed slowed, then rewound
  const later = clip.slice(1).map(c => ({c, p: shotOf(c.id)})).filter(x => x.p);
  if (later.length) {
    const pick = later.reduce((a, b) => b.p.beat.intensity > a.p.beat.intensity || (b.p.beat.intensity === a.p.beat.intensity && b.c.startFrame > a.c.startFrame) ? b : a);
    const span = Math.round(TEASER / 2);
    out.push({template: 'flashforward', fit: .5 + pick.p.beat.intensity * .5, fitWhy: `strongest later shot ${pick.c.id} (intensity ${pick.p.beat.intensity})`,
      visual: {mode: 'flashforward', src: Math.max(pick.c.startFrame, mid(pick.c) - span), span, shot: pick.c.id},
      title: {top: overlayTop, bottom: firstQ ? condense(firstQ.words) + '?' : condense(inp.sentences[0].words), note}, teaserSig: sig(pick.c.id)});
  }
  // contrast split: a sentence "X ..., but <negated/qualified> ..." whose shots show a prop with claim text
  for (const s of inp.sentences) {
    const lower = s.text.toLowerCase();
    if (!/\bbut\b/.test(lower) || !s.negations.length) continue;
    const shotsOfS = clip.filter(c => inp.words.some(w => w.s === s.id && Math.round(w.start * FPS) >= c.startFrame && Math.round(w.start * FPS) < c.endFrame));
    const claimProp = shotsOfS.flatMap(c => c.props).find(p => p.state && /[a-z]/i.test(p.state) && lower.includes(tokens(p.state).find(t => t.length > 4) ?? '§'));
    if (!claimProp || shotsOfS.length < 1) continue;
    const butAt = s.words.findIndex(w => /^but$/i.test(clean(w)));
    let after = s.words.slice(butAt + 1).map(clean);
    // keep the reality clause from the qualifier/negation onward ("allegedly never built")
    const q = after.findIndex(w => (s.mustQualify && w.toLowerCase() === s.mustQualify.toLowerCase()) || s.negations.some(n => clean(n.cue).toLowerCase() === w.toLowerCase()));
    if (q > 0) after = after.slice(q);
    const right = condense(after, 24);
    const left = claimProp.state!.toUpperCase().replace(/\s*-\s*/g, ' ').slice(0, 24) + (/complete/i.test(claimProp.state!) ? ' ✔' : '');
    const a = shotsOfS[0], b = shotsOfS[shotsOfS.length - 1];
    out.push({template: 'contrast_split', fit: 1.15, fitWhy: `claim vs reality in sentence ${s.id} ("${left}" vs "${right}")`,
      visual: {mode: 'split', src: mid(a), srcB: mid(b), span: 0, shot: b.id}, title: {top: null, bottom: null, left, right, note}, teaserSig: sig(b.id)});
    break;
  }
  // number slam: a number phrase in the opening sentences
  // A real QUANTITY only: a scale word, a multi-digit number, or a number with a money/percent unit ("one morning" is not).
  const SCALE = /^(hundred|thousand|million|millions|billion|billions|\d{2,}[\d,.]*|₱[\d,.]+)$/i, UNIT = /^(pesos?|percent|dollars?)$/i;
  for (const s of inp.sentences.slice(0, 2)) {
    const ws = s.words.map(clean);
    let i = -1, j = -1;
    for (let k = 0; k < ws.length && i < 0; k++) {
      if (!NUMBER.test(ws[k])) continue;
      let e = k; while (e + 1 < ws.length && (NUMBER.test(ws[e + 1]) || UNIT.test(ws[e + 1]))) e++;
      if (ws.slice(k, e + 1).some(w => SCALE.test(w) || UNIT.test(w))) {i = k; j = e;}
    }
    if (i < 0) continue;
    const phrase = ws.slice(i, j + 1).join(' ').toUpperCase();
    out.push({template: 'number_slam', fit: .95, fitWhy: `number phrase "${phrase}"`, visual: {mode: 'freeze', src: Math.min(opening.endFrame - 1, opening.startFrame + 18), span: 0, shot: opening.id},
      title: {top: phrase, bottom: firstQ ? condense(firstQ.words) + '?' : condense(s.words), note}, teaserSig: sig(opening.id)});
    break;
  }
  // character intro: a named character introduced in the clip (always labelled fictional)
  const nameSentence = inp.sentences.find(s => inp.words.some(w => w.s === s.id) && inp.names.some(n => s.words.map(clean).includes(n)));
  if (nameSentence) {
    const name = inp.names.find(n => nameSentence.words.map(clean).includes(n))!;
    const w = inp.words.find(x => x.s === nameSentence.id)!;
    const shot = clip.find(c => Math.round(w.start * FPS) >= c.startFrame && Math.round(w.start * FPS) < c.endFrame) ?? opening;
    out.push({template: 'character_intro', fit: .9, fitWhy: `named character "${name}"`, visual: {mode: 'freeze', src: Math.min(shot.endFrame - 1, shot.startFrame + 14), span: 0, shot: shot.id},
      title: {top: null, bottom: condense(inp.sentences[0].words), tag: name.toUpperCase(), note: 'fictional character'}, teaserSig: sig(shot.id)});
  }
  // question card: any opening question
  if (firstQ) out.push({template: 'question_card', fit: .6, fitWhy: 'opening question', visual: {mode: 'freeze', src: opening.startFrame + 6, span: 0, shot: opening.id},
    title: {top: null, bottom: condense(firstQ.words, 30) + '?', note}, teaserSig: sig(opening.id)});
  return out;
}

// ------------------------------------------------------------------ repetition detection
export type RepetitionCheck = {penalty: number; reject: boolean; reasons: string[]};
const jaccard = (a: string[], b: string[]) => {const A = new Set(a), B = new Set(b); let i = 0; for (const x of A) if (B.has(x)) i++; return A.size + B.size - i ? i / (A.size + B.size - i) : 0;};
export function titleOf(c: {title: HookPlan['title']}) {return [c.title.top, c.title.bottom, c.title.left, c.title.right, c.title.tag].filter(Boolean).join(' | ');}
export function signatureOf(template: string, title: string, teaser: {location: string; verb: string}, music: string) {return hash([template, title, teaser.location, teaser.verb, music].join('|'));}

export function checkRepetition(c: Candidate, music: string, story: string, history: HistoryEntry[], openingShot: string): RepetitionCheck {
  const recent = history.slice(-10), reasons: string[] = [];
  let penalty = 0, reject = false;
  const title = titleOf(c), toks = tokens(title);
  const sig = signatureOf(c.template, title, c.teaserSig, music);
  if (recent.some(h => h.signature === sig)) {reject = true; reasons.push('exact duplicate of a previous hook');}
  const lastSame = [...recent].reverse().findIndex(h => h.template === c.template);
  if (lastSame >= 0 && lastSame < 3) {const p = [.6, .4, .25][lastSame]; penalty += p; reasons.push(`template used ${lastSame + 1} hook(s) ago (-${p})`);}
  const sim = Math.max(0, ...recent.map(h => jaccard(toks, h.titleTokens)));
  if (sim >= .6) {penalty += .5; reasons.push(`title ${Math.round(sim * 100)}% similar to a recent hook (-0.5)`);}
  if (recent.some(h => h.teaser.location === c.teaserSig.location && h.teaser.verb === c.teaserSig.verb)) {penalty += .3; reasons.push(`same teaser place+action as a recent hook (-0.3)`);}
  if (c.visual.mode === 'flashforward' && c.visual.shot === openingShot) {penalty += .4; reasons.push('teaser repeats the opening shot (-0.4)');}
  if (recent.length && recent[recent.length - 1].story === story && recent[recent.length - 1].template === c.template) {penalty += .3; reasons.push('same story, same template as last render (-0.3)');}
  return {penalty, reject, reasons};
}

/** Music: mood-matched candidates, least-recently-used first (never the same bed twice in a row). */
export function pickMusic(emotion: string, history: HistoryEntry[]): {music: string; why: string} {
  const mood = /fear|worr|sad|shock|angry/i.test(emotion) ? ['music_suspense', 'music_tense'] : /happy|hope/i.test(emotion) ? ['music_pulse', 'music_tense'] : ['music_tense', 'music_pulse', 'music_suspense'];
  const order = [...mood, ...MUSIC.filter(m => !mood.includes(m))];
  const lastUse = (m: string) => {for (let i = history.length - 1; i >= 0; i--) if (history[i].music === m) return i; return -1;};
  const last = history[history.length - 1]?.music;
  const pick = order.filter(m => m !== last).sort((a, b) => lastUse(a) - lastUse(b) || order.indexOf(a) - order.indexOf(b))[0] ?? order[0];
  return {music: pick, why: `mood "${emotion}" -> ${mood.join('/')}; least recently used: ${pick}`};
}

// ------------------------------------------------------------------ selection + full plan
export function selectHook(inp: HookInput, history: HistoryEntry[]): HookPlan {
  const cands = candidates(inp);
  if (!cands.length) throw Error(`${inp.story}: no hook template fits (needs a question, number, contrast, named character or later shot)`);
  const {music, why: musicWhy} = pickMusic(inp.planShots[0].beat.emotion, history);
  const scored = cands.map(c => {const r = checkRepetition(c, music, inp.story, history, inp.clipShots[0].id); return {c, score: +(c.fit - r.penalty).toFixed(3), r};});
  const ok = scored.filter(s => !s.r.reject);
  if (!ok.length) throw Error(`${inp.story}: every hook candidate duplicates history`);
  const best = ok.reduce((a, b) => b.score > a.score || (b.score === a.score && TEMPLATES.indexOf(b.c.template) < TEMPLATES.indexOf(a.c.template)) ? b : a);
  const c = best.c;

  // comment CTA (inside the first 5 s) - wording from the opening question type
  const q = inp.sentences.slice(0, 2).find(s => /\?\s*$/.test(s.text));
  const lead = q ? (q.words.map(clean).filter(Boolean).find(w => !FILLER.test(w)) ?? '') : '';
  const kind: 'yesno' | 'open' = q && YES_NO.test(lead) ? 'yesno' : 'open';
  const cFrom = OFFSET + 2 * BEAT + 6, comment = {from: cFrom, to: Math.min(5 * FPS, cFrom + 4 * BEAT), kind,
    line1: kind === 'yesno' ? 'YES OR NO?' : (/^why$/i.test(lead) ? 'WHY DO YOU THINK?' : 'WHAT DO YOU THINK?'),
    line2: kind === 'yesno' ? 'COMMENT BELOW' : 'TELL US IN THE COMMENTS'};
  // emphasis words + camera punches on them (first 5 s)
  const emphasis: string[] = [];
  for (const s of inp.sentences) s.words.forEach((w, i) => {const x = clean(w); if (NUMBER.test(x) || inp.names.includes(x) || s.negations.some(n => clean(n.cue).toLowerCase() === x.toLowerCase()) || (s.mustQualify && x.toLowerCase() === s.mustQualify.toLowerCase())) emphasis.push(`${s.id}:${i}`);});
  const punches: {f: number; strength: number}[] = [];
  for (const w of inp.words) {const f = OFFSET + Math.round(w.start * FPS); if (f > 5 * FPS) break; if (emphasis.includes(`${w.s}:${w.i}`) && (!punches.length || f - punches[punches.length - 1].f >= 12)) punches.push({f, strength: .1});}
  const total = OFFSET + inp.clipFrames + OUTRO;
  const subscribe = {from: OFFSET + inp.clipFrames, to: total, press: OFFSET + inp.clipFrames + BEAT + 6};
  const sfx = [
    {f: 0, id: 'impact', gain: .95}, {f: 2, id: c.visual.mode === 'flashforward' ? 'riser' : 'whoosh', gain: .55},
    {f: TEASER - 2, id: c.visual.mode === 'flashforward' ? 'rewind' : 'whoosh', gain: .7}, {f: OFFSET, id: 'hit', gain: .8},
    {f: comment.from, id: 'pop', gain: .7}, {f: subscribe.from + 2, id: 'whoosh', gain: .55},
    {f: subscribe.press, id: 'click', gain: .9}, {f: subscribe.press + 4, id: 'bell', gain: .8},
    ...punches.map(p => ({f: p.f, id: 'tick', gain: .35})),
  ];
  const title = titleOf(c);
  return {template: c.template, music, score: best.score, signature: signatureOf(c.template, title, c.teaserSig, music),
    reasons: [c.fitWhy, ...best.r.reasons, musicWhy], total, offset: OFFSET, teaser: TEASER, rewind: REWIND, outro: OUTRO,
    visual: c.visual, title: c.title, comment, subscribe, punches, emphasis, sfx,
    candidates: scored.map(s => ({template: s.c.template, score: s.score, reasons: [s.c.fitWhy, ...s.r.reasons], ...(s.r.reject ? {rejected: true} : {})}))};
}

export function historyEntry(story: string, plan: HookPlan, inp: HookInput, at: string): HistoryEntry {
  const c = candidates(inp).find(x => x.template === plan.template)!;
  const title = titleOf(plan);
  return {story, at, template: plan.template, title, titleTokens: tokens(title), teaser: c.teaserSig, music: plan.music, signature: plan.signature};
}

// ------------------------------------------------------------------ layout zones + music ducking
export const ZONES = {title: [.03, .34], planLabel: [.10, .22], captions: [.63, .79], comment: [.81, .95], subscribe: [.36, .62]} as const;
export const overlaps = (a: readonly [number, number], b: readonly [number, number]) => a[0] < b[1] && b[0] < a[1];
export function musicVolume(f: number, words: {start: number; end: number}[], offset: number, total: number, outroFrom: number) {
  const base = f < offset ? .9 : f >= outroFrom ? .75 : .34;
  let duck = false;
  for (const w of words) {const a = offset + w.start * FPS - 7, z = offset + w.end * FPS + 10; if (f >= a && f <= z) {duck = true; break;}}
  return base * (duck ? .38 : 1) * Math.max(0, Math.min(1, (total - f) / 20));
}
