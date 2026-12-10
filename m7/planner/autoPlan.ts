// M7 automatic story planner (deterministic, rule-based - no LLM is installed and none is downloaded).
// Input: the M1 script analysis + narration timing. Output: an M1-schema storyboard that the UNCHANGED M1
// validator checks, plus a decision log. It only uses locations / props / verbs the M4-M6 renderer can draw;
// anything else is an explicit "unsupported" error - never a silent substitute scene.
import {LOCATION_CUES, EXPLAINER, VIEWER_WORDS, UNSUPPORTED_PLACES, TIME_CUES, WEATHER_CUES, TIME_JUMP, ROLE_NOUNS, DESIGNS, PROP_CUES, PROP_ANCHORS, HOLDABLE, VERB_CUES, NEEDS_PROP, EMOTION_CUES} from './lexicon.ts';
import {LOCATIONS} from '../../m4/rig/locations.ts';

type Sentence = {id: number; text: string; words: string[]; claimHint: string; flags: Record<string, unknown>; mustQualify: string | null; negations: {cue: string; kind: string; scope: string; places: string[]}[]};
type Timing = {fps: number; duration: number; durationInFrames: number; sentenceSpans: {sentence: number; start: number; end: number}[]; wordTimes: {start: number; end: number}[][]};
export type Decision = {level: 'info' | 'warning'; at: string; text: string};
export type PlanResult = {plan: any; decisions: Decision[]; errors: string[]; names?: string[]};

const norm = (w: string) => w.toLowerCase().replace(/['’]s(?=W*$)/, '').replace(/[’']/g, '').replace(/[^a-z0-9₱]/g, '');
const NEG = /^(not|never|didnt|doesnt|dont|wont|cannot|cant|no|refused)$/;
const PRONOUN = /^(he|she|him|her|his|hers|they|them|their)$/;
const SUBJECT_PRONOUN = /^(he|she|they)$/;
const SPLIT_AT = /^(and|but|then|when|so|until|while|because)$/;
const SIZES = ['WS', 'MS', 'MCU', 'CU'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const r2 = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 100) / 100;

