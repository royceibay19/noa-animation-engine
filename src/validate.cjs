'use strict';
// Deterministic gatekeeper for semantic plans. It never invents or substitutes creative content:
// it checks the plan, compiles anchors to real narration frames and reports what cannot be rendered.
const {validateSchema} = require('./schema-check.cjs');
const {anchorTime} = require('./timing.cjs');
const sig = require('./signatures.cjs');

const FORBIDDEN_LOCATION_IDS = /^(default|fallback|generic|any|none|tbd)$/i;
const HOME_CUES = /\b(home|house|living room|family|families|sofa|couch|tv|kitchen|dinner|table)\b/i;
const MIN_SHOT = 0.5, SHORT_SHOT = 0.8, LONG_SHOT = 4.5, STATIC_HOLD = 3.5;

function validatePlan(plan, analysis, timing, caps) {
  const errors = [], warnings = [], unsupported = [], notes = [];
  const err = (code, msg, shot) => errors.push({code, shot: shot || null, msg});
  const warn = (code, msg, shot) => warnings.push({code, shot: shot || null, msg});
  const missing = (kind, id, shot, note) => {
    let m = unsupported.find(u => u.kind === kind && u.id === id);
    if (!m) { m = {kind, id, shots: [], note: note || ''}; unsupported.push(m); }
    if (shot && !m.shots.includes(shot)) m.shots.push(shot);
  };

  const schemaErrors = validateSchema(plan);
  if (schemaErrors.length) {
    schemaErrors.forEach(e => err('schema', e));
    return {ok: false, errors, warnings, unsupported, notes, shots: [], metrics: null};
  }
  if (timing.source === 'estimated') warn('timing-estimated', 'No narration exists for this script; frames use ESTIMATED timing and must be re-validated after voice generation.');
  if (timing.alignment) {
    const a = timing.alignment;
    if (a.matchRate < 0.9) warn('alignment', `Only ${(a.matchRate * 100).toFixed(0)}% of script tokens matched the narration transcript.`);
    for (const ins of a.insertions) warn('narration-extra-speech', `Narration contains unscripted speech ${ins.start.toFixed(2)}-${ins.end.toFixed(2)}s: "${ins.text}" (voice repetition or transcription hallucination - listen before reuse).`);
  }

  const sentences = analysis.sentences;
  const roles = new Map(plan.cast.map(c => [c.role, c]));
  const declaredLocs = new Map(plan.locations.map(l => [`${l.id}/${l.layout}`, l]));

  // Cast-level capability checks.
  for (const c of plan.cast) {
    if (!caps.characters[c.character]) missing('character', c.character, null, `role "${c.role}" has no approved V4 design`);
    if (c.standIn) notes.push(`Role "${c.role}" uses stand-in design "${c.character}" - needs your approval.`);
  }

  // ---------- Compile anchors to real time ----------
  const shots = [];
  plan.shots.forEach((shot, i) => {
    const {sentence, word} = shot.anchor;
    if (!sentences[sentence] || word >= sentences[sentence].words.length) { err('anchor', `anchor ${sentence}:${word} does not exist in the script`, shot.id); return; }
    const start = anchorTime(timing, shot.anchor);
    shots.push({shot, index: i, start});
  });
  if (errors.length) return {ok: false, errors, warnings, unsupported, notes, shots: [], metrics: null};
  if (plan.shots[0].anchor.sentence !== 0 || plan.shots[0].anchor.word !== 0) err('anchor', 'first shot must start at sentence 0, word 0', plan.shots[0].id);
  const ids = new Set();
  shots.forEach((s, i) => {
    if (ids.has(s.shot.id)) err('duplicate-id', `duplicate shot id ${s.shot.id}`, s.shot.id);
    ids.add(s.shot.id);
    s.end = i + 1 < shots.length ? shots[i + 1].start : timing.duration;
    s.seconds = s.end - s.start;
    s.startFrame = Math.round(s.start * timing.fps);
    s.endFrame = i + 1 < shots.length ? Math.round(shots[i + 1].start * timing.fps) : timing.durationInFrames;
    if (i > 0) {
      const p = shots[i - 1].shot.anchor, a = s.shot.anchor;
      if (a.sentence < p.sentence || (a.sentence === p.sentence && a.word <= p.word)) err('anchor-order', 'anchors must strictly increase', s.shot.id);
    }
    if (s.seconds < MIN_SHOT) err('too-short', `shot lasts ${s.seconds.toFixed(2)}s (< ${MIN_SHOT}s)`, s.shot.id);
    else if (s.seconds < SHORT_SHOT) warn('short', `shot lasts ${s.seconds.toFixed(2)}s`, s.shot.id);
    if (s.seconds > LONG_SHOT) warn('long', `shot lasts ${s.seconds.toFixed(2)}s (> ${LONG_SHOT}s) - consider a cut or camera move`, s.shot.id);
    // Sentences this shot covers (overlap > 0.15s).
    s.sentences = timing.sentenceSpans.filter(sp => Math.min(sp.end, s.end) - Math.max(sp.start, s.start) > 0.15).map(sp => sp.sentence);
  });

  // ---------- Per-shot checks ----------
  const locState = new Map();
  const propState = new Map();
  let prevLoc = null;
  for (const s of shots) {
    const sh = s.shot, id = sh.id;
    const L = sh.location;
    const shotRoles = new Set(sh.cast.map(c => c.role));
    const cont = sh.continuity || {};
    const changes = (cont.changes || []).join(' ').toLowerCase();

    // Location
    if (FORBIDDEN_LOCATION_IDS.test(L.id)) err('default-location', `location "${L.id}" is a placeholder, not a story decision`, id);
    if (!declaredLocs.has(`${L.id}/${L.layout}`)) err('undeclared-location', `location ${L.id}/${L.layout} not declared in plan.locations`, id);
    const capLoc = caps.locations[L.id];
    if (!capLoc) missing('location', L.id, id, (declaredLocs.get(`${L.id}/${L.layout}`) || {}).description);
    else {
      if (!capLoc.layouts.includes(L.layout)) missing('location-layout', `${L.id}/${L.layout}`, id);
      if (capLoc.fidelity !== 'full-set') missing('location-upgrade', `${L.id} (${capLoc.fidelity})`, id, 'exists in V4 only as ' + capLoc.fidelity);
    }
    if (!caps.weather.includes(L.weather)) missing('weather', L.weather, id);
    if (!caps.timesOfDay.includes(L.timeOfDay)) missing('time-of-day', L.timeOfDay, id);
    if (L.id === 'living_room' && !s.sentences.some(k => HOME_CUES.test(sentences[k].text)))
      warn('living-room-check', 'living_room used but the narration here has no home cue - confirm this is a story choice, not a default', id);
    const prev = locState.get(L.id);
    if (prev && !cont.timeJump) {
      for (const k of ['layout', 'timeOfDay', 'weather']) {
        if (prev[k] !== L[k] && !changes.includes(k.toLowerCase()) && !changes.includes(String(L[k]).toLowerCase()))
          err('continuity-location', `${L.id} ${k} changed ${prev[k]} -> ${L[k]} without timeJump or a stated change`, id);
      }
    }
    locState.set(L.id, {layout: L.layout, timeOfDay: L.timeOfDay, weather: L.weather});

    // Cast
    for (const c of sh.cast) if (!roles.has(c.role)) err('unknown-role', `cast role "${c.role}" not in plan.cast`, id);

    // Props (state at shot start) + continuity
    for (const p of sh.props) {
      const cap = caps.props[p.id];
      if (!cap) missing('prop', p.id, id);
      else if (p.holder && !cap.holdable) missing('holdable-prop', p.id, id, 'V4 can only hold wallet, bag, phone, money');
      if (p.holder && !shotRoles.has(p.holder)) err('prop-holder', `prop ${p.id} held by "${p.holder}" who is not in this shot`, id);
      if (propState.has(p.id) && propState.get(p.id) !== p.holder && !cont.timeJump && !changes.includes(p.id))
        err('continuity-prop', `${p.id} was with ${propState.get(p.id) ?? 'nobody'} at end of previous appearance, now with ${p.holder ?? 'nobody'} (no action, timeJump or stated change)`, id);
      propState.set(p.id, p.holder);
    }
    // Actions
    for (const a of sh.actions) {
      if (!shotRoles.has(a.actor)) err('actor', `actor "${a.actor}" not in shot cast`, id);
      if (a.end < a.start) err('action-time', `${a.verb}: end before start`, id);
      const cap = caps.actions[a.verb];
      if (!cap) missing('action', a.verb, id);
      else if (cap.fidelity === 'static-pose' || cap.fidelity === 'blockout') missing('action-upgrade', `${a.verb} (${cap.fidelity})`, id, 'exists but would read as a frozen/box pose');
      if (a.effect) {
        if (!sh.props.some(p => p.id === a.effect.prop)) err('effect-prop', `action effect on ${a.effect.prop} which is not in shot props`, id);
        if (a.effect.holder && !shotRoles.has(a.effect.holder)) err('effect-holder', `${a.effect.prop} passed to "${a.effect.holder}" who is not in shot`, id);
        propState.set(a.effect.prop, a.effect.holder);
      }
    }
    // Camera / light / sound / transition / overlay
    const C = caps.camera;
    if (!C.sizes.includes(sh.camera.size)) missing('camera-size', sh.camera.size, id);
    if (!C.angles.includes(sh.camera.angle)) missing('camera-angle', sh.camera.angle, id);
    if (!C.moves.includes(sh.camera.move)) missing('camera-move', sh.camera.move, id);
    if (!caps.lighting.includes(sh.lighting)) missing('lighting', sh.lighting, id);
    for (const snd of sh.sound) if (!caps.sounds[snd.id]) missing('sound', snd.id, id, snd.type);
    if (!caps.transitions.includes(sh.transitionIn)) missing('transition', sh.transitionIn, id);
    if (sh.overlay && !caps.overlays[sh.overlay.style]) missing('overlay', sh.overlay.style, id);

    const idleOnly = sh.actions.every(a => sig.STATIC_VERBS.has(a.verb));
    if (s.seconds > STATIC_HOLD && sh.camera.move === 'static' && idleOnly) warn('static-hold', `${s.seconds.toFixed(1)}s with static camera and no action`, id);
    if (sh.meaning.claim === 'factual' && !sh.meaning.sourceNeeded) err('source', 'factual claim on screen must set sourceNeeded:true (fact-check before publishing)', id);

    s.visual = sig.visualSignature(sh);
    s.semantic = sig.semanticSignature(sh);
    s.idleOnly = idleOnly;
    s.callbackOf = cont.callbackOf;
    s.id = id;
    prevLoc = L.id;
  }

  // ---------- Meaning checks per sentence ----------
  for (const sen of sentences) {
    let primary = shots.filter(s => s.shot.anchor.sentence === sen.id);
    if (!primary.length) primary = shots.filter(s => s.sentences.includes(sen.id)).slice(0, 1);
    const claims = primary.map(s => s.shot.meaning.claim);
    const where = primary.map(s => s.id).join(',');
    const f = sen.flags;
    if (f.hypothetical === 'strong' && claims.includes('factual')) err('claim-hypothetical', `S${sen.id} is hypothetical ("${sen.text.slice(0, 40)}...") but is shown as factual`, where);
    if (f.hypothetical === 'strong' && !f.question && !claims.some(c => c === 'hypothetical' || c === 'cta'))
      warn('claim-hypothetical', `S${sen.id} uses hypothetical wording; no shot marks it hypothetical`, where);
    if (f.fiction && claims.includes('factual')) err('claim-fiction', `S${sen.id} is fictional/illustrative (named character) but a shot claims it as fact`, where);
    if (f.fiction && !claims.includes('fiction') && !claims.includes('question')) warn('claim-fiction', `S${sen.id} involves a named character; mark the shot as fiction`, where);
    if (f.cta && !claims.includes('cta')) warn('claim-cta', `S${sen.id} is a call to action`, where);
    if (sen.mustQualify && !primary.some(s => (s.shot.meaning.qualifier || '').toLowerCase().includes(sen.mustQualify.toLowerCase())
        || (s.shot.overlay && s.shot.overlay.text.toLowerCase().includes(sen.mustQualify.toLowerCase()))))
      err('qualifier', `S${sen.id} says "${sen.mustQualify}" - the shot must keep that qualifier (meaning.qualifier or overlay), never show it as proven`, where);
    if (f.factual && !primary.some(s => s.shot.meaning.sourceNeeded)) warn('source', `S${sen.id} contains a factual/number claim; mark sourceNeeded`, where);
    for (const n of sen.negations) {
      if (n.kind === 'absence-of-bad') continue;
      for (const s of primary) {
        if (!s.shot.meaning.negationHandling) err('negation', `S${sen.id} has "${n.cue} ${n.scope}" but shot does not state how the negation is shown`, s.id);
        if (n.places.length && s.shot.meaning.polarity === 'positive') err('negation-polarity', `S${sen.id} says "${n.cue} ${n.scope}" yet the shot depicts it positively`, s.id);
      }
    }
  }

  // ---------- Hook ----------
  const first = shots[0];
  if (first) {
    const sh = first.shot;
    if (!sh.hook) err('hook', 'first shot must declare hook.event and hook.why', sh.id);
    const early = sh.actions.filter(a => a.start <= 0.2 && !sig.STATIC_VERBS.has(a.verb));
    if (!early.length) err('hook', 'first shot needs a visible non-idle action starting in its first 20%', sh.id);
    const change = sh.camera.move !== 'static' || sh.actions.some(a => a.effect) || !!sh.overlay;
    if (!change) err('hook', 'first shot needs a visual change (camera move, prop/state change or overlay)', sh.id);
    if (first.seconds > 3.5) warn('hook', `first shot lasts ${first.seconds.toFixed(1)}s; hooks work best under 3s`, sh.id);
  }

  // ---------- Repetition ----------
  const metrics = sig.repetitionMetrics(shots);
  for (const p of metrics.pairs) {
    if (p.callback) continue;
    if (p.meaningMismatch) err('repeat-meaning', `${p.b} reuses the picture of ${p.a} (visual ${p.visual}) for a different meaning (semantic ${p.semantic})`, p.b);
    else warn('repeat', `${p.b} looks like ${p.a} (visual ${p.visual}); mark continuity.callbackOf if intentional`, p.b);
  }
  if (metrics.maxLocationShare > 0.6) warn('location-share', `one location fills ${(metrics.maxLocationShare * 100).toFixed(0)}% of the runtime`);

  return {
    ok: errors.length === 0, errors, warnings, unsupported, notes, metrics,
    renderableWithV4: errors.length === 0 && unsupported.filter(u => !u.kind.endsWith('-upgrade')).length === 0,
    shots: shots.map(s => ({id: s.id, start: +s.start.toFixed(2), end: +s.end.toFixed(2), seconds: +s.seconds.toFixed(2), startFrame: s.startFrame, endFrame: s.endFrame, sentences: s.sentences, shot: s.shot})),
  };
}

module.exports = {validatePlan};
