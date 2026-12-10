// V5.8 Phase 3C.2 - environment-aware shot planner. For one staged run it searches (staging x camera) candidates, measures
// face / hand / prop visibility through the set's solid furniture with real ray tests, framing of every character and the
// share of the frame an occluder covers, then picks the cheapest candidate that passes. If none passes it reports a safe
// fallback (clear insert set) instead of silently shipping a hidden-hands shot. Pure + deterministic; no scene mutation.
import {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';
import {project, FOV, ASPECT, HEIGHT} from '../../m6/rig/camera.ts';
import type {Cam, V3} from '../../m6/rig/camera.ts';
import {OCCLUDERS, segmentHitsBox, foregroundCover, cameraInsideSolid} from '../../v58-phase3c2/rig/occlusion.ts';
import type {Box} from '../../v58-phase3c2/rig/occlusion.ts';

import {cameraAt58} from '../../v58-phase3c2/rig/camera58.ts';
import type {CamPlan} from '../../v58-phase3c2/rig/camera58.ts';
export {cameraAt58};
export type {CamPlan};

const TAN = Math.tan((FOV / 2) * Math.PI / 180);
/** Walkable / camera-legal volume of each legacy set (walls are open boxes: the camera must stay in front of them). */
export const ROOM: Record<string, {x: [number, number]; y: [number, number]; z: [number, number]}> = {
  family_kitchen: {x: [-2.7, 3.6], y: [.45, 2.3], z: [-1.6, 4.0]},
  gov_office: {x: [-4, 4], y: [.45, 2.7], z: [-1.6, 4.0]},
};
export const THRESHOLDS = {face: .99, hand: .8, prop: .6, fgCover: .12, margin: .05};

type Run = any;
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
type Metrics = {exempt?: string[]; ok: boolean; minFace: number; minHand: number; minProp: number; offscreen: string[]; fgCover: number; fgBy: Record<string, number>; inside: string | null; outOfRoom: boolean; worst: string[]};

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

const sampleFrames = (run: Run, n = 6) => Array.from({length: n}, (_, i) => Math.round(run.from + (run.to - run.from - 1) * (.04 + .92 * i / (n - 1))));

/** World points sampled over the shot. key = must be IN FRAME (faces, hands doing an action, props); the rest (idle hands, torso)
 *  are not forced into frame but must never be hidden by furniture while on screen, and must not be half-clipped by the frame edge. */
type Pt = {kind: 'face' | 'hand' | 'body' | 'prop'; id: string; f: number; p: V3; key: boolean};
function collect(run: Run, b: any, frames: number[]): Pt[] {
  const hands = keyHands(run), pts: Pt[] = [];
  for (const f of frames) {
    const poses: Record<string, any> = {};
    for (const a of run.scene.actors) {const pr = a.present; if (!pr || (f >= pr[0] && f < pr[1])) poses[a.id] = poseAt(b, a.id, f);}
    for (const a of run.scene.actors) {
      const p = poses[a.id]; if (!p) continue; const ba = b.actors[a.id], H = 1.55 * ba.scale * ba.height;
      pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: true});
      for (const [dx, dy, nm] of [[-.2, 0, 'L'], [.2, 0, 'R'], [0, .22, 'T']] as [number, number, string][]) pts.push({kind: 'face', id: a.id + '~' + nm, f, p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: true});   // head edges + hat: a half-cropped head must fail
      // Review fix (rendered frames showed a table edge slicing a character at the waist and idle hands touching the frame edge while
      // the first numeric QC said "pass"): idle hands and two torso points are checked too.
      for (const hand of ['L', 'R']) pts.push({kind: 'hand', id: a.id + '.' + hand, f, p: p.handWorld[hand] as V3, key: hands.some(h => h.actor === a.id && h.hand === hand && f >= h.from && f <= h.to)});
      for (const k of [.62, .42]) pts.push({kind: 'body', id: a.id + '@' + k, f, p: [p.root[0], p.root[1] + H * k, p.root[2]], key: false});
    }
    for (const v of run.visuals ?? []) {try {pts.push({kind: 'prop', id: v.id, f, p: propWorld(b, v.id, f, (id: string) => poses[id] ?? poseAt(b, id, f)).pos as V3, key: !v.decor});} catch {/* prop not placed yet */}}
  }
  return pts;
}