export function autoPlan(storyId: string, analysis: {sentences: Sentence[]; names: string[]}, timing: Timing): PlanResult {
  const S = analysis.sentences, decisions: Decision[] = [], errors: string[] = [];
  const note = (at: string, text: string, level: Decision['level'] = 'info') => decisions.push({level, at, text});
  const toks = S.map(s => s.words.map(norm));

  // ---------------------------------------------------------------- 1. where does each sentence happen
  const locOf: (string | null)[] = S.map((s, i) => {
    const t = toks[i];
    let best: string | null = null, bestScore = 0;
    for (const L of LOCATION_CUES) {const sc = t.reduce((a, w) => a + (L.cues[w] ?? 0), 0); if (sc > bestScore) {bestScore = sc; best = L.key;}}
    const bad = t.filter(w => UNSUPPORTED_PLACES.test(w));
    if (bad.length && bestScore < 2) errors.push(`S${i} "${s.text}": needs a ${bad.join('/')} location, which this engine cannot draw (supported: ${LOCATION_CUES.map(l => l.id).join(', ')}, explainer)`);
    const viewer = t.some(w => VIEWER_WORDS.test(w));
    if ((viewer && (s.flags.question || s.flags.cta || s.flags.hypothetical)) || s.claimHint === 'concept' || s.claimHint === 'cta') return EXPLAINER.key;
    return best;
  });
  const story = locOf.filter(k => k && k !== EXPLAINER.key);
  if (!story.length && locOf.some(k => k === null)) errors.push('No sentence names a place this engine can draw (kitchen, bedroom, street doorstep, permits office, flooded street, riverbank). Rewrite with a concrete setting or address the viewer directly.');
  for (let i = 0; i < S.length; i++) if (!locOf[i]) {
    const prev = [...locOf.slice(0, i)].reverse().find(k => k && k !== EXPLAINER.key), next = locOf.slice(i + 1).find(k => k && k !== EXPLAINER.key);
    locOf[i] = prev ?? next ?? EXPLAINER.key;
    note(`S${i}`, `no place named: continues in ${locOf[i]} (${prev ? 'same scene as before' : 'the next named place'})`);
  }
  if (errors.length) return {plan: null, decisions, errors};

  // ---------------------------------------------------------------- 2. cast
  const bare = (w: string) => w.replace(/['’]s(?=W*$)/, '').replace(/[^A-Za-z]/g, '');
  const names = [...new Set(analysis.names.map(n => S.some(s => s.words.some(w => /['’]sW*$/.test(w) && bare(w) === n.slice(0, -1))) ? n.slice(0, -1) : n))]
    .filter(n => S.some(s => s.words.some(w => bare(w) === n)));
  const pool = DESIGNS.filter(d => d !== 'noa' && !names.some(n => n.toLowerCase() === d));
  const cast: {role: string; character: string; wardrobe: string; notes?: string}[] = [];
  const addRole = (role: string, design?: string) => {
    if (cast.some(c => c.role === role)) return role;
    const d = design ?? pool.shift();
    if (!d) {errors.push(`more distinct characters than approved designs (${DESIGNS.length}); role "${role}" cannot be drawn`); return role;}
    cast.push({role, character: d, wardrobe: 'approved default', notes: 'assigned automatically by the M7 planner'});
    return role;
  };
  for (const n of names) addRole(n.toLowerCase(), DESIGNS.includes(n.toLowerCase() as never) ? n.toLowerCase() : undefined);
  const protagonist = names.length ? names[0].toLowerCase() : 'noa';
  if (protagonist === 'noa') addRole('noa', 'noa');
  if (locOf.includes(EXPLAINER.key)) addRole('noa', 'noa');
  note('cast', `protagonist "${protagonist}"; names: ${names.join(', ') || 'none (Noa leads)'}`);
  // role mentions per sentence (names, role nouns, pronouns -> last mentioned / protagonist)
  const mentions: {i: number; role: string; subj: boolean}[][] = S.map((s, si) => {
    const out: {i: number; role: string; subj: boolean}[] = [];
    let last = protagonist;
    toks[si].forEach((w, i) => {
      const nm = names.find(n => n.toLowerCase() === w);
      if (nm) {last = nm.toLowerCase(); out.push({i, role: last, subj: true});}
      else if (ROLE_NOUNS[w]) {last = addRole(ROLE_NOUNS[w]); out.push({i, role: last, subj: true});}
      else if (PRONOUN.test(w)) out.push({i, role: /^(they|them|their)$/.test(w) ? last : protagonist, subj: SUBJECT_PRONOUN.test(w)});
    });
    return out;
  });
  if (errors.length) return {plan: null, decisions, errors};

  // ---------------------------------------------------------------- 3. shot ranges (long sentences are split)
  const span = (si: number, a: number, b: number) => ({start: timing.wordTimes[si][a].start, end: timing.wordTimes[si][b].end});
  type Range = {si: number; w0: number; w1: number};
  const ranges: Range[] = [];
  for (let si = 0; si < S.length; si++) {
    const parts: Range[] = [{si, w0: 0, w1: S[si].words.length - 1}];
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k], sp = span(si, p.w0, p.w1);
      if (sp.end - sp.start <= 4.2) continue;
      const mid = (sp.start + sp.end) / 2;
      let cut = -1, bestD = Infinity;
      for (let w = p.w0 + 1; w <= p.w1; w++) {
        const boundary = /[,;:]$/.test(S[si].words[w - 1]) || SPLIT_AT.test(toks[si][w]);
        const t = timing.wordTimes[si][w].start;
        if (boundary && t - sp.start >= 1.3 && sp.end - t >= 1.3 && Math.abs(t - mid) < bestD) {bestD = Math.abs(t - mid); cut = w;}
      }
      if (cut > 0) {parts.splice(k, 1, {si, w0: p.w0, w1: cut - 1}, {si, w0: cut, w1: p.w1}); k--;}
    }
    ranges.push(...parts);
  }

  // ---------------------------------------------------------------- 4. location state per run (time / weather / jumps)
  const lastState = new Map<string, {timeOfDay: string; weather: string}>();
  const plannedState = ranges.map(r => {
    const key = locOf[r.si]!, t = toks[r.si];
    const time = t.map(w => TIME_CUES[w]).find(Boolean), wx = t.map(w => WEATHER_CUES[w]).find(Boolean);
    return {key, time, wx, jumpCue: t.some(w => TIME_JUMP.test(w))};
  });
  // a location's weather comes from the cues of ALL its sentences in this run; floods imply rain/flood
  const shotsLoc = plannedState.map((p, k) => {
    const prevKey = k ? plannedState[k - 1].key : null, newRun = p.key !== prevKey;
    let runEnd = k; while (runEnd + 1 < plannedState.length && plannedState[runEnd + 1].key === p.key) runEnd++;
    let runStart = k; while (runStart > 0 && plannedState[runStart - 1].key === p.key) runStart--;
    const run = plannedState.slice(runStart, runEnd + 1);
    const id = p.key.split('/')[0];
    const weather = id === 'flooded_street' ? 'flood' : run.map(x => x.wx).find(Boolean) === 'flood' ? (id === 'riverbank' ? 'rain' : 'clear') : run.map(x => x.wx).find(Boolean) ?? 'clear';
    const timeOfDay = run.map(x => x.time).find(Boolean) ?? 'day';
    const outdoor = ['barangay_street', 'riverbank', 'flooded_street'].includes(id);
    const carried = outdoor && weather === 'clear' && !run[0].jumpCue && plannedState.slice(0, runStart).reverse().find(x => x.wx && x.key !== EXPLAINER.key)?.wx ? 'rain' : weather;
    return {key: p.key, id, layout: p.key.split('/')[1], weather: id === 'mind_space' ? 'clear' : carried, timeOfDay: id === 'mind_space' ? 'day' : timeOfDay, newRun, jumpCue: p.jumpCue};
  });

  // ---------------------------------------------------------------- 5. shots
  const holder = new Map<string, string | null>();
  const shots: any[] = [];
  const introduced = new Set<string>();
  let prevSize = '', variant = 0;
  ranges.forEach((r, k) => {
    const s = S[r.si], t = toks[r.si], L = shotsLoc[k], loc = LOCATIONS[L.key];
    const id = `P${String(k + 1).padStart(2, '0')}`;
    const shotStart = timing.wordTimes[r.si][r.w0].start, shotEnd = k + 1 < ranges.length ? timing.wordTimes[ranges[k + 1].si][ranges[k + 1].w0].start : timing.duration;
    const fracOf = (w: number) => r2((timing.wordTimes[r.si][w].start - shotStart) / Math.max(.3, shotEnd - shotStart));
    const inRange = (w: number) => w >= r.w0 && w <= r.w1;
    const explainer = L.key === EXPLAINER.key;
    const anchorTypes = new Set(Object.values(loc.anchors).map(a => a.type));
    // cast of this shot
    const roles: string[] = explainer ? ['noa'] : [protagonist === 'noa' && !cast.some(c => c.role === 'noa') ? 'noa' : protagonist];
    if (!explainer) for (const m of mentions[r.si]) if (!roles.includes(m.role) && roles.length < 3) roles.push(m.role);
    const prevShot = shots[shots.length - 1];
    if (!explainer && roles.length < 2 && prevShot && !L.newRun) for (const c of prevShot.cast) if (!roles.includes(c.role) && roles.length < 2) roles.push(c.role);
    // props mentioned
    const props: {id: string; holder: string | null; state?: string}[] = [];
    const propAt: {w: number; id: string}[] = [];
    const wantProp = (raw: string, w: number): string | null => {
      let pid = raw;
      if (raw === 'SIGN') pid = anchorTypes.has('sign') ? 'signboard_blank' : anchorTypes.has('billboard') ? 'billboard' : '';
      if (!pid) {note(id, `"${s.words[w]}" mentioned but ${L.id} has no sign surface - not shown`, 'warning'); return null;}
      const placeable = (PROP_ANCHORS[pid] ?? []).some(a => anchorTypes.has(a as never));
      if (!placeable && !HOLDABLE.has(pid)) {note(id, `${pid} cannot be placed in ${L.id} - not shown`, 'warning'); return null;}
      if (!props.some(p => p.id === pid)) {
        let state: string | undefined;
        if (raw === 'SIGN') {const q = t.findIndex(x => /^(says|said|reads|read|promises|promised|claims)$/.test(x)); if (q >= 0) {const rest = s.words.slice(q + 1), stop = rest.findIndex((x, j) => /[,;:]$/.test(x) || (j > 0 && SPLIT_AT.test(norm(x)))); state = (stop >= 0 ? rest.slice(0, stop + 1) : rest).join(' ').replace(/^(that|the)\s+/i, '').replace(/[.?!,]+$/, '').toUpperCase().slice(0, 28);}}
        let h = holder.has(pid) ? holder.get(pid)! : null;
        if (!placeable && !h) h = roles[0];
        props.push({id: pid, holder: h, ...(state ? {state} : {})});
      }
      return pid;
    };
    t.forEach((w, i) => {if (!explainer && inRange(i) && PROP_CUES[w]) {const id2 = wantProp(PROP_CUES[w], i); if (id2) propAt.push({w: i, id: id2});}});
    // actions
    const actions: any[] = [];
    const roleBefore = (w: number) => {const m = mentions[r.si].filter(x => x.i < w && x.subj).pop(); return m && roles.includes(m.role) ? m.role : roles[0];};
    const other = (actor: string) => roles.find(x => x !== actor);
    const nearProp = (w: number, prefer: string[] = []) => {
      const c = propAt.filter(x => !prefer.length || prefer.includes(x.id));
      return (c.filter(x => x.w > w).sort((a, b) => a.w - b.w)[0] ?? c.filter(x => x.w < w).sort((a, b) => b.w - a.w)[0])?.id ?? (prefer.length ? undefined : props[0]?.id);
    };
    for (let w = r.w0; w <= r.w1; w++) {
      const rule = VERB_CUES[t[w]]; if (!rule) continue;
      // "the rain came", "her form went": the subject is a thing, not a person - no character action
      const isPerson = (x: string) => names.some(n => n.toLowerCase() === x) || !!ROLE_NOUNS[x] || PRONOUN.test(x);
      if (w >= 2 && /^(the|a|an|her|his|their|its|my|your|our)$/.test(t[w - 2]) && !isPerson(t[w - 1])) {note(id, `"${s.words[w - 2]} ${s.words[w - 1]} ${s.words[w]}": the subject is not a character - no action`); continue;}
      const negated = t.slice(Math.max(0, w - 2), w).some(x => NEG.test(x));
      const actor = explainer ? 'noa' : roleBefore(w);
      const start = fracOf(w), end = r2(Math.max(start + .35, Math.min(1, start + .55)));
      let verb = rule.verb, kind = rule.kind;
      if (negated && (kind === 'give' || kind === 'offer')) {verb = 'refuse'; kind = 'other';}
      else if (negated) {verb = 'hesitate'; kind = 'self';}
      const a: any = {actor, verb, start: Math.min(start, .8), end};
      if (kind === 'give' || kind === 'offer') {
        const to = other(actor);
        let pid = nearProp(w, ['envelope', 'money', 'permit_form']) ?? (verb === 'hand-over' && !explainer ? wantProp('money', w) : null);
        if (!to) {note(id, `${s.words[w]}: nobody to give to - shown as a look`); a.verb = 'look'; actions.push(a); continue;}
        a.to = to;
        if (pid) {
          a.target = pid;
          const p = props.find(x => x.id === pid)!;
          if (p.holder !== actor) {(p as any)._changes = true; p.holder = actor;}
          if (verb === 'hand-over') {a.effect = {prop: pid, holder: to}; holder.set(pid, to);}
          else holder.set(pid, actor);
        } else if (verb === 'hand-over') {a.verb = 'offer';}
      } else if (kind === 'prop') {
        const pid = nearProp(w);
        if (pid) {
          a.target = pid;
          if (verb === 'place') {a.effect = {prop: pid, holder: null}; holder.set(pid, null);}
          if (verb === 'pick-up') {a.effect = {prop: pid, holder: actor}; holder.set(pid, actor);}
        } else if (NEEDS_PROP.has(verb)) {note(id, `"${s.words[w]}" has no drawable object here - shown as a look`); a.verb = 'look'; const o = other(actor); if (o) a.target = o;}
      } else if (kind === 'other') {const o = other(actor); if (o) a.target = o;}
      actions.push(a);
    }
    for (const p of props) {holder.has(p.id) || holder.set(p.id, p.holder);}
    // emotion of the beat
    const emo = t.map(w => EMOTION_CUES[w]).find(Boolean) ?? (s.flags.question ? 'curious' : s.negations.length ? 'worried' : 'neutral');
    const main = actions[0]?.actor ?? roles[0];
    if (!actions.length) {
      const quiet = ['look-up', 'turn', 'shrug', 'hesitate'][k % 4];
      const verb = explainer ? (k % 2 ? 'point' : 'shrug') : emo === 'sad' ? 'slump' : emo === 'shocked' ? 'shock' : emo === 'happy' || emo === 'hopeful' ? 'smile' : emo === 'fear' || emo === 'worried' ? 'hesitate' : other(main) ? 'look' : quiet;
      actions.push({actor: main, verb, start: .1, end: .7, ...(verb === 'look' ? {target: other(main)} : {})});
      note(id, `no action words: "${verb}" from the beat (${emo})`);
    }
    // holders that are not in the shot: bring them in (same scene) or record the off-screen change
    for (const p of props) {
      if (p.holder && !roles.includes(p.holder)) {
        if (roles.length < 3 && cast.some(c => c.role === p.holder)) roles.push(p.holder); else {p.holder = null; (p as any)._changes = true;}
      }
    }
    const changes = props.filter(p => (p as any)._changes).map(p => p.id);
    props.forEach(p => delete (p as any)._changes);
    // camera
    const propAction = actions.find(a => a.target && props.some(p => p.id === a.target));
    const moveAction = actions.find(a => ['walk', 'run', 'wade'].includes(a.verb));
    let size = k === 0 ? 'MS' : explainer ? (variant % 2 ? 'MS' : 'MCU') : L.newRun ? 'WS' : moveAction ? 'WS' : propAction && variant % 2 === 0 ? 'INSERT' : propAction ? 'MS' : ['sad', 'shocked', 'fear'].includes(emo) ? 'CU' : 'MCU';
    if (size === prevSize) size = SIZES[(SIZES.indexOf(size) + 1) % SIZES.length] ?? 'MS';
    const textProp = props.find(p => p.state && (p.id === 'signboard_blank' || p.id === 'billboard'));
    if (textProp && k > 0) size = 'MS';                   // a sentence about what a sign says frames the sign
    const subject = textProp && k > 0 ? textProp.id : size === 'INSERT' && propAction ? propAction.target : main;
    const angle = size === 'INSERT' ? 'high' : ['sad', 'fear'].includes(emo) ? 'high' : ['angry', 'determined'].includes(emo) || /clerk|candidate|contractor/.test(main) ? 'low' : 'eye';
    const move = k === 0 ? 'push-in' : moveAction ? 'track' : size === 'WS' ? 'pull-out' : size === 'CU' || size === 'INSERT' ? 'push-in' : variant % 3 === 2 ? 'track' : 'static';
    variant++; prevSize = size;
    // meaning
    const negs = s.negations.filter(n => n.kind !== 'absence-of-bad');
    const claim = s.claimHint === 'hypothetical?' ? 'hypothetical' : ['factual', 'fiction', 'hypothetical', 'concept', 'question', 'cta', 'statement'].includes(s.claimHint) ? s.claimHint : 'statement';
    const meaning: any = {summary: `${s.words.slice(r.w0, r.w1 + 1).join(' ')}`.slice(0, 110), claim, polarity: s.flags.question ? 'question' : negs.length ? 'negative' : ['happy', 'hopeful'].includes(emo) ? 'positive' : 'neutral'};
    if (negs.length) meaning.negationHandling = `shown as an absence: ${main} ${actions[0].verb === 'refuse' ? 'refuses' : 'reacts'}; "${negs.map(n => `${n.cue} ${n.scope}`).join('; ')}" is never shown happening`;
    if (s.mustQualify) meaning.qualifier = s.mustQualify;
    if (s.flags.factual || claim === 'factual') meaning.sourceNeeded = true;
    // overlay: introduce a named fictional character once; label factual numbers with a source note
    let overlay: any;
    const named = names.find(n => !introduced.has(n) && s.words.slice(r.w0, r.w1 + 1).some(w => bare(w) === n));
    if (named && !explainer && k > 0) {introduced.add(named); overlay = {text: `${named.toUpperCase()} (fictional)`, style: 'label'};}
    else if (named) introduced.add(named);
    if (!overlay && meaning.sourceNeeded) {const num = s.words.slice(r.w0, r.w1 + 1).filter(w => /\d|billion|million|thousand|hundred|percent/i.test(w)).join(' '); if (num) overlay = {text: `${num.replace(/[.,?!]+$/, '').toUpperCase()} (source)`, style: 'label'};}
    const lighting = L.weather !== 'clear' ? 'storm' : L.timeOfDay === 'night' ? 'dramatic' : L.timeOfDay === 'dusk' ? 'cool' : ['sad', 'fear', 'worried'].includes(emo) ? 'cool' : ['happy', 'hopeful'].includes(emo) ? 'warm' : 'neutral';
    const prevSame = [...shots].reverse().find(x => x.location.id === L.id);
    const jump = k > 0 && L.newRun && (L.jumpCue || (prevSame && (prevSame.location.timeOfDay !== L.timeOfDay || prevSame.location.weather !== L.weather)));
    const shot: any = {
      id, anchor: {sentence: r.si, word: r.w0},
      purpose: k === 0 ? 'hook' : explainer ? (s.flags.cta ? 'cta' : 'reflection') : s.flags.factual ? 'evidence' : negs.length || /\b(but|until|then)\b/i.test(s.text) ? 'turn' : k > ranges.length * .7 ? 'consequence' : 'setup',
      beat: {emotion: emo, intensity: r2(.5 + (negs.length ? .15 : 0) + (s.flags.question ? .1 : 0) + (k === 0 ? .15 : 0))},
      meaning,
      location: {id: L.id, layout: L.layout, timeOfDay: L.timeOfDay, weather: L.weather, reason: explainer ? 'the narration speaks to the viewer here' : `narration cue in sentence ${r.si} ("${s.text.slice(0, 40)}...")`},
      cast: roles.map((role, i) => ({role, position: explainer ? 'center' : ['left', 'right', 'center'][i] as string})),
      props, actions,
      camera: {size, angle, move, subject, screenPos: 'center'},
      lighting, sound: L.weather !== 'clear' ? [{id: 'rain', type: 'ambience'}] : [],
      transitionIn: k > 0 && L.newRun && jump ? 'fade' : 'cut',
      ...(overlay ? {overlay} : {}),
      ...(jump || changes.length ? {continuity: {...(jump ? {timeJump: true} : {}), ...(changes.length ? {changes} : {})}} : {}),
    };
    if (k === 0) {
      // hook: a visible non-idle action in the first 20% and a camera move
      if (!actions.some(a => a.start <= .2 && !['idle', 'talk', 'stand', 'listen', 'look', 'think'].includes(a.verb))) {
        const pid = props[0]?.id;
        actions.unshift(pid && !explainer ? {actor: main, verb: 'inspect', target: pid, start: 0, end: .4} : {actor: main, verb: explainer ? 'point' : 'turn', start: 0, end: .4});
        note(id, `hook: added an opening "${actions[0].verb}" so something moves in the first second`);
      }
      shot.hook = {event: `${cap(main)} ${actions[0].verb}s as the first line lands`, why: s.flags.question ? 'opens on the story question with motion and a push-in' : 'opens on motion and a push-in under the first line'};
    }
    shots.push(shot);
  });
  const usedLocs = [...new Set(shots.map(s => `${s.location.id}/${s.location.layout}`))];
  const plan = {
    schemaVersion: '5.0-m1', storyId,
    planner: {provider: 'rule-based', model: 'm7-auto-planner', notes: 'Generated automatically from the narration text (M7 rule-based planner; no hand-written storyboard).'},
    logline: S[0].text.length >= 10 ? S[0].text : `${S[0].text} - an automatically planned story`,
    cast: cast.filter(c => shots.some(s => s.cast.some((x: any) => x.role === c.role))),
    locations: usedLocs.map(k => {const L = [...LOCATION_CUES, EXPLAINER].find(x => x.key === k)!; return {id: L.id, layout: L.layout, description: L.describe};}),
    shots,
  };
  return {plan, decisions, errors, names};
}

/** Fix what the M1 validator reports (bounded): repeated pictures get a different camera, too-short shots merge. */
export function repairPlan(plan: any, errors: {code: string; shot: string | null; msg: string}[], decisions: Decision[]): boolean {
  let changed = false;
  for (const e of errors) {
    const i = plan.shots.findIndex((s: any) => s.id === e.shot);
    if (i < 0) continue;
    const sh = plan.shots[i];
    if (e.code === 'repeat-meaning' || e.code === 'repeat') {
      const angles = ['eye', 'low', 'high'];
      sh.camera.angle = angles[(angles.indexOf(sh.camera.angle) + 1) % 3];
      if (e.code === 'repeat-meaning' && sh.camera.size !== 'INSERT') sh.camera.size = SIZES[(SIZES.indexOf(sh.camera.size) + 1) % SIZES.length];
      decisions.push({level: 'info', at: sh.id, text: `validator: ${e.msg} -> camera ${sh.camera.size}/${sh.camera.angle}`}); changed = true;
    } else if (e.code === 'too-short' && i > 0 && plan.shots[i].anchor.word > 0) {
      plan.shots.splice(i, 1); decisions.push({level: 'info', at: sh.id, text: `validator: ${e.msg} -> merged into the previous shot`}); changed = true;
    } else if (e.code === 'negation-polarity') {sh.meaning.polarity = 'negative'; changed = true;}
    else if (e.code === 'claim-fiction') {sh.meaning.claim = 'fiction'; changed = true;}
    else if (e.code === 'claim-hypothetical') {sh.meaning.claim = 'hypothetical'; changed = true;}
  }
  return changed;
}
