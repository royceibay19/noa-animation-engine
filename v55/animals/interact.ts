// V5.5 human-animal interactions with contact constraints (pure). Each interaction edits the staged scene:
//   follow  - the animal's path is the person's path, delayed and offset behind them; it sits when they stand long
//   pet     - the animal comes beside the person (screen side with room) and stays; the person crouches (small animals)
//             and the hand nearest the animal goes to its back (contact: hand within 8 cm of the back point)
//   feed    - the person carries a bowl, crouches and places it on the ground in front of the animal; the animal walks
//             to the bowl and eats (head at the bowl)
//   carry   - small animals only (length <= 0.55 m): the person crouches, the hand reaches the animal's back and lifts it
//             (an invisible proxy prop carries the animal on the hand socket: performer grab + chest carry pose)
//   rescue  - carry (+ the animal whimpers before it is lifted)
// Unsupported combinations are reported and NOT performed (never claimed).
import {SPECIES, designOf} from './species.ts';
import type {AnimalTrack} from './rig.ts';
import type {ActorDef, Action, PropDef, Hand} from '../rig/performer55.ts';
import {trapezoid} from '../rig/performer55.ts';

export type InteractionKind = 'follow' | 'pet' | 'feed' | 'carry' | 'rescue';
export type Interaction = {kind: InteractionKind; human: string; animal: string; start: number; end: number};
type V3 = [number, number, number];

export function posOn(path: {f: number; x: number; z: number}[], f: number): V3 {
  if (f <= path[0].f) return [path[0].x, 0, path[0].z];
  for (let i = 0; i + 1 < path.length; i++) if (f <= path[i + 1].f) {const u = trapezoid((f - path[i].f) / Math.max(1, path[i + 1].f - path[i].f)); return [path[i].x + (path[i + 1].x - path[i].x) * u, 0, path[i].z + (path[i + 1].z - path[i].z) * u];}
  const l = path[path.length - 1]; return [l.x, 0, l.z];
}
/** Insert a waypoint so the track is at `to` by frame `arrive` (walking from wherever it is at `leave`). */
export function moveAnimal(t: AnimalTrack, to: V3, leave: number, arrive: number) {
  const from = posOn(t.path, leave), keep = t.path.filter(k => k.f < leave);
  const d = Math.hypot(to[0] - from[0], to[2] - from[2]), sp = SPECIES[designOf(t.design).species];
  const need = Math.max(6, Math.round(d / sp.walk * 30));
  const a0 = Math.max(leave, arrive - need);
  t.path = [...keep, {f: leave, x: from[0], z: from[2]}, ...(a0 > leave ? [{f: a0, x: from[0], z: from[2]}] : []), {f: Math.max(a0 + 1, arrive), x: to[0], z: to[2]}];
  t.path = t.path.filter((k, i, a) => i === 0 || k.f > a[i - 1].f);
}
const handToward = (from: V3, p: V3): Hand => (p[0] < from[0] ? 'L' : 'R');

