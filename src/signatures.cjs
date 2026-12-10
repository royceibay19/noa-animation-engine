'use strict';
// Visual and semantic shot signatures + repetition metrics.
// Same location is NOT repetition (that is continuity). Repetition = same picture (framing, subject,
// pose, move, light) - and it is worst when the same picture is reused for a different meaning.

const STATIC_VERBS = new Set(['idle', 'talk', 'stand', 'listen', 'look', 'think']);

const VISUAL_WEIGHTS = {loc: 2, layout: 1, size: 2, angle: 1, move: 1.5, pos: 0.5, light: 1, tod: 0.5, wx: 0.5, subject: 1.5, pose: 1.5};
const SEMANTIC_WEIGHTS = {purpose: 1, claim: 1, polarity: 1, verbs: 2, cast: 1, props: 1.5, emotion: 1};

function mainPose(shot) {
  const moving = shot.actions.filter(a => !STATIC_VERBS.has(a.verb));
  return (moving[0] || shot.actions[0] || {verb: 'none'}).verb;
}

function visualSignature(shot) {
  return {
    loc: shot.location.id, layout: shot.location.layout, size: shot.camera.size, angle: shot.camera.angle,
    move: shot.camera.move, pos: shot.camera.screenPos, light: shot.lighting, tod: shot.location.timeOfDay,
    wx: shot.location.weather, subject: shot.camera.subject, pose: mainPose(shot),
  };
}

function semanticSignature(shot) {
  return {
    purpose: shot.purpose, claim: shot.meaning.claim, polarity: shot.meaning.polarity, emotion: shot.beat.emotion,
    verbs: new Set(shot.actions.map(a => a.verb)), cast: new Set(shot.cast.map(c => c.role)), props: new Set(shot.props.map(p => p.id)),
  };
}

function jaccard(a, b) {
  if (!a.size && !b.size) return 1;
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function similarity(a, b, weights) {
  let total = 0, score = 0;
  for (const [k, w] of Object.entries(weights)) {
    total += w;
    score += w * (a[k] instanceof Set ? jaccard(a[k], b[k]) : a[k] === b[k] ? 1 : 0);
  }
  return score / total;
}

const visualSimilarity = (a, b) => similarity(a, b, VISUAL_WEIGHTS);
const semanticSimilarity = (a, b) => similarity(a, b, SEMANTIC_WEIGHTS);

/** shots: [{id, seconds, visual, semantic, callbackOf, staticCamera, idleOnly}] */
function repetitionMetrics(shots, {window = 4, nearDup = 0.85} = {}) {
  const pairs = [];
  const consecutive = [];
  for (let i = 0; i < shots.length; i++) {
    for (let j = Math.max(0, i - window); j < i; j++) {
      const v = visualSimilarity(shots[i].visual, shots[j].visual);
      const s = semanticSimilarity(shots[i].semantic, shots[j].semantic);
      if (j === i - 1) consecutive.push(v);
      const callback = shots[i].callbackOf === shots[j].id;
      if (v >= nearDup) pairs.push({a: shots[j].id, b: shots[i].id, visual: +v.toFixed(2), semantic: +s.toFixed(2), callback, meaningMismatch: s < 0.5});
    }
  }
  const locCounts = {};
  for (const s of shots) locCounts[s.visual.loc] = (locCounts[s.visual.loc] || 0) + s.seconds;
  const total = shots.reduce((a, s) => a + s.seconds, 0) || 1;
  const distinct = k => new Set(shots.map(s => s.visual[k])).size;
  let run = 1, maxRun = shots.length ? 1 : 0;
  for (let i = 1; i < shots.length; i++) { run = shots[i].visual.loc === shots[i - 1].visual.loc ? run + 1 : 1; maxRun = Math.max(maxRun, run); }
  const share = Object.fromEntries(Object.entries(locCounts).map(([k, v]) => [k, +(v / total).toFixed(2)]));
  return {
    shots: shots.length,
    avgShotSeconds: +(total / Math.max(1, shots.length)).toFixed(2),
    maxShotSeconds: +Math.max(0, ...shots.map(s => s.seconds)).toFixed(2),
    distinctLocations: Object.keys(locCounts).length,
    maxLocationShare: Math.max(0, ...Object.values(share)),
    locationShare: share,
    longestSameLocationRun: maxRun,
    distinctSizes: distinct('size'), distinctAngles: distinct('angle'), distinctMoves: distinct('move'), distinctPoses: distinct('pose'),
    staticCameraShare: +(shots.filter(s => s.visual.move === 'static').length / Math.max(1, shots.length)).toFixed(2),
    idleOnlyShare: +(shots.filter(s => s.idleOnly).length / Math.max(1, shots.length)).toFixed(2),
    meanConsecutiveVisualSimilarity: consecutive.length ? +(consecutive.reduce((a, b) => a + b, 0) / consecutive.length).toFixed(2) : 0,
    nearDuplicatePairs: pairs.filter(p => !p.callback).length,
    sameImageDifferentMeaning: pairs.filter(p => !p.callback && p.meaningMismatch).length,
    intentionalCallbacks: pairs.filter(p => p.callback).length,
    pairs,
  };
}

module.exports = {visualSignature, semanticSignature, visualSimilarity, semanticSimilarity, repetitionMetrics, STATIC_VERBS};
