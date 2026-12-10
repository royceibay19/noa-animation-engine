// V5.8 Phase 3C.2 - environment-aware shot planner. For one staged run it searches (staging x camera) candidates, measures
// face / hand / prop visibility through the set's solid furniture with real ray tests, framing of every character and the
// share of the frame an occluder covers, then picks the cheapest candidate that passes. If none passes it reports a safe
// fallback (clear insert set) instead of silently shipping a hidden-hands shot. Pure + deterministic; no scene mutation.
import {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';
import {project, FOV, ASPECT, HEIGHT} from '../../m6/rig/camera.ts';
import type {Cam, V3} from '../../m6/rig/camera.ts';
import {OCCLUDERS, segmentHitsBox, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';
import type {Box} from '../../v58-phase3c2/rig/occlusion.ts';

import {cameraAt58} from '../../v58-phase3c2/rig/camera58.ts';
import {orbitItems, EXTENTS} from './metaphor.ts';
import type {CamPlan} from '../../v58-phase3c2/rig/camera58.ts';
export {cameraAt58};
export type {CamPlan};

const TAN = Math.tan((FOV / 2) * Math.PI / 180);
/** Walkable / camera-legal volume of each legacy set (walls are open boxes: the camera must stay in front of them). */
export const ROOM: Record<string, {x: [number, number]; y: [number, number]; z: [number, number]}> = {
  family_kitchen: {x: [-2.7, 3.6], y: [.45, 2.3], z: [-1.6, 4.0]},
  gov_office: {x: [-4, 4], y: [.45, 2.7], z: [-1.6, 4.0]},
};
export const THRESHOLDS = {face: .99, hand: .8, prop: .6, fgCover: .12, margin: .06, faceMargin: .08};

type Run = any;
/** Surfaces (table / counter / bench tops) that a KEY prop rests on: the stage of the shot, not an obstruction. A table standing in front of a person (props are not above its footprint) still counts. */
function supportNames(set: string, pts: {kind: string; key: boolean; p: V3}[]) {
  const out = new Set<string>();
  for (const bx of ((OCCLUDERS[set] ?? []) as Box[])) {if (bx.role !== 'surface') continue; const top = bx.c[1] + bx.s[1] / 2;
    for (const q of pts) if (q.kind === 'prop' && q.key && Math.abs(q.p[0] - bx.c[0]) <= bx.s[0] / 2 + .1 && Math.abs(q.p[2] - bx.c[2]) <= bx.s[2] / 2 + .1 && q.p[1] >= top - .03 && q.p[1] <= top + .8) {out.add(bx.name); break;}}
  return out;
}
/** 3C.2 foregroundCover (same 18x32 ray grid); `ignore` = supporting surfaces. */
function foregroundCover(cam: Cam, set: string, subjectDepth: number, ignore: Set<string> = new Set()): {cover: number; by: Record<string, number>} {
  const occ = ((OCCLUDERS[set] ?? []) as Box[]).filter(bx => !ignore.has(bx.name));
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a: V3): V3 => {const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l];};
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), up = cross(r, f), t = Math.tan((cam.fov / 2) * Math.PI / 180), A = 1080 / 1920;
  const by: Record<string, number> = {}; let n = 0, hit = 0;
  for (let i = 0; i < 18; i++) for (let j = 0; j < 32; j++) {
    const sx = ((i + .5) / 18 - .5) * 2 * t * A, sy = (.5 - (j + .5) / 32) * 2 * t, dir = norm([f[0] + r[0] * sx + up[0] * sy, f[1] + r[1] * sx + up[1] * sy, f[2] + r[2] * sx + up[2] * sy]);
    const far: V3 = [cam.pos[0] + dir[0] * subjectDepth, cam.pos[1] + dir[1] * subjectDepth, cam.pos[2] + dir[2] * subjectDepth];
    n++; let best = 2, name: string | null = null;
    for (const bx of occ) {const u = segmentHitsBox(cam.pos, far, bx); if (u !== null && u < best) {best = u; name = bx.name;}}
    if (name) {hit++; by[name] = (by[name] ?? 0) + 1;}
  }
  return {cover: hit / n, by: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, +(v / n).toFixed(3)]))};
}
/** 3C.2 pointVisibility + one rule: a point that lies INSIDE a solid (a seated hand resting at seat height, a prop on a table top) is not
 *  hidden by that solid. The approved 3C.2 module is left unchanged. */
