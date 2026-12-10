// V5.1 automatic camera selection (pure, deterministic, RULE-BASED - not a learned model).
// Reads only what the existing storyboard already says about each shot (purpose/beat, subject, actions, emotion,
// location run, duration, framing size, overlay, narration sentence) and scores every camera family. The story
// preferences (hook -> controlled dolly-in, establishing -> pan / crane, walking -> truck, object reveal -> tilt / pan,
// emotional realisation -> slow dolly / arc, loneliness -> dolly-out, ending -> crane or hold) are score bonuses, not
// fixed mappings. Penalties: repeating the previous move, moving on every shot, hand-object interactions, readable
// signs, short shots, tight framings, several characters (screen-direction risk). Ties break in a fixed order.
// The selected move is only a request: plan51 checks it on every frame with the renderer's camera and reduces the
// intensity or falls back to a hold when it is unsafe.
import {FAMILIES, LIMITS} from './camera51.ts';
import type {CamMove, Family, Subject} from './camera51.ts';
import {bakeRun, runAt} from './sceneState51.ts';
import type {Story51} from './sceneState51.ts';

export type Features = {hook: boolean; establishing: boolean; walking: boolean; walkDir: 1 | -1; reveal: boolean; revealFrom?: Subject; signText: boolean; tallSign: boolean;
  emotional: boolean; lonely: boolean; ending: boolean; handObject: boolean; seconds: number; size: string; explainer: boolean; actors: number; emotion: string; intensity: number;
  hopeful: boolean; sad: boolean; prevSubject?: Subject; planMove: string};
export type Candidate = {family: Family; score: number; why: string[]};
export type Selection = {shot: string; features: Features; candidates: Candidate[]; move: CamMove};
export type Override = {family: Family; intensity?: number};

const LONELY = /\b(alone|lonely|loneliness|nobody|no one|empty|isolated|by (her|him|them)sel(f|ves)|left behind|on (her|his|their) own|silence|silent)\b/i;
const HAND = new Set(['grab', 'give', 'hand-over', 'pick-up', 'take', 'place', 'put', 'count-money', 'serve-food', 'stamp', 'offer', 'flip', 'turn-object', 'tap']);
const REVEAL = new Set(['inspect', 'look-up', 'pick-up', 'flip', 'turn-object', 'point', 'watch']);
const WALK = new Set(['walk', 'run', 'wade']);
const SIGNS = /^(signboard|billboard|wall_calendar|sign)/;
const PLAN_HINT: Record<string, Family> = {'push-in': 'dolly-in', 'pull-out': 'dolly-out', track: 'truck', orbit: 'arc', pan: 'pan', tilt: 'tilt', reveal: 'crane', static: 'hold'};
const ORDER: Family[] = ['hold', ...FAMILIES];

type AnyShot = Story51['shots'][number] & {purpose?: string; anchor?: {sentence: number}; actions?: {actor: string; verb: string; target?: string}[]; beat: {emotion: string; intensity?: number}};

export function features(story: Story51 & {sentences?: {text: string}[]}, i: number): Features {
  const S = story.shots as AnyShot[], sh = S[i], prev = S[i - 1];
  const run = runAt(story, sh.startFrame), prevRun = prev ? runAt(story, prev.startFrame) : null;
  const acts = sh.actions ?? [], verbs = acts.map(a => a.verb);
  const text = story.sentences?.[sh.anchor?.sentence ?? -1]?.text ?? '';
  const emotion = sh.beat?.emotion ?? 'neutral', intensity = sh.beat?.intensity ?? .5;
  const subj = sh.camera.subject, subjIsProp = !!sh.props?.some(p => p.id === subj);
  const b = bakeRun(story, run);
  // walking direction: the walking actor's root x displacement over the shot
  let walkDir: 1 | -1 = 1;
  const walker = acts.find(a => WALK.has(a.verb))?.actor;
  if (walker && b.roots?.[walker]) {const R = b.roots[walker], x0 = R[Math.min(sh.startFrame, R.length - 1)]?.[0] ?? 0, x1 = R[Math.min(sh.endFrame - 1, R.length - 1)]?.[0] ?? 0; walkDir = x1 - x0 < -.02 ? -1 : 1;}
  const actor = acts[0]?.actor ?? sh.cast?.[0]?.role;
  const sign = SIGNS.test(subj);
  const reveal = subjIsProp || sign || verbs.some(v => REVEAL.has(v));
  const handObject = acts.some(a => HAND.has(a.verb) && !!a.target);
  const actors = Object.keys(b.actors).filter(id => {const p = b.actors[id].present; return !p || (p[0] < sh.endFrame && p[1] > sh.startFrame);}).length;
  return {
    hook: i === 0 || sh.purpose === 'hook',
    establishing: i > 0 && (!prevRun || prevRun.key !== run.key) || ['WS', 'EWS'].includes(sh.camera.size) && i === 0,
    walking: verbs.some(v => WALK.has(v)), walkDir,
    reveal, revealFrom: subjIsProp && actor && b.actors[actor] ? `head:${actor}` : undefined,
    signText: sign || !!sh.overlay, tallSign: sign && /billboard|sign/.test(subj),
    emotional: ['sad', 'shocked', 'fear', 'worried', 'hopeful', 'determined'].includes(emotion) && (sh.purpose === 'turn' || sh.purpose === 'consequence' || intensity >= .65),
    lonely: LONELY.test(text) || (emotion === 'sad' && actors <= 1),
    ending: i === S.length - 1,
    handObject, seconds: (sh.endFrame - sh.startFrame) / (story.fps || 30), size: sh.camera.size,
    explainer: sh.location.id === 'mind_space', actors, emotion, intensity,
    hopeful: ['hopeful', 'happy', 'determined'].includes(emotion), sad: ['sad', 'worried', 'fear'].includes(emotion),
    prevSubject: prev && prevRun?.key === run.key ? run.subjects[prev.id] : undefined,
    planMove: sh.camera.move,
  };
}

