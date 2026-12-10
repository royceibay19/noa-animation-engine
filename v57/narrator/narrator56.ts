// V5.6 visible narrator: Noa is on screen whenever the narration plays.
//  - "actor":  Noa is already a story actor in the shot (explainer / CTA space): that actor speaks the narration
//              (lip sync from the narration word timestamps) - never a second Noa.
//  - "world":  a world-space Noa stands in the set, beside or in front of the action, placed per shot against the
//              FINAL QC camera of that shot (every frame, including camera moves and caption punches), so the action
//              keeps its V5.5 framing. He stands still (no foot sliding), breathes, blinks, lip-syncs, looks at the
//              action while it happens and otherwise addresses the audience, with at most one restrained gesture.
//  - "inset":  when no world position passes every check, a small round narrator inset in a free corner (per shot,
//              never a permanent overlay).
// A placement is accepted only if the full V5.5 framing QC (frameViolations) of the shot shows no problem involving
// him and no problem the shot did not already have without him. Supporting actors never get the narration words.
import {frameState51} from '../rig/sceneState56.ts';
import {frameViolations, occluders, segmentHits} from '../qc/framing56.ts';
import type {Violation, Band, Box} from '../qc/framing56.ts';
import {project, visibleHeight, ASPECT} from '../../m6/rig/camera.ts';
import type {V3, Cam} from '../../m6/rig/camera.ts';
import {bandsAtVideo52} from '../../v52/qc/bands52.ts';
import {runLayout, groundAt} from '../../v55/rig/ground55.ts';
import {animalAt, animalPresent} from '../../v55/animals/state.ts';
import {poseAt, propWorld} from '../../v55/rig/performer55.ts';

export const NARR = 'narr-';
export const isNarr = (id: string) => id.startsWith('narr');
const S = .8;                                   // Noa: world scale .8 x drawing height 1 (as staged by M4 / V5.5)
const HEAD_Y = 1.55 * S, FACE_R = .4 * S, BODY_W = .26 * S, TOP_Y = HEAD_Y + FACE_R;
export const R_MIN = .042, R_MAX = .15;         // readable face radius (fraction of screen height)
const R_TARGET: Record<string, number> = {WS: .062, LS: .058, MS: .075, MCU: .085, CU: .09, ECU: .09, INSERT: .08};
export type Corner = 'top-right' | 'top-left' | 'mid-right' | 'mid-left';
export const INSET: Record<Corner, {x: number; y: number}> = {'top-right': {x: .835, y: .255}, 'top-left': {x: .165, y: .255}, 'mid-right': {x: .835, y: .475}, 'mid-left': {x: .165, y: .475}};
export const INSET_R = .072;                    // inset circle radius, fraction of screen height (about 276 px wide)
type Any = any;   // eslint-disable-line @typescript-eslint/no-explicit-any
export type NarrShot = {shot: string; mode: 'world' | 'actor' | 'inset'; camera?: string; at?: V3; side?: 'left' | 'right'; r?: [number, number]; corner?: Corner; why: string; tried: number; gestures: string[]};
export type Narrator56 = {version: 1; narrated: [number, number]; shots: NarrShot[]; inset: {actor: Any | null; segments: {from: number; to: number; corner: Corner; shot: string}[]}};

const hashOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991;
const EXPRESSION: Record<string, string> = {happy: 'hopeful', hopeful: 'hopeful', joy: 'hopeful', relieved: 'hopeful', sad: 'sad', worried: 'sad', fear: 'sad', tense: 'curious',
  angry: 'determined', determined: 'determined', shocked: 'curious', surprise: 'curious', curious: 'curious', neutral: 'neutral'};

/** First narrated story frame .. narration end (inclusive range of frames Noa must be visible in). */
export function narratedRange(story: Any): [number, number] {
  const w = story.words ?? [];
  return [w.length ? Math.max(0, Math.floor(w[0].start * 30)) : 0, Math.min(story.durationInFrames - 1, story.narration?.endFrame ?? story.durationInFrames - 1)];
}
export function zoomAt(hook: Any, f: number): number {
  if (!hook) return 1;
  const F = f + hook.offset;
  return 1 + (hook.punches ?? []).reduce((z: number, p: Any) => z + (F >= p.f && F < p.f + 10 ? p.strength * (1 - (F - p.f) / 10) : 0), 0);
}
export const bandsAt = (story: Any, hook: Any, f: number): Band[] => hook ? bandsAtVideo52(hook, story.words, f + hook.offset, story.lang ?? 'en') : [];