export function applyInteractions(actors: ActorDef[], props: PropDef[], tracks: AnimalTrack[], list: Interaction[], frames: number) {
  const report: string[] = [], unsupported: string[] = [];
  for (const it of list) {
    const a = actors.find(x => x.id === it.human), t = tracks.find(x => x.id === it.animal);
    if (!a || !t) {unsupported.push(`${it.kind}: missing ${!a ? 'person ' + it.human : 'animal ' + it.animal}`); continue;}
    const d = designOf(t.design), sp = SPECIES[d.species], L = sp.length * d.size, H = sp.height * d.size;
    const busy = (s: number, e: number) => a.actions.some(x => x.end > s && x.start < e && ['sit', 'stand', 'grab', 'move', 'give', 'receive', 'place', 'count'].includes(x.type));
    const hp = posOn(a.path, it.start), side = hp[0] > 0 ? -1 : 1;     // the animal comes to the side with more room (toward the set centre)
    const crouch = H < .62;                                         // backs lower than ~0.6 m need the person to crouch
    if (it.kind === 'follow') {
      if (sp.flies && !sp.actions.includes('follow')) {unsupported.push(`${it.animal} (${sp.id}) cannot follow on foot - not performed`); continue;}
      const keys = a.path.filter(k => k.f >= it.start - 60 && k.f <= it.end);
      const delay = 18, back = .55 + L * .4;
      const out: {f: number; x: number; z: number}[] = [{f: t.path[0].f, x: t.path[0].x, z: t.path[0].z}];
      let prev = posOn(a.path, it.start);
      for (const k of keys) {
        const p: V3 = [k.x, 0, k.z], dx = p[0] - prev[0], dz = p[2] - prev[2], m = Math.hypot(dx, dz);
        const ux = m > .05 ? dx / m : side, uz = m > .05 ? dz / m : 0;
        // behind the person along their travel direction, on a parallel line 0.35 m further from the camera, so a person
        // who turns back passes the animal instead of walking into it
        out.push({f: Math.max(it.start, k.f) + delay, x: k.x - ux * back, z: k.z - uz * back - .35});
        if (m > .05) prev = p;
      }
      t.path = [...t.path.filter(k => k.f < it.start), ...out.slice(1)].sort((x, y) => x.f - y.f).filter((k, i, arr) => i === 0 || k.f > arr[i - 1].f);
      // sit while the person stands still for more than ~1.5 s
      for (let i = 1; i < t.path.length; i++) {const g = t.path[i].f - t.path[i - 1].f, same = Math.hypot(t.path[i].x - t.path[i - 1].x, t.path[i].z - t.path[i - 1].z) < .05; if (same && g > 45 && sp.actions.includes('sit')) t.actions.push({type: 'sit', start: t.path[i - 1].f + 8, end: t.path[i].f - 4});}
      report.push(`${it.animal} follows ${it.human} f${it.start}-${it.end} (${delay} frames behind, ${back.toFixed(2)} m back)`);
      continue;
    }
    if (busy(it.start, it.end)) {unsupported.push(`${it.kind} ${it.animal}: ${it.human}'s hands are busy f${it.start}-${it.end} - not performed`); continue;}
    // the animal stands beside the person, facing them, its head ~0.32 m from the person's centre (within arm reach)
    const spot: V3 = [hp[0] + side * (.32 + L * .5), 0, hp[2] - .28];
    const approach = it.start + 4;
    if (it.kind !== 'feed') moveAnimal(t, spot, Math.max(t.path[0].f, it.start - 40), approach);
    const gy = t.groundY ?? 0, headTop: V3 = [spot[0] - side * L * .45, gy + sp.headH * d.size * .97, spot[2]];
    const backPt: V3 = [spot[0] - side * L * .05, gy + H * .78, spot[2]];
    const hand = handToward(hp, spot);
    const dur = it.end - it.start;
    if (it.kind === 'pet') {
      if (crouch) a.actions.push({type: 'sit', seatY: .34, start: it.start, end: it.start + 12} as Action, {type: 'stand', start: it.end - 12, end: it.end} as Action);
      a.actions.push({type: 'move', at: [headTop[0], headTop[1] + .03, headTop[2]], hand, start: it.start + 8, end: it.end - 10} as Action);
      t.actions.push({type: 'look', start: approach - 8, end: it.end, target: [hp[0], 1, hp[2]]});
      a.yaw = [...(a.yaw ?? []), {f: it.start, v: side > 0 ? .4 : -.4}, {f: it.end, v: side > 0 ? .4 : -.4}, {f: it.end + 15, v: 0}].sort((x, y) => x.f - y.f);
      t.actions.push({type: sp.actions.includes('sit') ? 'sit' : 'rest', start: approach + 2, end: it.end}, ...(sp.actions.includes('wag') ? [{type: 'wag' as const, start: it.start + 14, end: it.end}] : sp.actions.includes('purr') ? [{type: 'purr' as const, start: it.start + 14, end: it.end}] : []));
      report.push(`${it.human} pets ${it.animal} (${sp.id}) on the head with the ${hand === 'L' ? 'right' : 'left'} hand${crouch ? ', crouching' : ''}; contact point ${headTop.map(v => v.toFixed(2)).join(', ')}`);
    } else if (it.kind === 'feed') {
      if (!sp.actions.includes('eat')) {unsupported.push(`feed ${it.animal}: ${sp.id} cannot eat - not performed`); continue;}
      const bowl = `bowl_${t.id}`, ground: V3 = [hp[0] + side * .32, gy + .035, hp[2] - .22];
      props.push({id: bowl, kind: 'bowl', rest: ground, heldBy: {actor: a.id, hand}, carry: 'side', holdOffset: [0, -.05, .03], from: it.start});
      a.actions.push({type: 'sit', seatY: .34, start: it.start, end: it.start + 12} as Action, {type: 'place', prop: bowl, at: ground, hand, start: it.start + 6, end: it.start + 30} as Action, {type: 'stand', start: it.start + 32, end: it.start + 46} as Action);
      const eatAt: V3 = [ground[0] + side * (L * .55 + .04), 0, ground[2] - .02];
      moveAnimal(t, eatAt, Math.max(t.path[0].f, it.start), it.start + 40);
      t.actions.push({type: 'eat', start: it.start + 42, end: it.end, target: ground});
      report.push(`${it.human} places a bowl at ${ground.map(v => v.toFixed(2)).join(', ')} with the ${hand === 'L' ? 'right' : 'left'} hand; ${it.animal} eats from it f${it.start + 42}-${it.end}`);
    } else if (it.kind === 'carry' || it.kind === 'rescue') {
      if (L > .56 || !sp.actions.includes('carried')) {unsupported.push(`${it.kind} ${it.animal}: a ${sp.id} is too big to carry in this rig - not performed`); continue;}
      const proxy = `animal:${t.id}`;
      props.push({id: proxy, kind: 'animal', rest: backPt, carry: 'chest', holdOffset: [0, -.02, .05]});
      if (it.kind === 'rescue' && sp.actions.includes('whimper')) t.actions.push({type: 'whimper', start: Math.max(0, it.start - 20), end: it.start + 8});
      a.actions.push({type: 'sit', seatY: .34, start: it.start, end: it.start + 12} as Action,
        {type: 'grab', prop: proxy, hand, hold: 'chest', start: it.start + 8, end: it.start + 36} as Action, {type: 'stand', start: it.start + 34, end: it.start + 48} as Action);
      const fc = Math.round(it.start + 8 + 28 * .55);
      t.carried = [...(t.carried ?? []), {actor: a.id, hand, from: fc, to: frames}];   // held until the scene ends (no put-down verb yet)
      report.push(`${it.human} lifts ${it.animal} with the ${hand === 'L' ? 'right' : 'left'} hand at f${fc} and carries it at the chest to the end of the scene`);
    }
  }
  return {report, unsupported};
}
