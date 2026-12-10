// V5.4 QC additions (pure): the environment's real geometry for camera clearance / line of sight, and two new checks.
//  envBoxes   - collider boxes of the run's family layout (buildings, walls, trees, poles, furniture, construction,
//               parked vehicles) + moving vehicles at this frame; used by the V5.3 occluder list (camera inside
//               geometry, face behind geometry)
//  prop-hidden   - an ACTIVE prop (target of an action happening now) hidden behind set geometry, a vehicle or a body
//  utensil-face  - a held ladle's handle crossing a prominent face on screen (the V5.3.1 "ladle / cheek" issue)
import {buildLayout, FAMILY} from '../env/families.ts';
import {vehicleAt, VEHICLE_SIZE} from '../world/world.ts';
import type {VehicleTrack} from '../world/world.ts';
import {project, ASPECT} from '../../m6/rig/camera.ts';
import type {Cam, V3} from '../../m6/rig/camera.ts';
import {propWorld, poseAt, propState} from '../../m4/rig/performer.ts';

export type Env54Run = {key: string; seed: number; timeOfDay: string; weather: string; vehicles: VehicleTrack[]; extras: string[]};
export type Env54 = {mode: 'v54' | 'legacy'; seed: number; preset: string; runs: Record<string, Env54Run>};
export type Box = {min: V3; max: V3; name: string};
const cache = new Map<string, Box[]>();

export function envBoxes(story: {env54?: Env54}, run: {key: string; location: string}, frame: number, margin = 0): Box[] {
  const e = story.env54?.runs?.[run.key];
  if (!e || story.env54!.mode !== 'v54' || !FAMILY[e.key]) return [];
  const k = `${e.key}|${e.seed}|${e.timeOfDay}|${e.weather}`;
  if (!cache.has(k)) cache.set(k, buildLayout(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather}).colliders.map(c => ({name: `${c.kind} ${c.name}`, min: c.min, max: c.max})));
  const out = cache.get(k)!.map(b => margin ? {name: b.name, min: [b.min[0] - margin, b.min[1] - margin, b.min[2] - margin] as V3, max: [b.max[0] + margin, b.max[1] + margin, b.max[2] + margin] as V3} : b);
  for (const v of e.vehicles) {
    const at = vehicleAt(v, frame); if (!at) continue;
    const [L, H, W] = VEHICLE_SIZE[v.kind], c = Math.abs(Math.cos(at.yaw)), s = Math.abs(Math.sin(at.yaw));
    const hx = (L * s + W * c) / 2, hz = (L * c + W * s) / 2;
    out.push({name: `vehicle ${v.id} (${v.kind})`, min: [at.p[0] - hx, 0, at.p[2] - hz], max: [at.p[0] + hx, H, at.p[2] + hz]});
  }
  return out;
}

const segHit = (a: V3, b: V3, box: Box) => {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) {if (a[k] < box.min[k] || a[k] > box.max[k]) return false; continue;}
    let u = (box.min[k] - a[k]) / d, v = (box.max[k] - a[k]) / d; if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return false;
  }
  return t1 > .001 && t0 < .97;      // the last 3% of the ray (the prop's own surface) does not count
};
type FaceBox = {id: string; x: number; y: number; r: number; depth: number};
type Act = {actor?: string; verb: string; target?: string; start?: number; end?: number};
type V54Violation = {kind: 'prop-hidden' | 'utensil-face'; frame: number; actor?: string; need: object; depth: number; detail: string};

