// V5.4 context-aware setting choice for one sentence (pure). Reads place words, the people in the sentence (role
// nouns), action / object words, negation and the previous sentence's setting - not isolated keywords only.
//  - a place word inside a negation ("no hospital", "without a school") is NOT used as the setting: the sentence is
//    about its absence. Exception: construction families, where "never finished / unfinished" is exactly what is shown
//  - "flood barrier / flood control / flood wall" is a construction cue, not a flooded street
//  - river words also support the riverside construction families (same physical riverbank)
//  - the previous sentence's setting gets a continuity bonus (cuts stay in one place unless the text moves)
import {LOCATION_CUES54, ABSENCE, ROLE_NOUNS} from './lexicon54.ts';

const NEG = /^(not|never|no|nobody|nothing|without|didnt|doesnt|dont|wasnt|isnt|cant|cannot|wont)$/;
const BACK = /^(not|never|wasnt|isnt|didnt)$/;          // "a bridge that was never finished": the negated thing is BEFORE
const CLAUSE = /^(and|but|because|so|while|when|or|then|that|which|who)$/;
const RIVER = /^(river|riverbank|riverside|bank)$/;
const FLOOD_COMPOUND = /^(barrier|barriers|control|wall|walls|project|projects)$/;
const CONSTRUCTION = new Set(['flood_control_site']);

export type Choice = {key: string | null; score: number; why: string[]; scores: Record<string, number>};
export function chooseLocation(toks: string[], prev: string | null): Choice {
  const negated = new Set<number>();
  // scope like the M1 analyzer: forward to the end of the clause (max 5 words); backward (max 4, same clause) only for
  // not / never - "X was never finished"
  toks.forEach((w, i) => {
    if (!(NEG.test(w) || ABSENCE.test(w))) return;
    for (let k = i + 1; k < toks.length && k <= i + 5 && !CLAUSE.test(toks[k]); k++) negated.add(k);
    if (BACK.test(w)) for (let k = i - 1; k >= 0 && k >= i - 4 && !CLAUSE.test(toks[k]); k--) negated.add(k);
  });
  const roles = new Set(toks.map(w => ROLE_NOUNS[w]).filter(Boolean));
  const scores: Record<string, number> = {}, why: string[] = [], skipped: string[] = [];
  for (const L of LOCATION_CUES54) {
    let sc = 0;
    toks.forEach((w, i) => {
      let c = L.cues[w] ?? 0;
      if (!c && RIVER.test(w) && CONSTRUCTION.has(L.id)) c = 2.4;                                 // riverside construction site
      if (c && w.startsWith('flood') && FLOOD_COMPOUND.test(toks[i + 1] ?? '') && !CONSTRUCTION.has(L.id)) c = 0;   // "flood barrier" is not a flooded street
      if (c && w.startsWith('flood') && FLOOD_COMPOUND.test(toks[i + 1] ?? '') && CONSTRUCTION.has(L.id)) c = 3;
      if (c && negated.has(i) && !CONSTRUCTION.has(L.id)) {skipped.push(`${L.id}: "${w}" is negated (absent), not used as its setting`); c = 0;}
      sc += c + (L.context?.words?.[w] ?? 0);
    });
    for (const r of L.context?.roles ?? []) if (roles.has(r)) sc += 2;
    if (sc > 0 && prev === L.key) sc += 1;
    scores[L.key] = +sc.toFixed(2);
  }
  const ranked = Object.entries(scores).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1] || LOCATION_CUES54.findIndex(l => l.key === a[0]) - LOCATION_CUES54.findIndex(l => l.key === b[0]));
  if (skipped.length) why.push(...new Set(skipped));
  // a weak cue (one generic word, score < 2) does not start a NEW setting: the sentence continues the current scene
  if (ranked.length && ranked[0][1] < 2 && ranked[0][0] !== prev) {why.push(`only weak cues (${ranked[0][0].split('/')[0]} ${ranked[0][1]}): no new setting`); return {key: null, score: 0, why, scores};}
  if (ranked.length) why.push(`scores ${ranked.slice(0, 3).map(([k, v]) => `${k.split('/')[0]}${k.endsWith('/bridge') ? '/bridge' : ''} ${v}`).join(', ')}`);
  return {key: ranked[0]?.[0] ?? null, score: ranked[0]?.[1] ?? 0, why, scores};
}

/** Service roles stand BEHIND the counter in families whose counter lies between the customer marks and the back mark
 * (market stall, sari-sari window); everyone else keeps the M7 order left / right / center. */
export const SERVICE = /^(vendor|vendors|clerk|cashier|storekeeper|shopkeeper)$/;
export function positions54(roles: string[], explainer: boolean, loc: {marks: Record<string, {pos: number[]}>; anchors: Record<string, {type: string; center: number[]}>}) {
  const front = loc.marks.center.pos[2], back = loc.marks.background.pos[2];
  const behindCounter = Object.values(loc.anchors).some(a => a.type === 'counter' && a.center[2] < front && a.center[2] > back);
  const order = ['left', 'right', 'center']; let k = 0, served = false;
  return roles.map(role => {
    if (explainer) return {role, position: 'center'};
    if (behindCounter && !served && SERVICE.test(role)) {served = true; return {role, position: 'background'};}
    return {role, position: order[k++] ?? 'center'};
  });
}