const OFFS: V3[] = [[0, 0, 0], [.05, 0, 0], [-.05, 0, 0], [0, .05, 0], [0, -.05, 0]];
function pointVisibility(cam: Cam, p: V3, set: string, margin = .04) {
  const occ: Box[] = (OCCLUDERS[set] ?? []) as Box[]; let seen = 0, by: string | null = null;
  for (const o of OFFS) {
    const q: V3 = [p[0] + o[0], p[1] + o[1], p[2] + o[2]]; let hit: Box | null = null, best = 2;
    for (const bx of occ) {
      if ([0, 1, 2].every(i => Math.abs(q[i] - bx.c[i]) <= bx.s[i] / 2 + .04)) continue;   // target is inside / touching this solid
      const t = segmentHitsBox(cam.pos, q, bx); if (t !== null && t < best) {best = t; hit = bx;}
    }
    if (hit) by = by ?? hit.name; else seen++;
  }
  const s = project(cam, p);
  return {visible: seen / OFFS.length, blockedBy: by, onScreen: s.depth > .1 && s.x > margin && s.x < 1 - margin && s.y > margin && s.y < 1 - margin, x: s.x, y: s.y};
}
type Metrics = {faceIn?: number; tight?: number; exempt?: string[]; ok: boolean; minFace: number; minHand: number; minProp: number; offscreen: string[]; fgCover: number; fgBy: Record<string, number>; inside: string | null; outOfRoom: boolean; worst: string[]};

/** Hands that matter in a run: hands named by actions (with their windows) and hands that hold a prop (always). */
export function keyHands(run: Run) {
  const out: {actor: string; hand: string; from: number; to: number}[] = [];
  for (const a of run.scene.actors) for (const act of a.actions ?? []) {
    if (['give', 'receive', 'count', 'write', 'hold', 'grab', 'place', 'take'].includes(act.type) && act.hand) out.push({actor: a.id, hand: act.hand, from: act.start, to: act.end});
    if (act.toHand && act.to) out.push({actor: act.to, hand: act.toHand, from: act.start, to: act.end});
  }
  for (const p of run.scene.props ?? []) if (p.heldBy) out.push({actor: p.heldBy.actor, hand: p.heldBy.hand, from: p.from ?? run.from, to: run.to});   // a prop that appears later only needs its hand framed from then on
  return out;
}

const sampleFrames = (run: Run, n = 12) => Array.from({length: n}, (_, i) => Math.round(run.from + (run.to - run.from - 1) * (i / (n - 1))));

/** World points sampled over the shot. key = must be IN FRAME (faces, hands doing an action, props); the rest (idle hands, torso)
 *  are not forced into frame but must never be hidden by furniture while on screen, and must not be half-clipped by the frame edge. */
