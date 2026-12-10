// V5.1 camera-framing QC (fork of m7/qc/framing7.ts; M7 untouched). Uses the V5.1 scene state, i.e. the SAME camera
// projection the V5.1 renderer uses, for every frame. Adds camera-move checks:
//  - camera-envelope: camera below the floor / at or behind a real set wall / inside furniture (error)
//  - set-edge: the top edge of an open-topped set wall is in frame (the empty space above it shows) (warning)
//  - near-plane: the camera's subject (or a held prop) closer than 0.30 m to the lens
//  - face-angle: a prominent flat (billboard) face seen more than 25 deg off its facing axis (side-on 2D drawing)
//  - travelling exemption only for moves planned as reveals (pan/tilt) while still travelling, or V5 legacy moves
// M7 notes:
//  - sign-under-text: readable in-scene text (billboards, signboards, wall calendars) covered by captions/banners
//  - face-occluded: a face hidden by furniture (counters, nightstands, table tops, standing mirrors) - ray test
// Everything else is identical to M6.
// Checks, per frame: subject on screen; eyes+mouth of prominent faces clear of every on-screen text zone that is
// visible at that frame (captions, hook banner, comment CTA); no face cut THROUGH THE EYES by a frame edge (a face
// fully in, a big foreground face with its eyes outside, or a face crossing the edge DURING a pan/reveal is fine); faces not
// bigger than the usable area; camera not inside a character. Correction: a coarse-to-fine search over
// pedestal / truck / pull-back per shot that minimises problem frames (prefers the smallest change).
import {frameState51 as frameState} from '../rig/sceneState51.ts';
import type {Story51 as Story6} from '../rig/sceneState51.ts';
import {project, visibleHeight, ASPECT} from '../../m6/rig/camera.ts';
import type {Correction, Cam, V3} from '../../m6/rig/camera.ts';
import type {CamMove} from '../rig/camera51.ts';
import {propWorld, poseAt} from '../../m4/rig/performer.ts';
import {LOCATIONS} from '../../m4/rig/locations.ts';

export type Band = {name: string; y0: number; y1: number};
export type FaceBox = {id: string; x: number; y: number; r: number; depth: number};
export type Violation = {kind: 'face-under-text' | 'face-cut' | 'subject-offscreen' | 'face-too-big' | 'camera-inside' | 'sign-under-text' | 'sign-cut' | 'face-occluded' | 'camera-envelope' | 'near-plane' | 'face-angle' | 'set-edge'; frame: number; actor?: string; band?: string; need: {sx?: number; sy?: number}; depth: number; detail: string};
export type ShotFraming = {shot: string; correction: Correction; before: number; after: number; remaining: Violation[]; fixes: string[]};

const HEAD_R = .40;        // world head radius / (scale * height): V4 head r=94 svg units on the 2.4 m-tall billboard, + hair
const PROMINENT = .035;    // faces smaller than this (screen-height radius) are background extras
const CUT_MIN = .06;       // only faces at least this big must not be cut by an edge