/** The story without any V5.6 narrator (before re-planning a camera, or to compare). */
export function stripNarrator(story: Any): Any {
  if (!story.narrator56) return story;
  const runs = story.runs.map((r: Any) => {
    if (r.narr56 === undefined) return r;
    const {narr56: _n, ...rest} = r;
    return {...rest, scene: {...r.scene, actors: r.scene.actors.filter((a: Any) => !isNarr(a.id)).map((a: Any) => a.character === 'noa' && a.words56 ? (() => {const {words: _w, words56: _x, ...b} = a; return b;})() : a)}};
  });
  const {narrator56: _x, ...rest} = story;
  return {...rest, runs};
}

// ---------------------------------------------------------------- per-frame geometry of the un-narrated shot
type Rect = {x0: number; x1: number; y0: number; y1: number; depth: number; name: string; face?: boolean};
type FrameGeo = {f: number; cam: Cam; zoom: number; bands: Band[]; rects: Rect[]; roots: {id: string; x: number; z: number; r: number}[]; boxes: Box[]; subject: {x: number; y: number}; subjectDepth: number};
const rectOf = (cam: Cam, zoom: number, x: number, z: number, y0: number, y1: number, halfW: number, name: string, face = false): Rect | null => {
  const top = project(cam, [x, y1, z], zoom), bot = project(cam, [x, y0, z], zoom);
  if (top.depth <= .05) return null;
  const hw = halfW / (visibleHeight(cam, top.depth, zoom) * ASPECT);
  return {x0: top.x - hw, x1: top.x + hw, y0: top.y, y1: bot.y, depth: top.depth, name, face};
};
const overlap = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const area = (a: Rect) => Math.max(1e-9, (a.x1 - a.x0) * (a.y1 - a.y0));

function frameGeo(story: Any, hook: Any, shot: Any, f: number): FrameGeo {
  const st = frameState51(story, f, story.corrections?.[shot.id] ?? {});
  const cam = st.cam, zoom = zoomAt(hook, f), rects: Rect[] = [], roots: FrameGeo['roots'] = [];
  for (const id of st.ids) {
    if (isNarr(id)) continue;
    const a = st.b.actors[id] as Any, r = st.poses[id].root, s = a.scale * a.height, k = a.headScale ?? 1;
    roots.push({id, x: r[0], z: r[2], r: .24 * s * (a.torso53 ?? 1) + .12});
    const hy = r[1] + 1.55 * s, R = .4 * s * k;
    if (id.startsWith('extra')) {   // background people: not protected by the V5.4 QC; the narrator only avoids hiding their face (soft)
      const ef = rectOf(cam, zoom, r[0], r[2], hy - R, hy + R, R, `extra ${id}`, true); if (ef) rects.push(ef);
      continue;
    }
    const face = rectOf(cam, zoom, r[0], r[2], hy - R * 1.05, hy + R * 1.05, R * 1.05, id, true); if (face) rects.push(face);
    const body = rectOf(cam, zoom, r[0], r[2], r[1], hy - R, .26 * s, id); if (body) rects.push(body);
  }
  const run = st.run as Any;
  for (const t of run.animals ?? []) {
    if (!animalPresent(t, f)) continue;
    const {b, p} = animalAt(story, run, t, f, (id: string) => st.poses[id] ?? poseAt(st.b, id, f));
    const h = b.sp.height * b.size;
    const rc = rectOf(cam, zoom, p.root[0], p.root[2], p.root[1], p.root[1] + h, Math.max(.2, h * .7), `animal ${t.id}`); if (rc) rects.push(rc);
    roots.push({id: t.id, x: p.root[0], z: p.root[2], r: Math.max(.3, h * .6)});
  }
  for (const v of run.visuals ?? []) {
    const pos = propWorld(st.b, v.id, f, (id: string) => st.poses[id] ?? poseAt(st.b, id, f)).pos;
    const big = ({billboard: [1.6, 1.65], signboard: [.5, .58], wall_calendar: [.25, .62], standing_mirror: [.25, 1.65], survey_stakes: [.5, .6]} as Record<string, [number, number]>)[v.visual];
    const rc = big ? rectOf(cam, zoom, pos[0], pos[2], pos[1] - (v.visual === 'standing_mirror' || v.visual === 'survey_stakes' ? 0 : big[1] / 2), pos[1] + (v.visual === 'standing_mirror' || v.visual === 'survey_stakes' ? big[1] : big[1] / 2), big[0], `prop ${v.id}`)
      : rectOf(cam, zoom, pos[0], pos[2], pos[1] - .08, pos[1] + .22, .17, `prop ${v.id}`);
    if (rc) rects.push(rc);
  }
  const sp = project(cam, st.subject, zoom);
  return {f, cam, zoom, bands: [], rects, roots, boxes: occluders(story, f, 0), subject: {x: sp.x, y: sp.y}, subjectDepth: sp.depth};
}