/** visual-event value at frame f (same ramp rule as the renderer's valueAt) */
function veAt(run: Run, prop: string, key: string, f: number, def: number) {let v = def; for (const e of run.visualEvents ?? []) if (e.prop === prop && e.key === key && f >= e.f) v = v + (e.to - v) * Math.max(0, Math.min(1, (f - e.f) / Math.max(1, e.ramp))); return v;}
type Pt = {kind: 'face' | 'hand' | 'body' | 'prop'; id: string; f: number; p: V3; key: boolean; crop?: boolean};
function collect(run: Run, b: any, frames: number[]): Pt[] {
  const hands = keyHands(run), pts: Pt[] = [];
  for (const f of frames) {
    const poses: Record<string, any> = {};
    for (const a of run.scene.actors) {const pr = a.present; if (!pr || (f >= pr[0] && f < pr[1])) poses[a.id] = poseAt(b, a.id, f);}
    for (const a of run.scene.actors) {
      const p = poses[a.id]; if (!p) continue; const ba = b.actors[a.id], H = 1.55 * ba.scale * ba.height;
      pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: !run.insert && (!run.focus || a.id === run.focus), crop: false});
      const sl = run.slack ?? 0;
      for (const [dx, dy, nm] of [[-.2 - sl, 0, 'L'], [.2 + sl, 0, 'R'], [0, .22 + sl, 'T'], [0, -.2 - sl, 'B']] as [number, number, string][]) pts.push({kind: 'face', id: a.id + '~' + nm, f, p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert && (!run.focus || a.id === run.focus), crop: false});   // head edges + hat: a half-cropped head must fail
      // Review fix (rendered frames showed a table edge slicing a character at the waist and idle hands touching the frame edge while
      // the first numeric QC said "pass"): idle hands and two torso points are checked too.
      for (const hand of ['L', 'R']) pts.push({kind: 'hand', id: a.id + '.' + hand, f, p: p.handWorld[hand] as V3, key: run.frame !== 'face' && run.frame !== 'prop' && hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to), crop: run.frame === 'face' || run.frame === 'prop' || !!run.cropIdle});
      for (const k of [.62, .42]) pts.push({kind: 'body', id: a.id + '@' + k, f, p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false, crop: run.frame === 'face' || !!run.cropIdle});
    }
    for (const v of run.visuals ?? []) {try {pts.push({kind: 'prop', id: v.id, f, p: propWorld(b, v.id, f, (id: string) => poses[id] ?? poseAt(b, id, f)).pos as V3, key: !v.decor && run.frame !== 'face' && (!run.focusProp || v.id === run.focusProp), crop: run.frame === 'face' || !!v.decor || !!run.cropIdle});} catch {/* prop not placed yet */}
      // 4C: important labels / metaphor objects are framed by their whole footprint, and every orbiting item is its own key point
      const ex = EXTENTS[v.visual]; let anchor: V3 | null = null; try {anchor = propWorld(b, v.id, f, (id: string) => poses[id] ?? poseAt(b, id, f)).pos as V3;} catch {/* not placed */}
      if (ex && anchor && !v.decor && run.frame !== 'face' && (!run.focusProp || v.id === run.focusProp)) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push({kind: 'prop', id: v.id + '~x', f, p: [anchor[0] + sx * (ex.hw + (run.slack ?? 0)), anchor[1] + (ex.y0 ?? 0) + sy * (ex.hh + (run.slack ?? 0)), anchor[2]], key: true});
      if (v.visual === 'worry_orbit' && anchor && run.frame !== 'face') for (const it of orbitItems(f / 30, anchor, veAt(run, v.id, 'close', f, 0))) for (const [sx, sy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pts.push({kind: 'prop', id: v.id + '~o', f, p: [it.pos[0] + sx * (it.r + (run.slack ?? 0)), it.pos[1] + sy * (it.r + (run.slack ?? 0)), it.pos[2]], key: true});
    }
  }
  return pts;
}

function measure(set: string, cam: Cam, pts: Pt[], subjectDepth: number, room = ROOM[set]): Metrics {
  let minFace = 1, minHand = 1, minProp = 1, tight = 1; const faceState = new Map<string, Set<string>>(); const worst: string[] = [], off = new Set<string>(), exempt = new Set<string>();
  for (const q of pts) {
    const v = pointVisibility(cam, q.p, set, q.kind === 'face' ? THRESHOLDS.faceMargin : THRESHOLDS.margin);
    const s = project(cam, q.p), nearEdge = !v.onScreen && s.depth > .1 && s.x > -.04 && s.x < 1.04 && s.y > -.04 && s.y < 1.04;   // partly cut by the frame edge
    if (q.kind === 'face' && !q.key) {const base = q.id.split('~')[0], st = faceState.get(base) ?? new Set<string>(); st.add(v.onScreen ? 'in' : nearEdge ? 'edge' : 'out'); faceState.set(base, st);}
    if (q.key && v.onScreen) tight = Math.min(tight, v.x, 1 - v.x, v.y, 1 - v.y);   // distance of the most marginal key point to the frame border
    if (q.key && !v.onScreen) off.add(q.kind + ':' + q.id);
    if (!q.key && nearEdge && !q.crop) off.add('clipped-' + q.kind + ':' + q.id);
    if (!q.key && !v.onScreen) continue;   // not shown in this shot: nothing to hide
    if (!q.key && v.visible < 1 && v.blockedBy && behindCounter(set, q.p, v.blockedBy)) {exempt.add(q.kind + ':' + q.id + ' behind ' + v.blockedBy); continue;}
    if (q.kind === 'face') minFace = Math.min(minFace, v.visible); else if (q.kind === 'hand' || q.kind === 'body') minHand = Math.min(minHand, v.visible); else minProp = Math.min(minProp, v.visible);
    if (v.visible < .6 && worst.length < 4) worst.push(q.kind + ':' + q.id + '@' + q.f + ' blocked by ' + v.blockedBy);
  }
  let faceIn = 0; for (const [base, st] of faceState) {if (st.has('in') && st.has('out')) off.add('partial-face:' + base); else if (st.has('in')) faceIn++;}
  const fg = foregroundCover(cam, set, subjectDepth, supportNames(set, pts)), inside = cameraInsideSolid(cam, set);
  const outOfRoom = !!room && (cam.pos[0] < room.x[0] || cam.pos[0] > room.x[1] || cam.pos[1] < room.y[0] || cam.pos[1] > room.y[1] || cam.pos[2] < room.z[0] || cam.pos[2] > room.z[1]);
  const ok = minFace >= THRESHOLDS.face && minHand >= THRESHOLDS.hand && minProp >= THRESHOLDS.prop && !off.size && fg.cover <= THRESHOLDS.fgCover && !inside && !outOfRoom;
  return {ok, minFace, minHand, minProp, offscreen: [...off], fgCover: fg.cover, fgBy: fg.by, inside, outOfRoom, worst, exempt: [...exempt], tight, faceIn};
}
/** True when the point stands within 1.1 m behind the named counter / table and below its top (natural, intended occlusion). */
function behindCounter(set: string, p: V3, name: string) {const o = (OCCLUDERS[set] ?? []).find(b => b.name === name); return !!o && o.role === 'surface' && p[1] < o.c[1] + o.s[1] / 2 && p[2] < o.c[2] - o.s[2] / 2 && p[2] > o.c[2] - o.s[2] / 2 - 1.1;}