// readable text panels (renderer sizes, m3/render/props.tsx): width, height, centre offset from the prop position
// Set envelopes: ONLY geometry that the set code actually builds (m3/render/sets.tsx FamilyKitchen, m4/render/sets.tsx
// GovOffice). Walls are open-topped boxes (no ceilings exist), so the camera must stay in front of / beside the walls
// and the TOP EDGE of a wall must not appear in frame (nothing is built above it). Sets not listed (V4 sets
// flooded_street, riverbank, bedroom, barangay_street, and mind_space) only get the floor check - a stated limitation.
export type Wall = {name: string; a: [number, number]; b: [number, number]; top: number};   // vertical wall from (x,z) a to b, 0..top
export const ENVELOPE: Record<string, {minY: number; walls?: Wall[]}> = {
  default: {minY: .25},
  family_kitchen: {minY: .25, walls: [{name: 'back wall', a: [-4, -2.15], b: [4, -2.15], top: 3.2}, {name: 'left wall', a: [-2.95, -2.5], b: [-2.95, 2.5], top: 3.2}]},
  gov_office: {minY: .25, walls: [{name: 'back wall', a: [-5, -2.55], b: [5, -2.55], top: 3.4}]},
};
export const FACE_YAW_MAX = 25, FACE_PITCH_MAX = 40, OCC_MARGIN = .04;
export const TEXT_PANELS: Record<string, {w: number; h: number; dy: number}> = {billboard: {w: 3.2, h: 1.65, dy: .1}, signboard: {w: 1.0, h: .58, dy: 0}, wall_calendar: {w: .5, h: .62, dy: 0}};
// furniture that can hide a face: solid boxes from the floor to the anchor top, or a thin slab for table tops
export type Box = {min: V3; max: V3; name: string};
export function occluders(story: Story6, frame: number, margin = OCC_MARGIN): Box[] {
  const st = frameState(story, frame, {}, {family: 'hold', dir: 1, intensity: 0, window: [0, 1], source: 'auto', reasons: []}), loc = LOCATIONS[st.run.location], out: Box[] = [];
  if (!loc) return out;
  for (const [name, a] of Object.entries(loc.anchors)) {
    const [cx, cy, cz] = a.center, [w, d] = a.size;
    // V5.1: the anchor centre is the prop surface; the rendered top slab is thicker / overhangs (gov_office counter top
    // y .825, depth .55 vs anchor .8 / .5), so boxes are inflated by OCC_MARGIN in every direction (conservative).
    const M = margin;
    if (a.type === 'counter' || a.type === 'nightstand') out.push({name, min: [cx - w / 2 - M, 0, cz - d / 2 - M], max: [cx + w / 2 + M, cy + M, cz + d / 2 + M]});
    else if (a.type === 'table') out.push({name, min: [cx - w / 2 - M, cy - .06 - M, cz - d / 2 - M], max: [cx + w / 2 + M, cy + M, cz + d / 2 + M]});
  }
  for (const v of st.run.visuals) if (v.visual === 'standing_mirror') {
    const p = propWorld(st.b, v.id, frame, id => poseAt(st.b, id, frame)).pos;
    out.push({name: v.id, min: [p[0] - .25, p[1], p[2] - .05], max: [p[0] + .25, p[1] + 1.65, p[2] + .05]});
  }
  return out;
}
/** Does the segment a->b pass through the box (slab test)? */
export function segmentHits(a: V3, b: V3, box: Box): boolean {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) {if (a[k] < box.min[k] || a[k] > box.max[k]) return false; continue;}
    let u = (box.min[k] - a[k]) / d, v = (box.max[k] - a[k]) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return t1 > .001 && t0 < .999;
}

/** Faces on screen at a frame, with screen centre / radius (normalized to screen height). */
export function faces(story: Story6, frame: number, corr: Correction, zoom = 1, mv?: CamMove): {cam: Cam; list: FaceBox[]; subject: {x: number; y: number; depth: number}} {
  const st = frameState(story, frame, corr, mv);
  const list: FaceBox[] = [];
  for (const id of st.ids) {
    const a = st.b.actors[id], h = st.heads[id];
    const p = project(st.cam, h, zoom);
    if (p.depth <= .05) continue;
    list.push({id, x: p.x, y: p.y, depth: p.depth, r: HEAD_R * a.scale * a.height / visibleHeight(st.cam, p.depth, zoom)});
  }
  return {cam: st.cam, list, subject: project(st.cam, st.subject, zoom)};
}

