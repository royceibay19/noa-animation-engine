// V5.4 living world (pure, deterministic from the seed): background pedestrians, context activities and vehicles
// for one staged location run. Background people are ordinary performer actors (same rig, planted feet) whose ids
// start with "extra"; they never act in the story, never use a design the story uses, stay on background paths
// (behind every story mark), keep their distance from each other and from story actors, and are bounded per preset.
import type {ActorDef} from '../../m4/rig/performer.ts';
import type {Layout, Path, V3} from '../env/builder.ts';
import {Rand} from '../env/builder.ts';

export type Preset = {name: 'draft' | 'standard' | 'high'; extras: number; vehicles: number; rain: number; anims: boolean; shadowMap: number};
export const PRESETS: Record<Preset['name'], Preset> = {
  draft: {name: 'draft', extras: 0, vehicles: 0, rain: 150, anims: false, shadowMap: 1024},
  standard: {name: 'standard', extras: 3, vehicles: 2, rain: 400, anims: true, shadowMap: 2048},
  high: {name: 'high', extras: 5, vehicles: 3, rain: 700, anims: true, shadowMap: 2048},
};
export const BUILTIN_EXTRA_DESIGNS = ['sam', 'mia', 'alex', 'emma', 'james'];
export type VehicleKind = 'jeepney' | 'tricycle' | 'car';
export type VehicleTrack = {id: string; kind: VehicleKind; lane: string; from: V3; to: V3; f0: number; f1: number; color: string};
/** Context activities per family: standing / seated background people at fixed spots (x, z, seated, facing note). */
const SPOTS: Record<string, {x: number; z: number; seatY?: number; what: string}[]> = {
  sari_sari_store: [{x: 0, z: -1.28, what: 'vendor behind the counter'}],   // background vendor: clear of the counter (story vendors use the -1.18 mark for reach)
  market: [{x: -2.3, z: -1.55, what: 'vendor at a stall'}, {x: 2.3, z: -1.45, what: 'vendor at a stall'}, {x: -.2, z: -4.7, what: 'vendor at a back stall'}],
  gov_office: [{x: -1.6, z: -1.55, seatY: .45, what: 'clerk at a back desk'}, {x: 2.0, z: -1.55, seatY: .45, what: 'clerk at a back desk'}],
  classroom: [{x: -2.0, z: -.6, seatY: .45, what: 'student'}, {x: 2.0, z: -.6, seatY: .45, what: 'student'}, {x: -2.8, z: .4, seatY: .45, what: 'student'}, {x: 2.8, z: .4, seatY: .45, what: 'student'}],
  hospital_ward: [{x: -2.1, z: -1.15, seatY: .55, what: 'patient sitting on a bed'}],
  polling_area: [{x: 2.3, z: -.05, what: 'voter in the queue'}, {x: 2.95, z: -.05, what: 'voter in the queue'}, {x: -1.3, z: -1.2, seatY: .45, what: 'voter at a voting table'}],
  flood_control_site: [{x: 2.2, z: -1.35, what: 'worker beside the unfinished wall'}],
};
const VEHICLES: Record<string, VehicleKind[]> = {barangay_street: ['tricycle', 'jeepney'], market: ['jeepney', 'tricycle', 'car'], riverbank: ['jeepney', 'car'], flood_control_site: ['jeepney', 'tricycle']};

export type WorldInput = {family: string; layout: Layout; seed: number; from: number; to: number; preset: Preset; storyActors: {id: string; character: string; path: {f: number; x: number; z: number}[]}[]; usedDesigns: string[]; marksZ: number; marksX?: number[]};
/** A background spot is allowed BEHIND every story mark, or far enough to the SIDE to stay out of the camera corridor. */
export const LATERAL = 1.4;
export type WorldPlan = {extras: ActorDef[]; vehicles: VehicleTrack[]; log: string[]};

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const posOn = (p: {f: number; x: number; z: number}[], f: number): V3 => {let k = p[0]; for (const q of p) if (q.f <= f) k = q; const i = p.indexOf(k), n = p[i + 1]; if (!n) return [k.x, 0, k.z]; const u = Math.max(0, Math.min(1, (f - k.f) / Math.max(1, n.f - k.f))); return [k.x + (n.x - k.x) * u, 0, k.z + (n.z - k.z) * u];};