/** Score every family for one shot. history = families chosen for the previous shots (most recent last). */
export function score(F: Features, history: Family[]): Candidate[] {
  const out: Candidate[] = [];
  const last = history[history.length - 1], recent = history.slice(-3);
  const movedTwice = history.length >= 2 && history.slice(-2).every(f => f !== 'hold');
  for (const fam of ORDER) {
    let s = fam === 'hold' ? .30 : .08; const why: string[] = [];
    const bonus = (cond: boolean, k: number, w: string) => {if (cond) {s += k; why.push(`${k > 0 ? '+' : ''}${k.toFixed(2)} ${w}`);}};
    switch (fam) {
      case 'hold': bonus(F.handObject, .35, 'protects a hand-object interaction'); bonus(F.seconds < 2, .2, 'short shot'); bonus(F.ending, .3, 'ending'); bonus(movedTwice, .15, 'previous two shots moved'); bonus(F.signText && !F.reveal, .1, 'readable text on screen'); break;
      case 'dolly-in': bonus(F.hook, .7, 'hook: controlled dolly-in'); bonus(F.emotional, .4, 'emotional beat: slow dolly-in'); bonus(F.reveal && !F.handObject, .1, 'draws attention to the subject'); break;
      case 'dolly-out': bonus(F.lonely, .75, 'loneliness: dolly-out isolates the character'); bonus(F.ending, .3, 'ending: pull away'); bonus(F.sad && !F.lonely, .15, 'sad beat'); break;
      case 'truck': bonus(F.walking, .8, 'walking: truck with the movement'); break;
      case 'pan': bonus(F.establishing, .5, 'establishing a new location'); bonus(F.reveal && !!F.prevSubject, .3, 'reveal from the previous subject'); break;
      case 'tilt': bonus(F.reveal, .5, 'object / sign reveal'); bonus(F.tallSign, .15, 'tall sign'); break;
      case 'pedestal': bonus(F.hopeful, .3, 'rising beat'); bonus(F.tallSign, .15, 'sign at height'); break;
      case 'arc': bonus(F.emotional && F.actors <= 1, .45, 'emotional realisation: slow bounded arc'); break;
      case 'crane': bonus(F.establishing && !F.explainer, .4, 'establishing: crane'); bonus(F.ending, .5, 'ending: crane up'); break;
    }
    if (PLAN_HINT[F.planMove] === fam) bonus(true, .1, `storyboard asked for "${F.planMove}"`);
    if (fam !== 'hold') {
      bonus(fam === last, -.4, 'same move as the previous shot');
      const rep = recent.filter(f => f === fam).length - (fam === last ? 1 : 0); bonus(rep > 0, -.15 * rep, 'used in the last 3 shots');
      bonus(movedTwice, -.12, 'let the camera breathe after two moves');
      bonus(F.handObject && ['truck', 'arc', 'crane', 'pan', 'pedestal'].includes(fam), -.4, 'would disturb a hand-object interaction');
      bonus(F.handObject && ['dolly-in', 'dolly-out', 'tilt'].includes(fam), -.12, 'hand-object interaction');
      bonus(F.signText && fam === 'arc', -.25, 'readable sign: arc foreshortens it');
      bonus(F.seconds < 1.6, -.35, 'short shot');
      bonus(['CU', 'INSERT'].includes(F.size) && ['arc', 'crane', 'truck', 'pedestal'].includes(fam), -.3, `tight ${F.size} framing`);
      bonus(F.explainer && ['arc', 'crane', 'truck'].includes(fam), -.2, 'explainer shot');
      bonus(F.actors >= 2 && fam === 'arc', -.2, 'several characters: screen-direction risk');
      if (F.seconds < LIMITS.minSeconds) {s = -9; why.push(`infeasible: shot shorter than ${LIMITS.minSeconds} s`);}
    }
    out.push({family: fam, score: +s.toFixed(3), why});
  }
  return out.sort((a, b) => b.score - a.score || ORDER.indexOf(a.family) - ORDER.indexOf(b.family));
}

