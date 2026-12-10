// V5.8 Phase 4D - reusable cinematic shot director.
// Decides, per compiled shot, the COMPOSITION (establishing / two-shot / medium / close-up / insert / reaction), the camera MOVEMENT
// (stable hold / dolly push-in / pullback / tracking / gentle pan / zoom) and WHY, from semantic features only:
//   handoff between actors, travel, object reveal, abstract setting, address to the viewer, emotional intensity, location change, duration.
// It never looks at event ids or story-specific beat names, and does not depend on the language (kinds come from the event analyser).
// Rig limits respected: characters are front-facing drawings, so there is NO over-the-shoulder (it would need the character seen from
// behind) and no orbiting moves; the camera stays on the +z side of the action line (no 180-degree axis crossing).
export const INTENSITY = {neutral: .2, curious: .4, determined: .5, hopeful: .5, happy: .6, sad: .7, angry: .8, fear: .9, shocked: .9};
export const REVEAL = new Set(['wallet4b', 'ledger', 'board', 'scale4b', 'jar', 'budget_piles']);   // objects whose detail is the point of the beat
import {EXTENTS} from '../rig/metaphor.ts';
const emo = e => INTENSITY[e] ?? .3;

/** Semantic features of a staged run (pure). prev = the previous parent shot's features (for location change). */
export function features(run, env, prev, seconds) {
  const actors = run.scene.actors.filter(a => !/^narr|^noa/.test(a.id)), lead = actors.find(a => a.id === 'lito') ?? actors[0];
  const acts = actors.flatMap(a => a.actions.map(x => ({...x, actor: a.id})));
  const handoff = acts.some(x => x.type === 'give') && acts.some(x => x.type === 'receive');
  const travel = actors.reduce((m, a) => { let d = 0; for (let i = 1; i < a.path.length; i++) d += Math.hypot(a.path[i].x - a.path[i - 1].x, a.path[i].z - a.path[i - 1].z); return Math.max(m, d); }, 0);
  const objects = run.visuals.filter(v => !v.decor).map(v => v.visual), reveal = objects.find(o => REVEAL.has(o)) ?? null;
  const lookFar = acts.some(x => x.type === 'look' && Array.isArray(x.target) && lead && x.target[2] - lead.path[0].z > 2.4);   // looks (and points) out of the frame at the viewer
  const intensity = Math.max(0, ...(lead?.emotions ?? []).map(k => emo(k.e)), ...(run.fx?.some?.(f => f.type === 'vignette') ? [.7] : []));
  const counts = acts.some(x => x.type === 'count');
  return {env, counts, actors: actors.length, lead: lead?.id, handoff, travel: +travel.toFixed(2), objects, reveal, address: lookFar, abstract: env.startsWith('mind_space'), intensity, seconds,
    locationChange: !prev || prev.env.split('/')[0] !== env.split('/')[0], emotionLead: lead?.emotions?.[0]?.e ?? 'neutral'};
}

const mv = (kind, amt, motivation) => ({kind, amt, motivation});

/** Ordered rules -> {role, size, move, motivation, split?}. First match wins; every branch states its motivation. */
export function direct(f) {
  const longEnough = f.seconds >= 2.0;
  let p;
  if (f.address && f.travel < .8) p = {role: 'direct-address', size: 'MCU', move: mv('dolly-in', .05, 'engage the viewer: a slow push toward the person speaking to them')};
  else if (f.abstract && f.travel >= .8) p = {role: 'abstract-tracking', size: 'MS', move: mv('track', .4, 'follow the repeating pacing that the metaphor is about')};
  else if (f.abstract && f.intensity >= .65) p = {role: 'tension-close', size: 'MS', move: mv('dolly-in', .08, 'attention narrows: the camera closes in as the frame darkens')};
  else if (f.abstract) p = {role: 'abstract-wide', size: 'WS', move: mv('dolly-in', .06, 'let the contrast between near needs and far goals breathe')};
  else if (f.travel >= .8) p = {role: 'tracking-medium', size: 'MS', move: mv('track', .6, 'follow the character who is walking')};
  else if (f.counts) p = {role: 'counting-detail', size: 'MS', move: mv('dolly-in', .06, 'move toward the hands counting the pay, bill by bill')};
  else if (f.handoff) p = {role: 'two-shot', size: 'MS', move: mv('dolly-in', .07, 'emphasise the exchange between the two people')};
  else if (f.reveal && f.actors === 1) p = {role: 'object-reveal', size: f.reveal === 'wallet4b' ? 'MCU' : 'MS', move: mv('dolly-in', .07, 'move toward the object the character is inspecting')};
  else if (f.locationChange && longEnough) p = {role: 'establishing', size: f.actors >= 2 ? 'WS' : 'MS', move: mv('dolly-in', .1, 'establish the new place before the action')};
  else if (f.actors >= 2) p = {role: 'two-shot', size: 'MS', move: mv('dolly-in', .05, 'keep both people in a calm shared frame')};
  else p = {role: 'medium', size: 'MS', move: longEnough ? mv('dolly-in', .04, 'barely perceptible push to keep a long single shot alive') : mv('hold', 0, 'short beat: a stable hold')};
  // lighting: restrained, from emotional intensity (never darker than needed)
  p.lighting = f.intensity >= .95 ? 'dramatic' : f.intensity >= .6 ? 'cool' : (f.emotionLead === 'hopeful' || f.emotionLead === 'happy') ? 'hopeful' : 'neutral';
  // at most one cut inside a shot, only when the shot is long enough and the second view adds information
  if (f.handoff && f.seconds >= 2.6) p.split = {at: .6, role: 'reaction', size: 'MCU', frame: 'face', focus: f.lead, move: mv('dolly-in', .04, 'cut in on the giver once the exchange is done: how it feels'), why: 'reaction after the exchange completes'};
  else if (f.reveal && f.seconds >= 2.4 && !f.abstract) p.split = {at: .58, role: 'insert', size: (EXTENTS[f.reveal] && 2 * EXTENTS[f.reveal].hw > .35) ? 'CU' : 'INSERT', frame: 'prop', focusProp: f.reveal, move: mv('hold', 0, 'stable hold on the detail the narration is about'), why: 'insert on the object whose state carries the meaning'};
  return p;
}

/** Wider compositions tried (static) if the requested one cannot be made safe. */
export const WIDER = {INSERT: ['CU', 'MCU', 'MS'], CU: ['MCU', 'MS'], MCU: ['MS', 'WS'], MS: ['WS'], WS: ['MS'], EWS: ['WS']};
/** Amplitudes tried for a movement before falling back to a hold. */
export const AMPS = [1, .6, .3];