export function planWorld(w: WorldInput): WorldPlan {
  const R = new Rand(w.seed ^ 0x77f1), log: string[] = [], extras: ActorDef[] = [], vehicles: VehicleTrack[] = [];
  const designs = BUILTIN_EXTRA_DESIGNS.filter(d => !w.usedDesigns.includes(d));
  let budget = Math.min(w.preset.extras, designs.length);
  const pickDesign = () => designs.splice(R.int(0, designs.length - 1), 1)[0];
  const okAt = (p: V3, f: number, me?: ActorDef, seated = false) => {
    for (const a of w.storyActors) if (dist(posOn(a.path, f), p) < .9) return false;
    for (const e of extras) if (e !== me && dist(posOn(e.path, f), p) < .6) return false;
    if (seated) return true;                       // seated people sit ON furniture (beds, chairs at desks)
    return !w.layout.colliders.some(c => c.min[1] < 1 && p[0] > c.min[0] - .15 && p[0] < c.max[0] + .15 && p[2] > c.min[2] - .15 && p[2] < c.max[2] + .15);
  };
  const base = (id: string, character: string, path: {f: number; x: number; z: number}[], seatY?: number): ActorDef =>
    ({id, character, scale: .8, height: character === 'emma' ? .85 : character === 'sam' ? .92 : character === 'mia' ? .9 : character === 'james' ? .98 : 1, seed: R.int(1, 1e6), path, emotions: [{f: w.from, e: 'neutral'}], actions: [], surface: 'ground', present: [w.from, w.to], ...(seatY ? {sitting: {seatY}} : {})} as ActorDef);
  // 1) context activities (fixed spots)
  for (const s of SPOTS[w.family] ?? []) {
    if (budget <= 0) break;
    const p: V3 = [s.x, 0, s.z];
    const side = Math.min(...(w.marksX ?? [0]).map(x => Math.abs(x - s.x)));
    if (s.z > w.marksZ - .45 && side < LATERAL) {log.push(`skip spot "${s.what}": in front of / beside the story marks`); continue;}
    const e = base(`extra${extras.length + 1}`, pickDesign(), [{f: w.from, x: s.x, z: s.z}], s.seatY);
    let ok = true; for (let f = w.from; f < w.to; f += 6) if (!okAt(p, f, e, !!s.seatY)) {ok = false; break;}
    if (!ok) {log.push(`skip spot "${s.what}": too close to a story actor or set geometry`); designs.push(e.character); continue;}
    extras.push(e); budget--; log.push(`${e.id} (${e.character}): ${s.what} at (${s.x}, ${s.z})`);
  }
  // 2) pedestrians on background paths (ping-pong walk at 0.9-1.2 m/s, start offsets from the seed)
  const paths = w.layout.paths.filter(p => p.pts.every(q => q[2] <= w.marksZ - .45));
  for (const pth of paths) {
    if (budget <= 0) break;
    const len = dist(pth.pts[0], pth.pts[pth.pts.length - 1]), speed = R.range(.9, 1.2), legF = Math.round(len / speed * 30);
    for (let attempt = 0; attempt < 6 && budget > 0; attempt++) {
      const phase = R.range(0, 1), dir = R.chance(.5), e = base(`extra${extras.length + 1}`, '', []);
      const a = dir ? pth.pts[0] : pth.pts[pth.pts.length - 1], b = dir ? pth.pts[pth.pts.length - 1] : pth.pts[0];
      const path: {f: number; x: number; z: number}[] = [];
      let f = w.from - Math.round(phase * legF), there = false;
      while (f < w.to + legF) {const p = there ? b : a, q = there ? a : b; path.push({f, x: p[0], z: p[2]}); path.push({f: f + legF, x: q[0], z: q[2]}); f += legF + 20; path.push({f, x: q[0], z: q[2]}); there = !there;}
      e.path = path.filter((p, i, arr) => i === 0 || p.f > arr[i - 1].f).map(p => ({...p, f: Math.max(w.from, p.f)})).filter((p, i, arr) => i === 0 || p.f > arr[i - 1].f);
      let ok = true; for (let ff = w.from; ff < w.to; ff += 4) if (!okAt(posOn(e.path, ff), ff, e)) {ok = false; break;}
      if (!ok) continue;
      e.character = pickDesign(); extras.push(e); budget--; log.push(`${e.id} (${e.character}): walks "${pth.name}" at ${speed.toFixed(2)} m/s`);
      break;
    }
  }
  // 3) vehicles on background lanes, one at a time per lane (no overlap), deterministic schedule
  const kinds = VEHICLES[w.family] ?? [];
  for (const lane of w.layout.lanes) {
    if (!kinds.length) break;
    let f = w.from + R.int(0, 30);
    while (f < w.to && vehicles.length < w.preset.vehicles) {
      const kind = R.pick(kinds), speed = kind === 'jeepney' ? R.range(4, 5.5) : kind === 'tricycle' ? R.range(3, 4) : R.range(5, 7);
      const len = dist(lane.pts[0], lane.pts[lane.pts.length - 1]), dur = Math.round(len / speed * 30), fwd = R.chance(.5);
      vehicles.push({id: `vehicle${vehicles.length + 1}`, kind, lane: lane.name, from: fwd ? lane.pts[0] : lane.pts[lane.pts.length - 1], to: fwd ? lane.pts[lane.pts.length - 1] : lane.pts[0], f0: f, f1: f + dur,
        color: R.pick(kind === 'jeepney' ? ['#c8d4dc', '#e8c14a', '#d9483b', '#3a7cc0'] : kind === 'tricycle' ? ['#2f6fb0', '#c43b30', '#2f8a4f'] : ['#e8e8e4', '#7d8790', '#b03a2e'])});
      log.push(`vehicle${vehicles.length} ${kind} on "${lane.name}" f${f}-${f + dur}`);
      f += dur + R.int(20, 60);              // gap: the next vehicle enters after this one left the lane
    }
  }
  return {extras, vehicles, log};
}

/** Vehicle position (and heading) at frame f, or null when it is not on the lane. */
export function vehicleAt(v: VehicleTrack, f: number): {p: V3; yaw: number} | null {
  if (f < v.f0 || f > v.f1) return null;
  const u = (f - v.f0) / (v.f1 - v.f0);
  return {p: [v.from[0] + (v.to[0] - v.from[0]) * u, 0, v.from[2] + (v.to[2] - v.from[2]) * u], yaw: Math.atan2(v.to[0] - v.from[0], v.to[2] - v.from[2])};
}
export const VEHICLE_SIZE: Record<VehicleKind, V3> = {jeepney: [4.6, 2.3, 1.8], tricycle: [1.7, 1.5, 1.2], car: [4.0, 1.5, 1.7]};
export type {Path};