/** Direction, intensity, timing window and start point of a family for a shot. */
export function shape(fam: Family, F: Features, history: CamMove[], intensityScale = 1): Omit<CamMove, 'source' | 'reasons'> {
  let I = Math.max(.4, Math.min(1, .6 + .6 * (F.intensity - .5)));
  if (F.hook && fam === 'dolly-in') I = 1;
  if (F.handObject) I *= .6;
  if (F.seconds < 2) I *= .75;
  I = +Math.min(LIMITS.maxIntensity, I * intensityScale).toFixed(3);
  const lastSame = [...history].reverse().find(m => m.family === fam);
  let dir: 1 | -1 = 1, from: Subject | undefined, reveal = false, window: [number, number] = [0, 1];
  switch (fam) {
    case 'truck': dir = F.walking ? F.walkDir : (lastSame?.dir ?? 1); break;              // follow the screen direction of the walk
    case 'arc': dir = lastSame?.dir ?? 1; break;                                           // consistent side: never crosses the line
    case 'pan': if (F.prevSubject) from = F.prevSubject; else dir = -1; window = [0, .8]; break; // lands on the subject and settles
    case 'tilt': if (F.revealFrom) from = F.revealFrom; else dir = F.tallSign ? -1 : 1; window = [0, .8]; break; // start below a sign / on the face above an object
    case 'pedestal': dir = F.sad ? -1 : 1; break;
    case 'crane': dir = F.ending ? 1 : -1; window = F.ending ? [.1, 1] : [0, .85]; break;   // ending rises away; establishing descends in
    case 'dolly-in': window = F.hook ? [0, .9] : [0, 1]; break;
  }
  return {family: fam, dir, intensity: I, window, ...(from ? {from} : {}), ...(reveal ? {reveal} : {})};
}

export type SelectOptions = {mode?: 'auto' | 'legacy' | 'hold'; overrides?: Record<string, Override>; intensityScale?: number};
/** Select a camera move for every shot (deterministic). */
export function selectCameras(story: Story51 & {sentences?: {text: string}[]}, opt: SelectOptions = {}): Selection[] {
  const out: Selection[] = [], hist: CamMove[] = [];
  story.shots.forEach((sh, i) => {
    const F = features(story, i);
    const cands = score(F, hist.map(m => m.family));
    let move: CamMove;
    const ov = opt.overrides?.[sh.id];
    if (opt.mode === 'legacy') move = {family: 'legacy', dir: 1, intensity: 1, window: [0, 1], source: 'legacy', reasons: [`V5 camera (storyboard move "${sh.camera.move}")`]};
    else if (ov) {
      const base = shape(ov.family, F, hist, opt.intensityScale ?? 1);
      move = {...base, intensity: ov.intensity ?? base.intensity, source: 'override', reasons: [`explicit override ${ov.family}${ov.intensity !== undefined ? '@' + ov.intensity : ''}`], requested: {family: ov.family, intensity: ov.intensity ?? base.intensity}};
    } else if (opt.mode === 'hold') move = {...shape('hold', F, hist), source: 'auto', reasons: ['all-hold mode']};
    else {
      const top = cands[0];
      move = {...shape(top.family, F, hist, opt.intensityScale ?? 1), source: 'auto', reasons: [`score ${top.score}: ${top.why.join('; ') || 'base preference'}`]};
      move.requested = {family: move.family, intensity: move.intensity};
    }
    hist.push(move);
    out.push({shot: sh.id, features: F, candidates: cands, move});
  });
  return out;
}

/** Parse "--camera=..." : auto | legacy | hold | "P01:dolly-in@0.8,P03:hold" (overrides on top of auto). */
export function parseCameraArg(arg: string | undefined, shotIds: string[]): {mode: 'auto' | 'legacy' | 'hold'; overrides: Record<string, Override>; errors: string[]} {
  const res = {mode: 'auto' as 'auto' | 'legacy' | 'hold', overrides: {} as Record<string, Override>, errors: [] as string[]};
  if (!arg || arg === 'auto') return res;
  if (arg === 'legacy' || arg === 'hold') {res.mode = arg; return res;}
  for (const part of arg.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^([A-Za-z0-9_-]+):([a-z-]+)(?:@([\d.]+))?$/);
    if (!m) {res.errors.push(`bad camera override "${part}" (expected SHOT:family[@intensity])`); continue;}
    const [, id, fam, k] = m;
    if (!shotIds.includes(id)) {res.errors.push(`unknown shot "${id}" (shots: ${shotIds.join(', ')})`); continue;}
    if (!(ORDER as string[]).includes(fam)) {res.errors.push(`unknown camera family "${fam}" (use ${ORDER.join(', ')})`); continue;}
    const I = k === undefined ? undefined : Number(k);
    if (I !== undefined && !(I >= 0 && I <= LIMITS.maxIntensity)) {res.errors.push(`intensity ${k} for ${id} must be 0-${LIMITS.maxIntensity}`); continue;}
    res.overrides[id] = {family: fam as Family, ...(I !== undefined ? {intensity: I} : {})};
  }
  return res;
}