/** Everything wrong with one frame. `bands` = text zones visible at this frame. */
export function frameViolations(story: Story6, frame: number, corr: Correction, bands: Band[], zoom = 1, mv?: CamMove): Violation[] {
  const st = frameState(story, frame, corr, mv), out: Violation[] = [];
  const {list, subject, cam} = faces(story, frame, corr, zoom, mv);
  for (const id of st.ids) {   // camera inside / brushing a character's body (any point of the billboard column)
    const r = st.poses[id].root, a = st.b.actors[id];
    for (const y of [.4, 1, 1.5]) {const p = project(cam, [r[0], r[1] + y * a.scale * a.height, r[2]] as V3, zoom); if (p.depth > -.1 && p.depth < .35 && Math.abs(p.x - .5) < .9) {out.push({kind: 'camera-inside', frame, actor: id, need: {}, depth: p.depth, detail: `camera ${p.depth.toFixed(2)} m from ${id}`}); break;}}
  }
  // the subject must be on screen - except while a reveal/pan is still travelling towards it (by design)
  const shot = st.shot, u = st.local / Math.max(1, shot.endFrame - shot.startFrame - 1);
  const travelling = st.cam.family === 'legacy' ? shot.camera.move === 'reveal' || (shot.camera.move === 'pan' && u < .7)
    : !!st.move?.reveal && (st.cam.family === 'pan' || st.cam.family === 'tilt') && st.cam.s < .7;
  if (!travelling && (subject.depth <= 0 || subject.x < .05 || subject.x > .95 || subject.y < .03 || subject.y > .97))
    out.push({kind: 'subject-offscreen', frame, need: {}, depth: subject.depth, detail: `subject at ${subject.x.toFixed(2)},${subject.y.toFixed(2)}`});
  for (const f of list) {
    if (f.r < PROMINENT) continue;
    const ey0 = f.y - .5 * f.r, ey1 = f.y + .5 * f.r;                            // brows .. mouth
    const ex0 = f.x - .42 * f.r / ASPECT, ex1 = f.x + .42 * f.r / ASPECT;         // eye to eye
    if (ex1 < 0 || ex0 > 1 || ey1 < 0 || ey0 > 1) continue;                      // features fully off screen: fine
    if (shot.camera.size !== 'INSERT' && ey1 - ey0 > .58) out.push({kind: 'face-too-big', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} face features ${(ey1 - ey0).toFixed(2)} of screen height`});
    for (const b of bands) if (ey0 < b.y1 && ey1 > b.y0) out.push({kind: 'face-under-text', frame, actor: f.id, band: b.name, need: {}, depth: f.depth, detail: `${f.id} eyes/mouth under ${b.name}`});
    if (!travelling && f.r >= CUT_MIN && ((ex0 < 0 && ex1 > 0) || (ex0 < 1 && ex1 > 1) || (ey0 < 0 && ey1 > 0)))
      out.push({kind: 'face-cut', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} face cut through the eyes by the frame edge`});
  }
  // furniture occlusion: eye-line and mouth points of prominent on-screen faces (legacy = V5: M7's exact boxes)
  const legacy = st.cam.family === 'legacy';
  const boxes = occluders(story, frame, legacy ? 0 : OCC_MARGIN);
  for (const f of list) {
    if (f.r < PROMINENT || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) continue;
    const a = st.b.actors[f.id], h = st.heads[f.id], R = HEAD_R * a.scale * a.height;
    const eyes: V3 = [h[0], h[1] + R * .05, h[2] + .02], mouth: V3 = [h[0], h[1] - R * .45, h[2] + .02];
    const hit = (p: V3) => boxes.find(bx => segmentHits(cam.pos as V3, p, bx));
    const he = hit(eyes), hm = hit(mouth);
    if (he || hm) out.push({kind: 'face-occluded', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} ${he ? 'eyes' : 'mouth'} hidden by the ${(he ?? hm)!.name}`});
  }
  // V5.1 camera geometry checks (not applied to legacy = V5 camera, so --camera=legacy keeps M7's exact QC)
  if (!legacy) out.push(...cameraGeometry(st, frame, cam, subject, list, boxes, zoom));
  return out.concat(signChecks(st, frame, cam, bands, zoom, shot));
}

function cameraGeometry(st: ReturnType<typeof frameState>, frame: number, cam: Cam, subject: {depth: number}, list: FaceBox[], boxes: Box[], zoom: number): Violation[] {
  const out: Violation[] = [];
  // camera envelope: floor, real walls (planes + visible top edge), furniture
  const env = ENVELOPE[st.run.set] ?? ENVELOPE.default, cp = cam.pos as V3;
  if (cp[1] < env.minY) out.push({kind: 'camera-envelope', frame, need: {}, depth: 0, detail: `camera ${cp[1].toFixed(2)} m above the floor (min ${env.minY})`});
  for (const w of env.walls ?? []) {
    // distance of the camera in front of the wall (sets are open toward +z, the kitchen side wall toward +x)
    const inward = (w.a[0] === w.b[0]) ? cp[0] - w.a[0] : cp[2] - w.a[1];
    if (inward < .3) out.push({kind: 'camera-envelope', frame, need: {}, depth: 0, detail: `camera ${inward.toFixed(2)} m from / behind the ${w.name}`});
    for (let k = 0; k <= 12; k++) {
      const u = k / 12, p = project(cam, [w.a[0] + (w.b[0] - w.a[0]) * u, w.top, w.a[1] + (w.b[1] - w.a[1]) * u] as V3, zoom);
      if (p.depth > .1 && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1) {out.push({kind: 'set-edge', frame, need: {}, depth: p.depth, detail: `top edge of the ${w.name} (${w.top} m) visible: nothing is built above it`}); break;}
    }
  }
  const inside = boxes.find(bx => cp[0] > bx.min[0] - .08 && cp[0] < bx.max[0] + .08 && cp[1] > bx.min[1] - .08 && cp[1] < bx.max[1] + .08 && cp[2] > bx.min[2] - .08 && cp[2] < bx.max[2] + .08);
  if (inside) out.push({kind: 'camera-envelope', frame, need: {}, depth: 0, detail: `camera inside / touching the ${inside.name}`});
  // near plane: the framed subject must not be pressed against the lens
  if (subject.depth > -.1 && subject.depth < .30) out.push({kind: 'near-plane', frame, need: {}, depth: subject.depth, detail: `subject ${subject.depth.toFixed(2)} m from the lens`});
  // flat-character facing: billboards face +z; a prominent face seen far off-axis shows the drawing side-on
  for (const f of list) {
    if (f.r < PROMINENT || f.x < -.05 || f.x > 1.05 || f.y < -.05 || f.y > 1.05) continue;
    const h = st.heads[f.id], v = [cp[0] - h[0], cp[1] - h[1], cp[2] - h[2]];
    const yawOff = Math.atan2(Math.abs(v[0]), v[2]) * 180 / Math.PI, pitchOff = Math.atan2(Math.abs(v[1]), Math.hypot(v[0], v[2])) * 180 / Math.PI;
    if (yawOff > FACE_YAW_MAX || pitchOff > FACE_PITCH_MAX) out.push({kind: 'face-angle', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} flat face seen ${yawOff.toFixed(0)} deg sideways / ${pitchOff.toFixed(0)} deg vertically`});
  }
  return out;
}