function measure(set: string, cam: Cam, pts: Pt[], subjectDepth: number, room = ROOM[set]): Metrics {
  let minFace = 1, minHand = 1, minProp = 1; const worst: string[] = [], off = new Set<string>(), exempt = new Set<string>();
  for (const q of pts) {
    const v = pointVisibility(cam, q.p, set, THRESHOLDS.margin);
    const s = project(cam, q.p), nearEdge = !v.onScreen && s.depth > .1 && s.x > -.04 && s.x < 1.04 && s.y > -.04 && s.y < 1.04;   // partly cut by the frame edge
    if (q.key && !v.onScreen) off.add(q.kind + ':' + q.id);
    if (!q.key && nearEdge) off.add('clipped-' + q.kind + ':' + q.id);
    if (!q.key && !v.onScreen) continue;   // not shown in this shot: nothing to hide
    if (!q.key && v.visible < 1 && v.blockedBy && behindCounter(set, q.p, v.blockedBy)) {exempt.add(q.kind + ':' + q.id + ' behind ' + v.blockedBy); continue;}
    if (q.kind === 'face') minFace = Math.min(minFace, v.visible); else if (q.kind === 'hand' || q.kind === 'body') minHand = Math.min(minHand, v.visible); else minProp = Math.min(minProp, v.visible);
    if (v.visible < .6 && worst.length < 4) worst.push(q.kind + ':' + q.id + '@' + q.f + ' blocked by ' + v.blockedBy);
  }
  const fg = foregroundCover(cam, set, subjectDepth), inside = cameraInsideSolid(cam, set);
  const outOfRoom = !!room && (cam.pos[0] < room.x[0] || cam.pos[0] > room.x[1] || cam.pos[1] < room.y[0] || cam.pos[1] > room.y[1] || cam.pos[2] < room.z[0] || cam.pos[2] > room.z[1]);
  const ok = minFace >= THRESHOLDS.face && minHand >= THRESHOLDS.hand && minProp >= THRESHOLDS.prop && !off.size && fg.cover <= THRESHOLDS.fgCover && !inside && !outOfRoom;
  return {ok, minFace, minHand, minProp, offscreen: [...off], fgCover: fg.cover, fgBy: fg.by, inside, outOfRoom, worst, exempt: [...exempt]};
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
  const evalRun = (run: Run) => {const b = bake(run.scene), pts = collect(run, b, sampleFrames(run)); return {b, pts};};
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
    const xMin = Math.min(...X) - .32, xMax = Math.max(...X) + .32, yTop = Math.max(...kp.filter(p => p.kind === 'face').map(p => p.p[1])) + .22;
    const low = kp.filter(p => p.kind !== 'face').map(p => p.p[1]), yBot = Math.min(...(low.length ? low : [Math.min(...Y) - .55])) - .14;
    const T: V3 = [(xMin + xMax) / 2, (yTop + yBot) / 2, Z.reduce((a, b) => a + b, 0) / Z.length];
    const dFit = Math.max((xMax - xMin) / (2 * TAN * ASPECT), (yTop - yBot) / (2 * TAN)), d0 = Math.max(dReq, dFit);
    for (const sc of [1, 1.12, 1.25, 1.45, 1.7]) for (const rise of [0, .15, .3, .5, .8]) for (const dx of [0, .25, -.25, .5, -.5]) {
      const cam: Cam = {pos: [T[0] + dx, T[1] + rise, T[2] + d0 * sc], look: [T[0], T[1] - rise * .15, T[2]], fov: FOV};
      const m = measure(set, cam, pts, d0 * sc); total++;
      const cost = (sc - 1) * 1.0 + rise * 1.2 + Math.abs(dx) * .8 + (st.dx || st.dz ? .6 + Math.hypot(st.dx, st.dz) * .25 : 0) - (prefer && st.name === prefer ? .5 : 0);   // continuity: stay on the same side of the furniture as the previous shot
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