/** Group re-staging options (all actors + prop rests + world look-targets move together, so composition is preserved). */
function stagings(run: Run, set: string): {name: string; dx: number; dz: number}[] {
  const occ = (OCCLUDERS[set] ?? []).filter(o => o.role === 'surface');
  const xs = run.scene.actors.map((a: any) => a.path[0].x), zs = run.scene.actors.map((a: any) => a.path[0].z);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs);
  const blocking = occ.filter(o => x1 + .35 > o.c[0] - o.s[0] / 2 && x0 - .35 < o.c[0] + o.s[0] / 2 && o.c[2] + o.s[2] / 2 > z0);   // surfaces the camera would look across
  const out = [{name: 'as-staged', dx: 0, dz: 0}];
  if (run.noRestage) return out;
  if (blocking.length) {
    const front = Math.max(...blocking.map(o => o.c[2] + o.s[2] / 2));
    out.push({name: 'camera-side-of-furniture', dx: 0, dz: +(front + .55 - z0).toFixed(2)});
    const lo = Math.min(...blocking.map(o => o.c[0] - o.s[0] / 2)), hi = Math.max(...blocking.map(o => o.c[0] + o.s[0] / 2));
    out.push({name: 'beside-furniture-right', dx: +(hi + .75 - x0).toFixed(2), dz: 0}, {name: 'beside-furniture-left', dx: +(lo - .75 - x1).toFixed(2), dz: 0});
  }
  return out;
}
function restage(run: Run, dx: number, dz: number, key: string): Run {
  const r = structuredClone(run); r.key = key;
  for (const a of r.scene.actors) {for (const p of a.path) {p.x += dx; p.z += dz;} for (const act of a.actions ?? []) if (Array.isArray(act.target)) {act.target = [act.target[0] + dx, act.target[1], act.target[2] + dz];}}
  for (const p of r.scene.props ?? []) if (p.rest) p.rest = [p.rest[0] + dx, p.rest[1], p.rest[2] + dz];
  const k = Object.keys(r.subjects)[0]; if (Array.isArray(r.subjects[k])) r.subjects[k] = [r.subjects[k][0] + dx, r.subjects[k][1], r.subjects[k][2] + dz];
  return r;
}

export type ShotPlan = {id: string; status: 'ok' | 'fallback-insert-set' | 'degraded'; staging: string; run: Run; cam: CamPlan; insert: boolean; chosen: Metrics; before: Metrics; requested: {size: string; d: number};
  candidates: number; passing: number; notes: string[]; move?: string; stageLog?: Record<string, {tried: number; passed: number; why: Record<string, number>}>};