/** st: the V5.1/V5.3 frame state; list: protected faces (extras already excluded). */
export function checks54(story: {env54?: Env54}, st: any, frame: number, cam: Cam, list: FaceBox[], travelling: boolean, zoom: number, prominent: number): V54Violation[] {
  const out: V54Violation[] = [], shot = st.shot;
  const boxes: Box[] = envBoxes(story, st.run, frame);
  // bodies (torso + head) of every character as occluders, like V5.3.1 face-hidden
  for (const id of st.ids) {
    const a = st.b.actors[id], r = st.poses[id].root, s = a.scale * a.height, h = st.heads[id];
    boxes.push({name: id, min: [r[0] - .2 * s, r[1] + .57 * s, r[2] - .03], max: [r[0] + .2 * s, r[1] + 1.19 * s, r[2] + .03]});
    boxes.push({name: id, min: [h[0] - .3 * s, h[1] - .3 * s, h[2] - .03], max: [h[0] + .3 * s, h[1] + .3 * s, h[2] + .03]});
  }
  if (!travelling) {
    const u = st.u, acts: Act[] = (shot.actions ?? []).filter((a: Act) => a.target && u >= (a.start ?? 0) && u <= (a.end ?? 1));
    for (const a of acts) {
      if (!st.run.visuals.some((v: {id: string}) => v.id === a.target)) continue;
      const p = propWorld(st.b, a.target!, frame, (id: string) => st.poses[id] ?? poseAt(st.b, id, frame)).pos as V3;
      const sp = project(cam, p, zoom);
      if (sp.depth <= .05 || sp.x < 0 || sp.x > 1 || sp.y < 0 || sp.y > 1) continue;
      const holder = propState(st.b, a.target!, frame).holder?.actor;
      const hit = propHiddenBy(cam, p, boxes, [a.actor ?? '', holder ?? '']);
      if (hit) out.push({kind: 'prop-hidden', frame, actor: a.target, need: {}, depth: sp.depth, detail: `active prop ${a.target} (${a.verb}) hidden behind ${hit.name}`});
    }
  }
  // a held ladle: the handle rises ~0.32 m from the hand; it must not cross a prominent face
  for (const v of st.run.visuals) {
    if (v.visual !== 'ladle') continue;
    const p = propWorld(st.b, v.id, frame, (id: string) => st.poses[id] ?? poseAt(st.b, id, frame)).pos as V3;
    for (const f of list) {
      if (f.r < prominent || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) continue;
      if (ladleCrossesFace(cam, p, f, zoom)) out.push({kind: 'utensil-face', frame, actor: f.id, need: {}, depth: f.depth, detail: `${v.id} handle crosses ${f.id}'s face`});
    }
  }
  return out;
}

/** The box (if any) between the camera and point p, ignoring boxes named in `skip` (the actor / holder). */
export function propHiddenBy(cam: Cam, p: V3, boxes: Box[], skip: string[]): Box | undefined {
  // a prop resting on / held over a surface is inside that surface's (conservative) box: that box is its support, not an occluder
  const inside = (b: Box) => p[0] >= b.min[0] && p[0] <= b.max[0] && p[1] >= b.min[1] && p[1] <= b.max[1] && p[2] >= b.min[2] && p[2] <= b.max[2];
  return boxes.find(b => !skip.includes(b.name) && !inside(b) && segHit(cam.pos as V3, p, b));
}
/** Does a ladle held at `hand` (handle rising 0.32 m) cross face f on screen, in front of it? (pure) */
export function ladleCrossesFace(cam: Cam, hand: V3, f: FaceBox, zoom = 1): boolean {
  for (let k = 0; k <= 6; k++) {
    const q = project(cam, [hand[0], hand[1] + .32 * k / 6, hand[2]], zoom);
    if (q.depth <= .05 || q.depth > f.depth + .05) continue;
    if (Math.hypot((q.x - f.x) * ASPECT, q.y - f.y) < .55 * f.r) return true;
  }
  return false;
}

/** V5.4 camera envelope from the family layout's wall colliders (null for legacy sets -> V5.1 ENVELOPE table). */
export function envelope54(story: {env54?: Env54} | undefined, run: {key: string}) {
  const e = story?.env54?.runs?.[run.key];
  if (!e || story!.env54!.mode !== 'v54' || !FAMILY[e.key]) return null;
  const walls = buildLayout(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather}).colliders.filter(c => c.kind === 'wall' && c.min[1] < .1).map(c => {
    const alongX = (c.max[0] - c.min[0]) >= (c.max[2] - c.min[2]);
    return alongX ? {name: c.name, a: [c.min[0], c.max[2]] as [number, number], b: [c.max[0], c.max[2]] as [number, number], top: c.max[1]}
      : {name: c.name, a: [c.max[0], c.min[2]] as [number, number], b: [c.max[0], c.max[2]] as [number, number], top: c.max[1]};
  }).filter(w => w.a[1] < -1);   // walls behind the action (the camera side is open)
  return {minY: .25, walls};
}