// ---------------------------------------------------------------- candidates
type Cand = {at: V3; side: 'left' | 'right'; sx: number; rTarget: number};
function candidates(story: Any, shot: Any, geoMid: FrameGeo, run: Any): Cand[] {
  const cam = geoMid.cam, fwd = [cam.look[0] - cam.pos[0], cam.look[2] - cam.pos[2]], L = Math.hypot(fwd[0], fwd[1]) || 1;
  const fx = fwd[0] / L, fz = fwd[1] / L, rx = -fz, rz = fx;   // camera right on the floor (screen +x)
  const tanV = Math.tan((cam.fov / geoMid.zoom) * Math.PI / 360), tanH = tanV * ASPECT;
  const layout = runLayout(story, run.key);
  const target = R_TARGET[shot.camera.size] ?? .07, out: Cand[] = [];
  // depths: by the readable face size for this shot size, and relative to the camera subject (beside it, or in the
  // foreground between the camera and the action)
  const subjD = Math.max(1.2, geoMid.subjectDepth);
  const depths = [...[target, target * 1.2, target * .85, target * 1.45, target * .7].map(rt => FACE_R / (rt * 2 * tanV)), ...[.5, .62, .75, .88, 1].map(k => subjD * k)]
    .filter(d => d >= 1.05 && FACE_R / (2 * d * tanV) >= R_MIN && FACE_R / (2 * d * tanV) <= R_MAX);
  for (const d of depths) {
    const rt = FACE_R / (2 * d * tanV);
    for (const sx of [.2, .8, .26, .74, .15, .85, .32, .68]) {
      const lat = (sx * 2 - 1) * d * tanH;
      const x = cam.pos[0] + fx * d + rx * lat, z = cam.pos[2] + fz * d + rz * lat;
      const g = layout ? groundAt(layout, x, z) : 0;
      out.push({at: [+x.toFixed(3), g, +z.toFixed(3)], side: sx < .5 ? 'left' : 'right', sx, rTarget: rt});
    }
  }
  return out;
}