/** Plan one shot. `size` is the director's requested shot size (HEIGHT key); the planner may widen but never tightens it. */
export function planShot(run0: Run, size: string, prefer?: string): ShotPlan {
  const set = run0.occ ?? run0.set, id = Object.keys(run0.subjects)[0], notes: string[] = [];
  const dReq = (HEIGHT[size] ?? 3) / (2 * TAN);
  const evalRun = (run: Run) => {const b = bake(run.scene), pts = collect(run, b, sampleFrames(run, run.sampleN ?? 12)); return {b, pts};};
  // the unchanged 3C.1 camera, measured: this is the "before" record
  const b0 = evalRun(run0), subj0 = run0.subjects[id] as V3;
  const cam0: Cam = {pos: [subj0[0], subj0[1], subj0[2] + dReq], look: subj0, fov: FOV};
  const before = measure(set, cam0, b0.pts, dReq);
  let best: {cost: number; run: Run; stage: string; cam: Cam; m: Metrics} | null = null, total = 0, passing = 0, bestAny: typeof best = null;
  const stageLog: Record<string, {tried: number; passed: number; why: Record<string, number>}> = {};
  for (const st of stagings(run0, set)) {
    const run = st.dx || st.dz ? restage(run0, st.dx, st.dz, run0.key + '~' + st.name) : run0, {pts} = evalRun(run);
    // framing: bounding box of everything that must be seen -> target + the distance that fits it (never tighter than requested)
    const kp = pts.filter(p => p.key), X = kp.map(p => p.p[0]), Y = kp.map(p => p.p[1]), Z = kp.map(p => p.p[2]);
    const mg = run.frame === 'prop' ? .05 : run.frame === 'face' ? .1 : .32, mb = run.frame === 'prop' ? .05 : .14, mt = run.frame === 'prop' ? .05 : .12;
    const xMin = Math.min(...X) - mg, xMax = Math.max(...X) + mg, yTop = (kp.some(p => p.kind === 'face') ? Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22 : Math.max(...kp.map(p => p.p[1])) + mt);
    const low = kp.filter(p => p.kind !== 'face').map(p => p.p[1]), yBot = Math.min(...(low.length ? low : [Math.min(...Y) - .55])) - mb;
    const T: V3 = [(xMin + xMax) / 2, (yTop + yBot) / 2, Z.reduce((a, b) => a + b, 0) / Z.length];
    const dFit = Math.max((xMax - xMin) / (2 * TAN * ASPECT), (yTop - yBot) / (2 * TAN)), d0 = Math.max(dReq, dFit);
    for (const sc of [1, 1.12, 1.25, 1.45, 1.7]) for (const rise of [0, .15, .3, .5, .8]) for (const dx of [0, .25, -.25, .5, -.5]) for (const ly of (run.frame === 'prop' ? [0, -.08, -.16, -.24, .08, .16] : [0])) {
      const cam: Cam = {pos: [T[0] + dx, T[1] + rise + ly, T[2] + d0 * sc], look: [T[0], T[1] - rise * .15 + ly, T[2]], fov: FOV};
      const m = measure(set, cam, pts, Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2])); total++;
      const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 + Math.abs(ly) * 1.5 + (m.faceIn ?? 0) * (run.frame === 'prop' ? .6 : 0) + (run.preferElev ? Math.max(0, .45 - Math.atan2(cam.pos[1] - cam.look[1], d0 * sc)) * 4 : 0) + m.fgCover * 3 + (st.dx || st.dz ? .6 + Math.hypot(st.dx, st.dz) * .25 : 0) - (prefer && st.name === prefer ? .5 : 0);   // continuity: stay on the same side of the furniture as the previous shot
      const pen = (1 - m.minFace) * 20 + (1 - m.minHand) * 8 + (1 - m.minProp) * 6 + m.offscreen.length * 5 + Math.max(0, m.fgCover - THRESHOLDS.fgCover) * 30 + (m.inside || m.outOfRoom ? 50 : 0);
      const lg = (stageLog[st.name] ??= {tried: 0, passed: 0, why: {}}); lg.tried++; if (m.ok) lg.passed++;
      else for (const w of [m.minFace < THRESHOLDS.face && 'face', m.minHand < THRESHOLDS.hand && 'hands/body', m.minProp < THRESHOLDS.prop && 'prop', m.offscreen.length && 'offscreen', m.fgCover > THRESHOLDS.fgCover && 'fgCover', m.inside && 'inside-solid', m.outOfRoom && 'out-of-room']) if (w) lg.why[w as string] = (lg.why[w as string] ?? 0) + 1;
      if (m.ok) {passing++; if (!best || cost < best.cost) best = {cost, run, stage: st.name, cam, m};}
      if (!bestAny || cost + pen < bestAny.cost) bestAny = {cost: cost + pen, run, stage: st.name, cam, m};
    }
  }
  const req = {size, d: +dReq.toFixed(2)};
  if (best) {
    if (best.stage !== 'as-staged') notes.push(`staging changed (${best.stage}): standing characters were tucked behind solid furniture whose top (y .76-.80) is above their hands; furniture kept in the scene`);
    let plan: CamPlan = {from: best.cam, to: best.cam}, move = 'static', chosen = best.m;
    const mv = best.run.camMove as {kind: string; amt: number} | undefined;
    if (mv) {
      const {pts} = evalRun(best.run);
      for (const k of [1, .6, .3]) {const t = moveCam(best.cam, mv.kind, mv.amt * k); const r = measureMoving(set, t, pts, best.run); if (r.ok) {plan = t; move = mv.kind + ' ' + (mv.amt * k).toFixed(2); chosen = r; break;}}
      if (move === 'static') notes.push('requested camera move (' + mv.kind + ') rejected by environment QC at every amplitude; static camera kept');
    }
    return {id, status: 'ok', staging: best.stage, run: best.run, cam: plan, insert: false, chosen, before, requested: req, candidates: total, passing, notes, stageLog, move};
  }
  // safe fallback: clear insert set (3C.1 technique), original staging, requested framing - re-measured against NO occluders
  const clear = measure('none', cam0, b0.pts, dReq, undefined);
  notes.push('no environment-aware candidate passed all checks; clear insert set used for this shot only: ' + (bestAny?.m.worst.join('; ') ?? ''));
  if (clear.ok) return {id, status: 'fallback-insert-set', staging: 'as-staged', run: run0, cam: {from: cam0, to: cam0}, insert: true, chosen: clear, before, requested: req, candidates: total, passing, notes, stageLog};
  return {id, status: 'degraded', staging: bestAny!.stage, run: bestAny!.run, cam: {from: bestAny!.cam, to: bestAny!.cam}, insert: false, chosen: bestAny!.m, before, requested: req, candidates: total, passing, notes, stageLog};
}
export {project};

