'use strict';
// Reproduces what V4 would put on screen for the same narration, for comparison only.
// Uses V4's real planner (read-only require; it only writes files when run as main).
const path = require('path');
const sig = require('./signatures.cjs');

const V4_ROOT = path.resolve(__dirname, '..', '..', 'noa-engine');
const {plan: v4Plan} = require(path.join(V4_ROOT, 'noa-plan-scenes.cjs'));

// Copied verbatim from V4 src/NarrationWorld.tsx:4-11 and src/ConnectedNarrationWorld.tsx:11 (v4.2.1).
function worldKind(text) {
  if (/never built|not built|unfinished|still flooding|rainy season|flooding/i.test(text)) return '';
  if (/hospital|medical|healthcare|clinic/i.test(text)) return 'hospital';
  if (/classroom|school|education|books|students/i.test(text)) return 'school';
  if (/flood control|flood protection|river barrier|infrastructure|construction/i.test(text) && /built|build|complete|repair|protect|construct/i.test(text)) return 'river';
  if (/families receive|public assistance|receive the help|distribute aid/i.test(text)) return 'aid';
  return '';
}
function connectedKind(text) {
  const k = worldKind(text); if (k) return k;
  if (/never built|not built|unfinished|flooding|rainy season/i.test(text)) return '';
  if (/abilities|employment|job opportunity|workplace/i.test(text)) return 'employment';
  if (/future we could have had|fairer chance|world without corruption|better community/i.test(text)) return 'community';
  return '';
}

const ENV = {flood: 'flooded_street', riverbank: 'riverbank', desk: 'desk_room', park: 'park', bedroom: 'bedroom', mind: 'mind_space', home: 'living_room'};
const SIZE = {wide: 'WS', medium: 'MS', close: 'CU'};
const LAYOUT = {hospital: 'hospital_delivery', school: 'school_delivery', river: 'river_construction', aid: 'aid_station', employment: 'aid_station', community: 'community_road'};

function v4Baseline(speech, analysis, timing) {
  const p = v4Plan(speech);
  const sentenceAt = t => {
    const sp = timing.sentenceSpans.find(s => t >= s.start - 0.05 && t < s.end) || timing.sentenceSpans[timing.sentenceSpans.length - 1];
    return analysis.sentences[sp.sentence];
  };
  let prevKind = null;
  const shots = p.scenes.map((s, i) => {
    const kind = connectedKind(s.caption);
    const start = s.startFrame / p.fps, end = s.endFrame / p.fps;
    const sen = sentenceAt(start + 0.1);
    const covered = timing.sentenceSpans.filter(sp => Math.min(sp.end, end) - Math.max(sp.start, start) > 0.15).map(sp => analysis.sentences[sp.sentence]);
    const motion = kind ? (prevKind && prevKind !== kind ? 'walk' : 'idle') : s.motion;
    const visual = {
      loc: kind ? 'street_world' : ENV[s.environment] || s.environment, layout: kind ? LAYOUT[kind] : 'default',
      size: kind ? 'WS' : SIZE[s.cameraAngle], angle: kind ? 'high' : 'eye', move: kind ? (motion === 'walk' ? 'track' : 'static') : 'push-in',
      pos: 'center', light: kind ? 'hopeful' : s.lighting, tod: 'unspecified', wx: s.environment === 'flood' && !kind ? 'rain' : 'clear',
      subject: 'noa', pose: motion,
    };
    const semantic = {purpose: 'unplanned', claim: sen.claimHint, polarity: sen.negations.length ? 'negative' : 'neutral', emotion: s.emotion,
      verbs: new Set([motion]), cast: new Set(['noa']), props: new Set()};
    prevKind = kind || null;
    return {id: `V4-${i + 1}`, start, end, seconds: end - start, caption: s.caption, environment: s.environment, kind, visual, semantic,
      idleOnly: sig.STATIC_VERBS.has(motion), covered};
  });
  const metrics = sig.repetitionMetrics(shots);
  const issues = [];
  const fallback = shots.filter(s => s.environment === 'home' && !s.kind);
  if (fallback.length) issues.push(`${fallback.length}/${shots.length} scenes fell through to the living-room default (no keyword matched): ${fallback.map(s => s.id).join(', ')}`);
  for (const s of shots) {
    for (const sen of s.covered) {
      for (const n of sen.negations) {
        if (n.places.length && s.kind) issues.push(`${s.id} shows the positive "${s.kind}" activity while narration says "${n.cue} ${n.scope}" (negation ignored)`);
      }
      if (sen.mustQualify) issues.push(`${s.id}: "${sen.mustQualify}" claim has no on-screen qualifier (V4 has no claim handling)`);
    }
  }
  const first = shots[0];
  const hook = first && !first.idleOnly;
  if (!hook) issues.push(`${first.id}: opening shot is ${first.visual.size} / ${first.visual.pose} with no visual event (weak hook)`);
  if (speech.words.some(w => /\d/.test(w.text))) issues.push('Scene captions/planning use the Whisper transcript, not the script (e.g. digits instead of words).');
  return {shots, metrics, issues: [...new Set(issues)], hookPass: hook};
}

module.exports = {v4Baseline, connectedKind};