function signChecks(st: ReturnType<typeof frameState>, frame: number, cam: Cam, bands: Band[], zoom: number, shot: ReturnType<typeof frameState>['shot']): Violation[] {
  const out: Violation[] = [];
  // in-scene text under on-screen text
  for (const v of st.run.visuals) {
    const P = TEXT_PANELS[v.visual]; if (!P || !bands.length) continue;
    const c = propWorld(st.b, v.id, frame, id => poseAt(st.b, id, frame)).pos;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => project(cam, [c[0] + sx * P.w * .4, c[1] + P.dy + sy * P.h * .4, c[2]] as V3, zoom));
    if (pts.some(p => p.depth <= .05)) continue;
    const x0 = Math.max(0, Math.min(...pts.map(p => p.x))), x1 = Math.min(1, Math.max(...pts.map(p => p.x)));
    const y0 = Math.max(0, Math.min(...pts.map(p => p.y))), y1 = Math.min(1, Math.max(...pts.map(p => p.y)));
    if (x1 <= x0 || y1 <= y0 || y1 - y0 < .05) continue;                        // off screen or too small to read
    if (shot.camera.subject === v.id) {
      const rx0 = Math.min(...pts.map(p => p.x)), rx1 = Math.max(...pts.map(p => p.x)), vis = (x1 - x0) / Math.max(1e-6, rx1 - rx0);
      if (vis < .97) out.push({kind: 'sign-cut', frame, actor: v.id, need: {}, depth: pts[0].depth, detail: `${v.id} (the shot's subject) only ${Math.round(vis * 100)}% inside the frame`});
    }
    for (const b of bands) {
      const cover = Math.max(0, Math.min(y1, b.y1) - Math.max(y0, b.y0)) / (y1 - y0);
      if (cover > .25) out.push({kind: 'sign-under-text', frame, actor: v.id, band: b.name, need: {}, depth: pts[0].depth, detail: `${v.id} text ${Math.round(cover * 100)}% covered by ${b.name}`});
    }
  }
  return out;
}

export const WEIGHT: Record<Violation['kind'], number> = {'camera-envelope': 4, 'set-edge': 2, 'near-plane': 3, 'face-angle': 1, 'camera-inside': 4, 'subject-offscreen': 3, 'face-under-text': 2, 'face-occluded': 2, 'face-cut': 1.5, 'sign-under-text': 1.2, 'sign-cut': 1.5, 'face-too-big': 1};