/** End camera of a move: push-in / pull-out travel along the view axis, truck slides sideways (amount in metres of travel). */
function moveCam(c: Cam, kind: string, amt: number): CamPlan {
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]], L = Math.hypot(...d) || 1, u: V3 = [d[0] / L, d[1] / L, d[2] / L];
  const r: V3 = [-u[2], 0, u[0]], k = kind === 'push-in' ? amt * L : kind === 'pull-out' ? -amt * L : 0, sx = kind === 'truck' ? amt : 0;
  const pos: V3 = [c.pos[0] + u[0] * k + r[0] * sx, c.pos[1] + u[1] * k, c.pos[2] + u[2] * k + r[2] * sx];
  const look: V3 = kind === 'truck' ? [c.look[0] + r[0] * sx, c.look[1], c.look[2] + r[2] * sx] : c.look;
  return {from: c, to: {pos, look, fov: c.fov}};
}
/** A moving camera is verified frame by frame: each sampled frame is measured with the camera it will actually have. */
function measureMoving(set: string, plan: CamPlan, pts: Pt[], run: Run): Metrics {
  const frames = [...new Set(pts.map(p => p.f))]; let acc: Metrics | null = null;
  for (const f of frames) {
    const u = (f - run.from) / Math.max(1, run.to - run.from - 1), cam = cameraAt58(plan, u), depth = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]);
    const m = measure(set, cam, pts.filter(p => p.f === f), depth);
    acc = !acc ? m : {ok: acc.ok && m.ok, minFace: Math.min(acc.minFace, m.minFace), minHand: Math.min(acc.minHand, m.minHand), minProp: Math.min(acc.minProp, m.minProp), offscreen: [...new Set([...acc.offscreen, ...m.offscreen])], fgCover: Math.max(acc.fgCover, m.fgCover), fgBy: m.fgBy, inside: acc.inside ?? m.inside, outOfRoom: acc.outOfRoom || m.outOfRoom, worst: [...acc.worst, ...m.worst].slice(0, 4), exempt: [...new Set([...(acc.exempt ?? []), ...(m.exempt ?? [])])]};
  }
  return acc!;
}