/** Quick screen / world test of a standing narrator at `at` against one frame of the un-narrated shot. */
function quickProblems(c: Cand, g: FrameGeo): string[] {
  const out: string[] = [], [x, y0, z] = c.at;
  const head = project(g.cam, [x, y0 + HEAD_Y, z], g.zoom);
  if (head.depth < 1.0) return [`too close (${head.depth.toFixed(2)} m)`];
  const r = FACE_R / visibleHeight(g.cam, head.depth, g.zoom), hw = r / ASPECT * .9;
  if (r < R_MIN) out.push(`face too small (${r.toFixed(3)})`);
  if (r > R_MAX) out.push(`face too big (${r.toFixed(3)})`);
  if (head.x - hw < .02 || head.x + hw > .98 || head.y - r * 1.18 < .02) out.push('head not fully in frame');   // r x 1.18: Noa's hair tufts
  for (const b of g.bands) if (head.y - r * .9 < b.y1 && head.y + r * .9 > b.y0) out.push(`face under ${b.name}`);
  for (const q of g.roots) if (Math.hypot(q.x - x, q.z - z) < q.r + .2) out.push(`stands on ${q.id}`);
  const col: Box = {name: 'narrator', min: [x - .2, y0 + .05, z - .12], max: [x + .2, y0 + TOP_Y, z + .12]};
  const inBox = g.boxes.find(bx => bx.min[0] < col.max[0] && bx.max[0] > col.min[0] && bx.min[1] < col.max[1] && bx.max[1] > col.min[1] && bx.min[2] < col.max[2] && bx.max[2] > col.min[2]);
  if (inBox) out.push(`inside ${inBox.name}`);
  // line of sight from the lens to both eyes and the mouth (set geometry, furniture, vehicles)
  for (const p of [[x - FACE_R * .35, y0 + HEAD_Y + .02, z + .02], [x + FACE_R * .35, y0 + HEAD_Y + .02, z + .02], [x, y0 + HEAD_Y - FACE_R * .45, z + .02]] as V3[]) {
    const hit = g.boxes.find(bx => segmentHits(g.cam.pos as V3, p, bx)); if (hit) {out.push(`face hidden by ${hit.name}`); break;}
  }
  const me = rectOf(g.cam, g.zoom, x, z, y0, y0 + TOP_Y, BODY_W, 'narrator');
  if (!me) return [...out, 'behind camera'];
  const myFace = rectOf(g.cam, g.zoom, x, z, y0 + HEAD_Y - FACE_R, y0 + TOP_Y, FACE_R, 'narrator face')!;
  for (const o of g.rects) {
    const ov = overlap(me, o);
    if (!ov) continue;
    if (o.name.startsWith('extra')) {if (me.depth < o.depth && ov / area(o) > .4) out.push(`soft: covers ${o.name}`); continue;}
    // beside the action, never stacked with a story character (in front of or behind): at most 5% of either shape
    if (!o.name.startsWith('prop') && !o.name.startsWith('animal') && ov / Math.min(area(o), area(me)) > .05) {out.push(me.depth < o.depth ? `covers ${o.name}` : `stands behind ${o.name}`); continue;}
    if (me.depth < o.depth) {   // narrator in front: may not cover a face, a prop or an animal
      if (o.face || o.name.startsWith('prop') || o.name.startsWith('animal')) out.push(`covers ${o.name}`);
    } else if (overlap(myFace, o)) out.push(`face behind ${o.name}`);
  }
  if (g.subject.x > me.x0 && g.subject.x < me.x1 && g.subject.y > me.y0 && g.subject.y < me.y1 && me.depth < 99) out.push('covers the camera subject');
  return out;
}

// ---------------------------------------------------------------- narrator actor (performance plan)
function sentencesIn(story: Any, a: number, b: number): {s: number; text: string; start: number; end: number}[] {
  const by = new Map<number, {s: number; start: number; end: number}>();
  for (const w of story.words ?? []) {
    const f0 = w.start * 30, f1 = w.end * 30; if (f1 < a || f0 >= b) continue;
    const e = by.get(w.s) ?? {s: w.s, start: f0, end: f1}; e.start = Math.min(e.start, f0); e.end = Math.max(e.end, f1); by.set(w.s, e);
  }
  return [...by.values()].map(e => ({...e, text: story.sentences?.[e.s]?.text ?? ''}));
}
/** Restrained performance for one shot: expression from the beat, look at the action while it plays (world mode),
 *  at most ONE gesture: a short point at a character introduced in this shot, or a shrug at the end of a question;
 *  never the same gesture as the previous narrator shot, never within 1.5 s of the shot edges. */