/** Fix one shot's framing over all of its frames (sampled). bandsAt(frame) = text zones visible at that frame. */
export function solveShot(story: Story6, shotId: string, bandsAt: (f: number) => Band[], base: Correction = {}, zoom = 1, step = 1, mv?: CamMove): ShotFraming {
  const shot = story.shots.find(s => s.id === shotId)!;
  const frames: number[] = [];
  for (let f = shot.startFrame; f < shot.endFrame; f += step) frames.push(f);
  if (frames[frames.length - 1] !== shot.endFrame - 1) frames.push(shot.endFrame - 1);
  const res = solveFrames(story, shotId, frames, bandsAt, base, zoom, mv);
  // report on EVERY frame with the chosen correction
  const all: Violation[] = [];
  for (let f = shot.startFrame; f < shot.endFrame; f++) all.push(...frameViolations(story, f, res.correction, bandsAt(f), zoom, mv));
  return {...res, remaining: all, after: all.length};
}

/** Search pedestal (sy) / truck (sx) in screen units and pull-back (dist) for the lowest-cost framing. */
export function solveFrames(story: Story6, label: string, frames: number[], bandsAt: (f: number) => Band[], base: Correction = {}, zoom = 1, mv?: CamMove): ShotFraming {
  const mid = frames[Math.floor(frames.length / 2)];
  const toCorr = (sx: number, sy: number, dist: number): Correction => {
    const c: Correction = {...base, distScale: +((base.distScale ?? 1) * dist).toFixed(3)};
    const st = frameState(story, mid, c, mv), visH = visibleHeight(st.cam, Math.max(.4, project(st.cam, st.subject, zoom).depth), zoom);
    return {...c, lookDy: +((base.lookDy ?? 0) + sy * visH).toFixed(3), lookDx: +((base.lookDx ?? 0) - sx * visH * ASPECT).toFixed(3)};
  };
  const evaluate = (c: Correction) => {let w = 0, n = 0; for (const f of frames) for (const v of frameViolations(story, f, c, bandsAt(f), zoom, mv)) {w += WEIGHT[v.kind]; n++;} return {w: w / frames.length, n};};
  const b0 = evaluate(base);
  if (!b0.n) return {shot: label, correction: base, before: 0, after: 0, remaining: [], fixes: []};
  // composition: the subject should stay near the middle band of the frame (not pushed into a corner)
  const offCentre = (c: Correction) => {const st = frameState(story, mid, c, mv), p = project(st.cam, st.subject, zoom); return Math.max(0, Math.abs(p.y - .45) - .12) + Math.max(0, Math.abs(p.x - .5) - .2);};
  const cost = (sx: number, sy: number, dist: number) => {const c = toCorr(sx, sy, dist), e = evaluate(c); return {c, e, total: 3 * e.w + (e.n ? 3 / frames.length : 0) + .5 * (Math.abs(sx) + Math.abs(sy)) + .6 * (dist - 1) + offCentre(c), sx, sy, dist};};
  let best = {c: base, e: b0, total: 3 * b0.w + 3 / frames.length + offCentre(base), sx: 0, sy: 0, dist: 1};
  for (const dist of [1, 1.15, 1.32, 1.52]) for (let sx = -.3; sx <= .301; sx += .1) for (let sy = -.3; sy <= .301; sy += .1) {const r = cost(+sx.toFixed(2), +sy.toFixed(2), dist); if (r.total < best.total - 1e-9) best = r;}
  for (const dd of [-.06, 0, .06]) for (let dx = -.05; dx <= .051; dx += .025) for (let dy = -.05; dy <= .051; dy += .025) {   // refine
    const dist = Math.max(1, best.dist + dd), r = cost(+(best.sx + dx).toFixed(3), +(best.sy + dy).toFixed(3), dist); if (r.total < best.total - 1e-9) best = r;
  }
  const c = best.c, fixes: string[] = [];
  if (best.sy) fixes.push(`pedestal ${best.sy > 0 ? 'down' : 'up'} ${Math.abs(best.sy).toFixed(2)} screen`);
  if (best.sx) fixes.push(`truck ${best.sx > 0 ? 'right' : 'left'} ${Math.abs(best.sx).toFixed(2)} screen`);
  if (best.dist !== 1) fixes.push(`pull back x${best.dist.toFixed(2)}`);
  const why = `${b0.n} problem(s) in sampled frames -> ${best.e.n}`;
  return {shot: label, correction: {...c, why: [...(base.why ?? []), ...(fixes.length ? [`${fixes.join(', ')} (${why})`] : [])]}, before: b0.n, after: best.e.n, remaining: frames.flatMap(f => frameViolations(story, f, c, bandsAt(f), zoom, mv)), fixes: fixes.length ? [`${fixes.join(', ')} (${why})`] : []};
}