export {collect, measure, pointVisibility, sampleFrames, veAt};
export type {Pt, Metrics};

/** Dense trajectory verification: EVERY frame of the shot (step 1; a table leg crossed a hand on a single frame at step 2) is measured with the camera it will really have (face edges,
 *  key hands, props, label footprints, orbit items, projection margins, foreground cover, room bounds), and the camera PATH is swept
 *  against slightly inflated solids so a camera cannot pass through (or graze) furniture between two sampled frames. */
export function verifyTrajectory(set: string, cams: Cam[], run: Run, step = 1, offset = 0) {
  const b = bake(run.scene), frames: number[] = []; for (let f = run.from + offset; f < run.to; f += step) frames.push(f); if (frames.at(-1) !== run.to - 1) frames.push(run.to - 1);
  const pts = collect(run, b, frames); let acc: Metrics | null = null, fail: string | null = null, riskFrame = 0, riskScore = -1;
  for (const f of frames) {
    const cam = cams[Math.min(cams.length - 1, f - run.from)], depth = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]), m = measure(set, cam, pts.filter(p => p.f === f), depth);
    const risk = m.fgCover * 2 + (1 - Math.min(m.minFace, m.minHand, m.minProp)) * 2 + (.2 - Math.min(m.tight ?? 1, .2)); if (risk > riskScore) {riskScore = risk; riskFrame = f - run.from;}
    if (!m.ok && !fail) fail = 'frame ' + (f - run.from) + '/' + (run.to - run.from) + ': ' + (m.worst[0] ?? (m.offscreen[0] ? m.offscreen[0] + ' outside safe frame' : m.fgCover > THRESHOLDS.fgCover ? 'foreground cover ' + m.fgCover.toFixed(2) : m.inside ? 'camera inside ' + m.inside : m.outOfRoom ? 'camera outside the room' : m.minFace < THRESHOLDS.face ? 'face partly hidden (visibility ' + m.minFace.toFixed(2) + ')' : m.minHand < THRESHOLDS.hand ? 'hand/body partly hidden (visibility ' + m.minHand.toFixed(2) + ')' : m.minProp < THRESHOLDS.prop ? 'prop partly hidden (visibility ' + m.minProp.toFixed(2) + ')' : 'failed'));
    acc = !acc ? m : {ok: acc.ok && m.ok, minFace: Math.min(acc.minFace, m.minFace), minHand: Math.min(acc.minHand, m.minHand), minProp: Math.min(acc.minProp, m.minProp), offscreen: [...new Set([...acc.offscreen, ...m.offscreen])], fgCover: Math.max(acc.fgCover, m.fgCover), fgBy: m.fgBy, inside: acc.inside ?? m.inside, outOfRoom: acc.outOfRoom || m.outOfRoom, worst: [...acc.worst, ...m.worst].slice(0, 4), exempt: [...new Set([...(acc.exempt ?? []), ...(m.exempt ?? [])])], tight: Math.min(acc.tight ?? 1, m.tight ?? 1)};
  }
  const occ = ((OCCLUDERS[set] ?? []) as Box[]), grow = (bx: Box, g: number): Box => ({...bx, s: [bx.s[0] + g, bx.s[1] + g, bx.s[2] + g] as V3});
  let swept: string | null = null;
  for (let i = 1; i < cams.length && !swept; i++) for (const bx of occ) {
    const g = grow(bx, .2);
    if (segmentHitsBox(cams[i - 1].pos, cams[i].pos, g) !== null || [0, 1, 2].every(k => Math.abs(cams[i].pos[k] - bx.c[k]) <= g.s[k] / 2)) {swept = 'camera path touches ' + bx.name + ' at frame ' + i; break;}
  }
  if (swept && !fail) fail = swept;
  return {ok: !fail, fail, metrics: acc!, samples: frames.length, riskFrame, riskScore: +riskScore.toFixed(3)};
}