export function performance(story: Any, shot: Any, mode: 'world' | 'inset', prevGesture: string | null, prevLook: string | null = null): {emotions: Any[]; actions: Any[]; gestures: string[]} {
  const a = shot.startFrame, b = shot.endFrame, len = b - a, emotions: Any[] = [{f: a, e: 'neutral'}], actions: Any[] = [], gestures: string[] = [];
  const ex = EXPRESSION[shot.beat?.emotion ?? 'neutral'] ?? 'neutral';
  if (ex !== 'neutral') emotions.push({f: a + 8, e: ex});
  const acting = (shot.actions ?? []).filter((x: Any) => x.actor && !isNarr(x.actor) && x.actor !== 'noa');
  // look at the action only for a real action (not idle / talk / hesitate beats), and not at the same actor as the
  // previous narrator shot unless the action is a new kind - otherwise he keeps addressing the audience
  const real = acting.find((x: Any) => !/^(idle|talk|hesitate|smile|shrug|turn|look|slump)$/.test(x.verb));
  const x0 = real ?? (acting[0] && acting[0].actor !== prevLook ? acting[0] : null);
  if (mode === 'world' && x0 && len >= 45) {
    const x = x0, s0 = Math.max(a + 10, Math.round(a + (x.start ?? 0) * len)), s1 = Math.min(b - 12, Math.round(a + (x.end ?? 1) * len), s0 + Math.min(75, Math.round(len * .5)));
    if (s1 - s0 >= 18) {actions.push({type: 'look', target: x.actor, start: s0, end: s1}); gestures.push(`looks at ${x.actor} (f${s0}-${s1})`);}
  }
  const sents = sentencesIn(story, a, b), margin = 45;
  const q = sents.find(s => /\?\s*$/.test(s.text) && s.end - 40 >= a + margin && s.end <= b - 8);
  const intro = mode === 'world' && (shot.cast ?? []).find((c: Any) => c.role !== 'noa' && !story.shots.some((o: Any) => o.startFrame < a && (o.cast ?? []).some((k: Any) => k.role === c.role)));
  if (intro && prevGesture !== 'point' && len >= 2 * margin + 30) {
    const s0 = a + margin, s1 = s0 + 32;
    actions.length = 0; actions.push({type: 'look', target: intro.role, start: s0 - 6, end: s1 + 20}, {type: 'point', target: intro.role, start: s0, end: s1});
    gestures.length = 0; gestures.push(`points at ${intro.role} (introduced in this shot, f${s0}-${s1})`);
  } else if (q && prevGesture !== 'shrug') {
    const s0 = Math.round(q.end - 40), s1 = Math.round(q.end + 4);
    if (!actions.some(x => x.start < s1 && x.end > s0)) {actions.push({type: 'react', kind: 'shrug', start: s0, end: s1}); gestures.push(`shrug at the question (f${s0}-${s1})`);}
  }
  actions.sort((x, y) => x.start - y.start);
  return {emotions, actions, gestures};
}
export function narratorActor(story: Any, shot: Any, run: Any, at: V3, perf: {emotions: Any[]; actions: Any[]}): Any {
  return {id: NARR + shot.id, character: 'noa', scale: .8, height: 1, seed: hashOf(story.id + shot.id), path: [{f: run.from, x: at[0], z: at[2]}],
    emotions: perf.emotions, actions: perf.actions, surface: run.scene.actors[0]?.surface ?? 'floor', present: [shot.startFrame, shot.endFrame],
    words: (story.words ?? []).map((w: Any) => ({text: w.text, start: w.start, end: w.end})), ...(at[1] > .01 ? {groundY: at[1]} : {})};
}
/** Story with narrator actors added to their runs (run.narr56 = placement signature, part of the bake cache key). */
export function withActors(story: Any, actors: Any[], extra: Any = {}): Any {
  const runs = story.runs.map((r: Any) => {
    const mine = actors.filter(a => a.present[0] >= r.from && a.present[0] < r.to);
    if (!mine.length) return r;
    const sig = mine.map(a => `${a.id}@${a.path[0].x},${a.path[0].z}:${a.actions.map((x: Any) => x.type + x.start).join('.')}`).join('|');
    return {...r, narr56: sig, scene: {...r.scene, actors: [...r.scene.actors, ...mine]}};
  });
  return {...story, runs, ...extra};
}

// ---------------------------------------------------------------- validation against the full framing QC
const keyOf = (v: Violation) => `${v.kind}|${v.actor ?? ''}|${v.band ?? ''}`;
function shotViolations(story: Any, hook: Any, shot: Any, step = 1): Map<number, Violation[]> {
  const out = new Map<number, Violation[]>();
  for (let f = shot.startFrame; f < shot.endFrame; f += step) out.set(f, frameViolations(story, f, story.corrections?.[shot.id] ?? {}, bandsAt(story, hook, f), zoomAt(hook, f)));
  return out;
}
/** New problems in `withN` vs `base` (per frame), and problems of the narrator himself. */
function introduced(base: Map<number, Violation[]>, withN: Map<number, Violation[]>): Violation[] {
  const out: Violation[] = [];
  for (const [f, vs] of withN) {
    const had = new Set((base.get(f) ?? []).map(keyOf));
    for (const v of vs) if ((v.actor && isNarr(v.actor)) || !had.has(keyOf(v)) || /narr/.test(v.detail)) out.push(v);
  }
  return out;
}

