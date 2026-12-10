'use strict';
// Deterministic script analysis. This is NOT the creative director: it produces facts about the
// wording (negation, claim type, hedges, fiction, hypotheticals) that the semantic planner must
// respect and that the validator enforces.
const {splitSentences} = require('./text.cjs');

const NEGATORS = /^(not|no|never|nobody|nothing|none|without|neither|nor|isnt|wasnt|arent|dont|doesnt|didnt|cant|cannot|wont|wouldnt|shouldnt|couldnt|hasnt|havent)$/;
const DEFICIT = /^(poorly|damaged|broken|lack|lacking|less|lose|loses|losing|lost|steals|stole|stolen|missing|unfinished|stop|stops|stopped|runs)$/;
const CLAUSE_END = /^(but|and|because|so|while|when|or)$/;
// Things whose negation means "something good is missing" (must not be shown thriving).
const GOOD_TARGETS = /^(hospitals?|clinics?|schools?|classrooms?|roads?|projects?|supplies|built|help|money|honesty|future|chance|jobs?|food|vote|voice|connections?|hope|expecting|guilty)$/;
// Things whose negation means "a bad thing is absent" (positive meaning).
const BAD_TARGETS = /^(corruption|corrupt|poverty|floods?|flooding|debt|fear|problems?|guilt)$/;
const PLACE_TARGETS = /^(hospitals?|clinics?|schools?|classrooms?|roads?|projects?|bridges?|supplies)$/;
const HYPOTHETICAL = /\b(imagine|would|wouldn't|could|might|if)\b/i;
const FACTUAL = /\b(\d[\d,.]*|billions?|millions?|thousands?|percent|twice|half|allegedly|reportedly|according to|studies|research|statistics|were spent|was spent)\b/i;
const CONCEPT = /\b(psychologists|scientists|economists|researchers) call\b|\bis called\b|\bknown as\b/i;
const CTA = /^(share|send|follow|comment|tag|subscribe|save)\b|\b(share|send) this\b/i;
const MUST_QUALIFY = /\b(allegedly|reportedly|supposedly)\b/i;
const HEDGES = /\b(allegedly|reportedly|supposedly|may|might|can|often|some|about|maybe)\b/gi;
const PRONOUN = /\b(he|she|him|her|his|hers)\b/i;
const NAME_STOP = new Set(['I', 'Psychologists', 'Corruption', 'Imagine', 'Meet', 'Maybe', 'Send', 'Share', 'Because', 'But']);

function norm(w) { return w.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, ''); }

function findNegations(words) {
  const toks = words.map(norm);
  const out = [];
  toks.forEach((t, i) => {
    let cue = null;
    if (NEGATORS.test(t)) cue = 'negation';
    else if (DEFICIT.test(t)) cue = 'deficit';
    if (!cue) return;
    if (t === 'runs' && toks[i + 1] !== 'out') return;           // only "runs out"
    const scope = [];
    for (let k = i + 1; k < toks.length && k <= i + 5; k++) { if (CLAUSE_END.test(toks[k])) break; scope.push(toks[k]); }
    // "paid for, but never built" / "project was allegedly never built": look back for the subject.
    const back = (t === 'never' || t === 'not') ? toks.slice(Math.max(0, i - 4), i)
      : t === 'runs' ? toks.slice(Math.max(0, i - 2), i) : [];
    const all = t === 'runs' ? back : [...back, ...scope];
    const good = all.filter(w => GOOD_TARGETS.test(w));
    const bad = all.filter(w => BAD_TARGETS.test(w));
    const places = all.filter(w => PLACE_TARGETS.test(w));
    const kind = cue === 'deficit' ? 'deficit' : bad.length && !good.length ? 'absence-of-bad' : 'negation';
    out.push({cue: words[i], kind, scope: all.join(' '), places});
  });
  return out;
}

function analyzeScript(raw) {
  const sentences = splitSentences(raw);
  const names = new Set();
  for (const s of sentences) {
    s.words.forEach((w, i) => {
      const clean = w.replace(/[^A-Za-z]/g, '');
      if (i > 0 && /^[A-Z][a-z]+$/.test(clean) && !NAME_STOP.has(clean)) names.add(clean);
      if (i === 0 && clean === 'Meet' && s.words[1]) names.add(s.words[1].replace(/[^A-Za-z]/g, ''));
    });
  }
  let prevFiction = false, hypoContext = false;
  const analysed = sentences.map(s => {
    const text = s.text;
    const hasName = [...names].some(n => new RegExp(`\\b${n}\\b`).test(text));
    const fiction = hasName || (prevFiction && PRONOUN.test(text));
    const fictionContext = !fiction && prevFiction;
    const question = /\?\s*$/.test(text);
    const cta = CTA.test(text);
    const hypoStrong = HYPOTHETICAL.test(text);
    if (/^(but|maybe|however)\b/i.test(text)) hypoContext = false;
    const hypoSoft = !hypoStrong && hypoContext;
    if (/\bimagine\b/i.test(text)) hypoContext = true;
    const factual = FACTUAL.test(text);
    const concept = CONCEPT.test(text);
    const claimHint = cta ? 'cta' : question ? 'question' : hypoStrong ? 'hypothetical' : fiction ? 'fiction'
      : factual ? 'factual' : concept ? 'concept' : hypoSoft ? 'hypothetical?' : 'statement';
    prevFiction = fiction;   // fiction context carries one sentence only (soft hint, not enforced)
    return {
      id: s.id, text, words: s.words, claimHint,
      flags: {question, cta, fiction, fictionContext, hypothetical: hypoStrong ? 'strong' : hypoSoft ? 'context' : null, factual, concept},
      mustQualify: (text.match(MUST_QUALIFY) || [null])[0],
      hedges: [...new Set((text.match(HEDGES) || []).map(h => h.toLowerCase()))],
      negations: findNegations(s.words),
    };
  });
  return {sentences: analysed, names: [...names]};
}

module.exports = {analyzeScript, findNegations};