// ---------------------------------------------------------------- inset corner
function insetProblems(corner: Corner, shot: Any, geos: FrameGeo[]): string[] {
  const c = INSET[corner], rx = INSET_R / ASPECT, box: Rect = {x0: c.x - rx * 1.08, x1: c.x + rx * 1.08, y0: c.y - INSET_R * 1.08, y1: c.y + INSET_R * 1.08, depth: 0, name: 'inset'};
  const out = new Set<string>();
  if (shot.overlay?.style === 'label' && corner === 'top-left') out.add('plan label (top left)');
  if (shot.overlay?.style === 'kinetic-title' && corner.startsWith('top')) out.add('kinetic title (top)');
  for (const g of geos) {
    for (const b of g.bands) if (box.y0 < b.y1 && box.y1 > b.y0) out.add(b.name);
    for (const o of g.rects) if ((o.face || o.name.startsWith('prop') || o.name.startsWith('animal')) && overlap(box, o) > .15 * area(o)) out.add(o.name);
    if (g.subject.x > box.x0 && g.subject.x < box.x1 && g.subject.y > box.y0 && g.subject.y < box.y1) out.add('camera subject');
  }
  return [...out];
}

// ---------------------------------------------------------------- main
export type NarrateLog = (s: string) => void;
/** Places the narrator for every narrated shot of a QC-final story (corrections + camera51 set). */
export function narrate(storyIn: Any, hook: Any, log: NarrateLog = () => {}, opts: {maxValidate?: number} = {}): {story: Any; narrator: Narrator56} {
  const story = stripNarrator(storyIn), [n0, n1] = narratedRange(story), maxValidate = opts.maxValidate ?? 10;
  const shots: NarrShot[] = [], actors: Any[] = [], segments: Narrator56['inset']['segments'] = [];
  const setups: {run: string; size: string; subject: string; side: string}[] = [];
  let prevGesture: string | null = null, prevLook: string | null = null, prevSide: {run: string; side: string} | null = null;
  const words = (story.words ?? []).map((w: Any) => ({text: w.text, start: w.start, end: w.end}));
  // Noa as a story actor speaks the narration (only Noa; nobody else ever gets the words)
  const runs = story.runs.map((r: Any) => r.scene.actors.some((a: Any) => a.character === 'noa') ? {...r, narr56: 'noa-actor', scene: {...r.scene, actors: r.scene.actors.map((a: Any) => a.character === 'noa' ? {...a, words, words56: true} : a)}} : r);
  let base: Any = {...story, runs};
  for (const shot of base.shots) {
    if (shot.endFrame <= n0 || shot.startFrame > n1) continue;
    const run = base.runs.find((r: Any) => shot.startFrame >= r.from && shot.startFrame < r.to);
    if (run.scene.actors.some((a: Any) => a.character === 'noa' && (!a.present || (a.present[0] < shot.endFrame && a.present[1] > shot.startFrame)))) {
      shots.push({shot: shot.id, mode: 'actor', why: 'Noa is the story actor of this shot: he speaks the narration himself', tried: 0, gestures: []}); continue;
    }
    const frames: number[] = []; for (let f = shot.startFrame; f < shot.endFrame; f += 3) frames.push(f); if (frames.at(-1) !== shot.endFrame - 1) frames.push(shot.endFrame - 1);
    const corr0 = base.corrections?.[shot.id] ?? {}, baseV1 = shotViolations(base, hook, shot, 1), baseV2 = new Map([...baseV1].filter(([f]) => (f - shot.startFrame) % 2 === 0));
    const perfW = performance(base, shot, 'world', prevGesture, prevLook);
    // camera variants: the QC camera first; for MS / WS / LS a slight widening (pull back <= x1.3, truck <= .12 screen)
    const size = shot.camera.size, variants: {k: number; sx: number}[] = ['CU', 'ECU', 'INSERT'].includes(size) ? [] : size === 'MCU' ? [{k: 1, sx: 0}]
      : [{k: 1, sx: 0}, {k: 1.15, sx: 0}, {k: 1.15, sx: .12}, {k: 1.15, sx: -.12}, {k: 1.3, sx: 0}, {k: 1.3, sx: .12}, {k: 1.3, sx: -.12}];
    let chosen: Any = null, tried = 0, why = ['CU', 'ECU', 'INSERT'].includes(size) ? `${size}: the face fills the frame by design` : '', geos: (FrameGeo & {bands: Band[]})[] = [], quickWhy = '', feasibleN = 0, total = 0, camNote = '';
    const validate = (x: Any, st2: Any, corr: Any, g2: Any, isCam: boolean): Any => {
      tried++;
      const actor = narratorActor(st2, shot, run, x.c.at, perfW), test = withActors(st2, [actor]);
      const bad = introduced(baseV2, shotViolations(test, hook, shot, 2));
      if (bad.length) {why = `${bad.length} QC problem(s), e.g. ${bad[0].detail}`; return null;}
      const badAll = introduced(baseV1, shotViolations(test, hook, shot, 1));   // final check on EVERY frame
      if (badAll.length) {why = `every-frame check: ${badAll[0].detail}`; return null;}
      return {s: x, actor, corr, g2, isCam};
    };
    const deferred: Any[] = [];
    for (const v of variants) {
      const corr = v.k === 1 && !v.sx ? corr0 : (() => {
        const st = frameState51(base, Math.round((shot.startFrame + shot.endFrame) / 2), corr0), visH = visibleHeight(st.cam, Math.max(.4, project(st.cam, st.subject).depth));
        return {...corr0, distScale: +((corr0.distScale ?? 1) * v.k).toFixed(3), lookDx: +((corr0.lookDx ?? 0) - v.sx * visH * ASPECT).toFixed(3), why: [...(corr0.why ?? []), `V5.6 narrator room: pull back x${v.k}${v.sx ? `, truck ${v.sx > 0 ? 'right' : 'left'} ${Math.abs(v.sx)} screen` : ''}`]};
      })();
      const st2 = corr === corr0 ? base : {...base, corrections: {...base.corrections, [shot.id]: corr}};
      const g2 = frames.map(f => ({...frameGeo(st2, hook, shot, f), bands: bandsAt(st2, hook, f)}));
      if (!geos.length) geos = g2;
      const mid = g2[Math.floor(g2.length / 2)], subjSide = mid.subject.x < .5 ? 'left' : 'right';
      const scored = candidates(st2, shot, mid, run).map(c => {
        const all = g2.flatMap(g => quickProblems(c, g)), probs = all.filter(x => !x.startsWith('soft:')), soft = all.length - probs.length;
        const pref = Math.abs(c.rTarget - (R_TARGET[size] ?? .07)) * 20 + (c.side === subjSide ? .6 : 0) + (prevSide && (prevSide as {run: string; side: string}).run === run.key && (prevSide as {run: string; side: string}).side !== c.side ? .4 : 0) + (setups.some(u => u.run === run.key && u.size === size && u.subject === shot.camera.subject && u.side === c.side) ? 1 : 0) + Math.abs(Math.abs(c.sx - .5) - .3) * 2;
        return {c, probs, soft, score: probs.length * 10 + pref + (soft ? 3 + soft / g2.length : 0)};
      }).sort((p, q) => p.score - q.score);
      if (typeof process !== 'undefined' && process.env?.NARR_DEBUG === shot.id) for (const x of scored.slice(0, 12)) console.log(`  [${shot.id} k${v.k} sx${v.sx}] sx=${x.c.sx} r=${x.c.rTarget.toFixed(3)}: ${[...new Set(x.probs)].join('; ') || 'OK'} (${x.probs.length})`);
      const feasibleAll = scored.filter(x => !x.probs.length); total += scored.length; feasibleN += feasibleAll.length;
      // spots that hide a background person's face are kept for later: first every camera variant gets a chance to
      // offer a clean spot
      const feasible = feasibleAll.filter(x => !x.soft);
      if (!quickWhy) quickWhy = [...new Set(scored.slice(0, 8).flatMap(x => x.probs))].slice(0, 3).join('; ');
      if (!feasibleAll.length) continue;
      // the camera change alone may not add any problem to the shot (compared with the V5.5 QC camera, every frame)
      if (corr !== corr0) {const camBad = introduced(baseV1, shotViolations(st2, hook, shot, 1)); if (camBad.length) {why = `widened camera x${v.k}/${v.sx}: ${camBad[0].detail}`; continue;}}
      deferred.push(...feasibleAll.filter(x => x.soft).map(x => ({x, st2, corr, g2})));
      for (const x of feasible.slice(0, maxValidate)) {chosen = validate(x, st2, corr, g2, corr !== corr0); if (chosen) break;}
      if (chosen) {camNote = corr === corr0 ? '' : corr.why.at(-1).replace('V5.6 narrator room: ', ''); break;}
    }
    if (!chosen) for (const d of deferred.sort((p: Any, q: Any) => p.x.score + (p.corr !== corr0 ? .5 : 0) - q.x.score - (q.corr !== corr0 ? .5 : 0)).slice(0, maxValidate)) {chosen = validate(d.x, d.st2, d.corr, d.g2, d.corr !== corr0); if (chosen) {chosen.softNote = 'it partly hides a background person (no clean spot)'; camNote = d.corr === corr0 ? '' : d.corr.why.at(-1).replace('V5.6 narrator room: ', ''); break;}}
    if (chosen) {
      if (chosen.corr !== corr0) base = {...base, corrections: {...base.corrections, [shot.id]: chosen.corr}};
      const rs = chosen.g2.map((g: FrameGeo) => FACE_R / visibleHeight(g.cam, Math.max(.05, project(g.cam, [chosen.s.c.at[0], chosen.s.c.at[1] + HEAD_Y, chosen.s.c.at[2]], g.zoom).depth), g.zoom));
      actors.push(chosen.actor); prevSide = {run: run.key, side: chosen.s.c.side}; setups.push({run: run.key, size, subject: shot.camera.subject, side: chosen.s.c.side});   // a repeated setup (same size + subject in this scene) prefers the other side: not the same picture twice
      prevGesture = perfW.gestures.find(g => /^points|^shrug/.test(g))?.split(' ')[0].replace('points', 'point') ?? null;
      prevLook = perfW.actions.find((x: Any) => x.type === 'look')?.target ?? null;
      shots.push({shot: shot.id, mode: 'world', at: chosen.s.c.at, side: chosen.s.c.side, r: [+Math.min(...rs).toFixed(3), +Math.max(...rs).toFixed(3)], why: `world position ${chosen.s.c.side} of frame${camNote ? `, camera ${camNote}` : ''}, face radius ${Math.min(...rs).toFixed(3)}-${Math.max(...rs).toFixed(3)}; ${feasibleN} of ${total} positions passed the quick checks, ${tried} validated${chosen.softNote ? '; ' + chosen.softNote : ''}`, tried, gestures: perfW.gestures, ...(camNote ? {camera: camNote} : {})} as NarrShot);
      continue;
    }
    const feasible = {length: feasibleN};
    // fallback: small inset in the free corner with the fewest conflicts
    const corners = (Object.keys(INSET) as Corner[]).map(k => ({k, p: insetProblems(k, shot, geos)})).sort((p, q) => p.p.length - q.p.length);
    const best = corners[0], perfI = performance(base, shot, 'inset', prevGesture);
    segments.push({from: shot.startFrame, to: shot.endFrame, corner: best.k, shot: shot.id});
    prevGesture = perfI.gestures.find(g => /^shrug/.test(g)) ? 'shrug' : null;
    const reason = !variants.length ? why : feasible.length ? `no world position passed the full QC (${why})` : `no world position passed the quick checks (most common: ${quickWhy})`;
    shots.push({shot: shot.id, mode: 'inset', corner: best.k, why: `${reason} -> inset ${best.k}${best.p.length ? ` (conflicts: ${best.p.join(', ')})` : ''}`, tried, gestures: perfI.gestures});
    log(`    ${shot.id}: inset ${best.k} - ${reason}`);
  }
  // one inset performer for the whole story (expressions / gestures of each inset segment)
  let insetActor: Any = null;
  if (segments.length) {
    const emotions: Any[] = [{f: 0, e: 'neutral'}], acts: Any[] = [];
    for (const sg of segments) {const p = performance(base, base.shots.find((s: Any) => s.id === sg.shot), 'inset', null); emotions.push(...p.emotions.filter(e => e.f > 0), {f: sg.to, e: 'neutral'}); acts.push(...p.actions);}
    insetActor = {id: 'narr-inset', character: 'noa', scale: .8, height: 1, seed: hashOf(story.id + 'inset'), path: [{f: 0, x: 0, z: 0}], emotions: emotions.sort((a, b) => a.f - b.f), actions: acts.sort((a, b) => a.start - b.start), surface: 'floor', words};
  }
  const narrator: Narrator56 = {version: 1, narrated: [n0, n1], shots, inset: {actor: insetActor, segments}};
  return {story: withActors(base, actors, {narrator56: narrator}), narrator};
}
