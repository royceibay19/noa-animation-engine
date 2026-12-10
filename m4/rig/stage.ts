// M4 staging compiler (pure): validated M1 plan + compiled shot frames -> M3 performer scenes, with NO
// per-story code. Uses only the location library, prop library and verb rules below.
import type {Scene, ActorDef, PropDef, Action, V3, Hand} from './performer.ts';
import {LOCATIONS, locationKey} from './locations.ts';
import type {LocationDef, Anchor, Mark} from './locations.ts';
import {propSpec} from './propLibrary.ts';

// ------------------------------------------------------------------ input / output types
export type PlanAction = {actor: string; verb: string; target?: string; to?: string; start: number; end: number; effect?: {prop: string; holder: string | null; state?: string}};
export type PlanShot = {
  id: string; startFrame: number; endFrame: number; purpose: string;
  beat: {emotion: string; intensity: number};
  location: {id: string; layout: string; timeOfDay: string; weather: string};
  cast: {role: string; position: string}[]; props: {id: string; holder: string | null; state?: string}[];
  actions: PlanAction[]; camera: {size: string; angle: string; move: string; subject: string; screenPos: string};
  continuity?: {timeJump?: boolean};
};
export type StageInput = {story: string; cast: {role: string; character: string}[]; shots: PlanShot[]};
export type Subject = V3 | string | {mix: [string, string, number]};
export type VisualProp = {id: string; visual: string; text?: string; state?: string; placeholder?: boolean};
export type VisualEvent = {prop: string; f: number; key: string; to: number; ramp: number};
export type StagedRun = {
  key: string; location: string; set: string; lightingEnv: string; timeOfDay: string; waterY?: number;
  from: number; to: number; scene: Scene; ambience: {id: string; gain: number}[];
  subjects: Record<string, Subject>;           // per shot id: what the camera frames
  panFrom: Record<string, Subject>;            // per shot id (pan moves start on the previous subject)
  visuals: VisualProp[]; visualEvents: VisualEvent[];
};
export type StageReport = {unsupported: string[]; unmappedVerbs: string[]; placeholders: string[]; adjustments: string[]};

// V4 cast heights (CharacterRegistry) - character library data, not story data.
const HEIGHT: Record<string, number> = {noa: 1, sam: .92, mia: .90, alex: 1.0, emma: .85, james: .98};
const CHILD_ROLE = /child|kid|student|son|daughter|boy|girl/i;
const FPS = 30;
/** Minimum frames per performer action so hands never have to move unnaturally fast (plan fractions can be short). */
const MIN_FRAMES: Record<string, number> = {grab: 26, give: 22, receive: 22, place: 18, move: 22, flip: 34, tap: 30, point: 24, react: 26, hesitate: 26, refuse: 26, offer: 22, look: 10, stand: 14, sit: 16, count: 40};
const WALK_MAX = 1.2; // m/s: anything faster would read as running

// ------------------------------------------------------------------ geometry helpers
const dist2 = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991;
/** World shoulder position and usable reach for an actor standing (or seated) at `pos`. */
function shoulderOf(a: ActorDef, pos: V3, hand: Hand, seated: boolean) {
  const x = pos[0] + (hand === 'L' ? -1 : 1) * .196 * a.height * a.scale;
  let y = (2.18 - (556 + (250 - 556) * a.height) / 250) * a.scale;
  if (seated && a.sitting) {const hip = (2.18 - a.sitting.seatY / a.scale) * 250; y -= Math.max(0, hip - 365) * .004 * a.scale;}
  return {at: [x, y, pos[2]] as V3, reach: .508 * a.height * a.scale * .85};
}
const reachable = (a: ActorDef, pos: V3, hand: Hand, p: V3, seated: boolean) => {
  const s = shoulderOf(a, pos, hand, seated);
  return Math.hypot(p[0] - s.at[0], p[1] - s.at[1]) <= s.reach && Math.abs(p[2] - pos[2]) <= .4;
};
const handToward = (from: V3, p: V3): Hand => (p[0] < from[0] ? 'L' : 'R');

// ------------------------------------------------------------------ compiler
export function stage(input: StageInput): {runs: StagedRun[]; report: StageReport} {
  const report: StageReport = {unsupported: [], unmappedVerbs: [], placeholders: [], adjustments: []};
  const runs: StagedRun[] = [];
  // 1) group consecutive shots by location (continuity inside a run)
  const groups: PlanShot[][] = [];
  for (const sh of input.shots) {
    const k = locationKey(sh.location.id, sh.location.layout);
    const g = groups[groups.length - 1];
    if (g && locationKey(g[0].location.id, g[0].location.layout) === k) g.push(sh); else groups.push([sh]);
  }
  const charOf = (role: string) => input.cast.find(c => c.role === role)?.character;

  for (const [gi, shots] of groups.entries()) {
    const key = locationKey(shots[0].location.id, shots[0].location.layout);
    const loc: LocationDef | undefined = LOCATIONS[key];
    if (!loc) {report.unsupported.push(`location ${key} (shots ${shots.map(s => s.id).join(', ')})`); continue;}
    const from = shots[0].startFrame, to = shots[shots.length - 1].endFrame;

    // 2) actors: presence, mark (first appearance keeps its world mark for continuity)
    const roles = [...new Set(shots.flatMap(s => s.cast.map(c => c.role)))];
    const presence = Object.fromEntries(roles.map(r => {
      const sh = shots.filter(s => s.cast.some(c => c.role === r));
      return [r, [sh[0].startFrame, sh[sh.length - 1].endFrame] as [number, number]];
    }));
    const markOf: Record<string, {name: string; mark: Mark}> = {};
    for (const sh of shots) for (const c of sh.cast) {
      if (markOf[c.role]) continue;
      const overlapping = Object.entries(markOf).filter(([r]) => presence[r][0] < presence[c.role][1] && presence[c.role][0] < presence[r][1]).map(([, m]) => m.name);
      const want = (c.position in loc.marks ? c.position : 'center') as keyof LocationDef['marks'];
      let name: string = want;
      if (overlapping.includes(name)) {
        const free = (Object.keys(loc.marks) as (keyof LocationDef['marks'])[]).filter(n => n !== 'offscreen' && !overlapping.includes(n));
        name = free.sort((a, b) => dist2(loc.marks[a].pos, loc.marks[want].pos) - dist2(loc.marks[b].pos, loc.marks[want].pos))[0] ?? want;
        report.adjustments.push(`${c.role}: mark ${want} taken in ${key}, using ${name}`);
      }
      markOf[c.role] = {name, mark: loc.marks[name as keyof LocationDef['marks']]};
    }
    const actors: ActorDef[] = roles.map(r => {
      const ch = charOf(r) ?? 'noa';
      if (HEIGHT[ch] === undefined) report.unsupported.push(`character design "${ch}" (role ${r})`);
      const scale = CHILD_ROLE.test(r) ? .62 : .8;
      const m = markOf[r].mark;
      return {id: r, character: ch, scale, height: HEIGHT[ch] ?? 1, seed: hash(input.story + r), path: [{f: from, x: m.pos[0], z: m.pos[2]}],
        emotions: [{f: from, e: 'neutral'}], actions: [], surface: loc.surface, present: presence[r],
        ...(m.seatY ? {sitting: {seatY: m.seatY * scale / .8}} : {})};
    });
    const A = Object.fromEntries(actors.map(a => [a.id, a]));
    const yawKeys: Record<string, {f: number; v: number}[]> = Object.fromEntries(roles.map(r => [r, []]));

    // position timeline helpers (paths are keyframed; standing/sitting tracked)
    const posAt = (a: ActorDef, f: number): V3 => {let k = a.path[0]; for (const p of a.path) if (p.f <= f) k = p; return [k.x, 0, k.z];};
    const seatedAt = (a: ActorDef, f: number) => !!a.sitting && !a.actions.some(x => x.type === 'stand' && x.start <= f);
    const moveTo = (a: ActorDef, dest: V3, arrive: number, earliest: number, why: string) => {
      const here = posAt(a, arrive);
      const d = dist2(here, dest); if (d < .05) return arrive;
      let start = arrive - Math.max(24, Math.round(d / .8 * FPS)); // calm approach walk (0.8 m/s)
      if (seatedAt(a, arrive)) {const st = Math.max(earliest, start - 14); a.actions.push({type: 'stand', start: st, end: st + 14} as Action); start = st + 14;}
      if (start < earliest) {arrive += earliest - start; start = earliest;}
      a.path.push({f: start, x: here[0], z: here[2]}, {f: arrive, x: dest[0], z: dest[2]});
      a.path.sort((p, q) => p.f - q.f);
      report.adjustments.push(`${a.id} walks ${d.toFixed(2)} m to ${why} (f${start}-${arrive})`);
      return arrive;
    };

    // 3) props: plan props + location dressing, placed automatically near their user
    const props: PropDef[] = [], visuals: VisualProp[] = [], visualEvents: VisualEvent[] = [];
    const placed: V3[] = [];
    const userOf = (pid: string) => {for (const sh of shots) for (const a of sh.actions) if (a.target === pid || a.effect?.prop === pid) return a.actor; return undefined;};
    const placeOn = (anchorTypes: string[], near: V3, hand: Hand, beside = false): V3 | null => {
      const cands = Object.values(loc.anchors).filter(an => anchorTypes.includes(an.type));
      let best: V3 | null = null, bestD = Infinity;
      for (const an of cands) {
        const pt = closestOn(an, beside ? [near[0] + (hand === 'L' ? -.6 : .6), near[1], near[2] - .15] : [near[0] + (hand === 'L' ? -.22 : .22), near[1], near[2] + .35]);
        for (let tries = 0; tries < 8; tries++) {
          const p: V3 = [pt[0] + (tries % 2 ? 1 : -1) * Math.ceil(tries / 2) * .13, pt[1], pt[2]];
          if (!onAnchor(an, p) || placed.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < .12 && Math.abs(q[1] - p[1]) < .2)) continue;
          const d = Math.hypot(p[0] - near[0], p[2] - near[2]);
          if (d < bestD) {bestD = d; best = p;}
          break;
        }
      }
      if (best) placed.push(best);
      return best;
    };
    const addProp = (pid: string, holder: string | null, state: string | undefined, dressingOffset?: V3) => {
      if (props.some(p => p.id === pid)) return;
      const {spec, known} = propSpec(pid);
      if (!known) report.placeholders.push(`prop "${pid}" has no visual yet (labeled placeholder)`);
      const user = holder ?? userOf(pid);
      const ua = user ? A[user] : undefined;
      const near = ua ? posAt(ua, from) : loc.marks.center.pos;
      let rest: V3 = [near[0], .8, near[2] + .3];
      if (dressingOffset) rest = [dressingOffset[0], loc.anchors[Object.keys(loc.anchors).find(k => spec.anchor.includes(loc.anchors[k].type)) ?? '']?.center[1] ?? 0, dressingOffset[2]];
      else if (!holder) {
        const fixed = Object.values(loc.anchors).find(an => spec.anchor.includes(an.type) && (an.type === 'sign' || an.type === 'billboard' || an.type === 'wall'));
        // look ahead: if the plan later hands this prop to someone, put it on that person's side of the user
        const handOver = shots.flatMap(sh => sh.actions).find(x => ['hand-over', 'give'].includes(x.verb.toLowerCase()) && (x.target === pid || x.effect?.prop === pid) && x.actor === user);
        const receiver = handOver ? (handOver.to ?? handOver.effect?.holder ?? undefined) : undefined;
        const hint: Hand = receiver && A[receiver] ? handToward(near, posAt(A[receiver], from)) : 'R';
        rest = fixed ? fixed.center : (placeOn(spec.anchor, [near[0], .8, near[2]], hint, !!spec.beside) ?? rest);
        if (spec.anchor.includes('ground') && !fixed) rest = [rest[0], .05, rest[2]];
      }
      if (holder && !A[holder]) {report.adjustments.push(`${pid}: holder ${holder} not in ${key}; resting instead`);}
      const heldBy = holder && A[holder] ? {actor: holder, hand: 'R' as Hand} : undefined;
      props.push({id: pid, kind: spec.kind, rest, holdOffset: spec.holdOffset, carry: spec.carry, ...(heldBy ? {heldBy} : {})});
      visuals.push({id: pid, visual: spec.visual, ...(spec.text && state ? {text: state} : {}), ...(state ? {state} : {}), ...(!known ? {placeholder: true} : {})});
    };
    for (const sh of shots) for (const p of sh.props) addProp(p.id, p.holder, p.state);
    for (const d of loc.dressing ?? []) addProp(d.id, null, d.state, d.offset); // without offset: auto-placed (verbs may re-place it)

    // carried "over head / high" state -> holdHigh for as long as the holder is present
    for (const sh of shots) for (const p of sh.props) if (p.holder && A[p.holder] && /over\s*head|held high|overhead/i.test(p.state ?? '')) {
      const a = A[p.holder];
      if (!a.actions.some(x => x.type === 'holdHigh')) a.actions.push({type: 'holdHigh', prop: p.id, start: presence[a.id][0] - 12, end: presence[a.id][1] + 10} as Action);
    }

    // 4) verbs -> performer actions
    for (const sh of shots) {
      const s = sh.startFrame, e = sh.endFrame;
      const inShot = sh.cast.map(c => c.role);
      for (const pa of sh.actions) {
        const a = A[pa.actor];
        if (!a) {report.adjustments.push(`${sh.id}: actor ${pa.actor} not in cast`); continue;}
        let a0 = s + Math.round(pa.start * (e - s)), a1 = s + Math.round(pa.end * (e - s));
        if (a1 - a0 < 14) {a1 = Math.min(e, a0 + 14); if (a1 - a0 < 14) a0 = Math.max(s, a1 - 14);}
        a.emotions.push({f: a0, e: sh.beat.emotion});
        const here = () => posAt(a, a0);
        const propPos = (pid: string): V3 | null => {const p = props.find(x => x.id === pid); return p ? p.rest : null;};
        const holderOf = (pid: string) => {
          let h = props.find(x => x.id === pid)?.heldBy?.actor;
          for (const x of actors) for (const act of x.actions) if ((act.type === 'give' && act.prop === pid && act.start < a0)) h = act.to;
          return h;
        };
        const other = () => inShot.find(r => r !== pa.actor && A[r]) ?? roles.find(r => r !== pa.actor);
        const targetPoint = (): V3 | string | null => {
          if (pa.target && A[pa.target]) return pa.target;
          if (pa.target && propPos(pa.target)) return pa.target;
          const o = other(); if (o && inShot.includes(o)) return o;
          const subj = sh.camera.subject;
          if (subj !== pa.actor && loc.subjects[subj]) return loc.subjects[subj];
          return loc.interior ?? null;
        };
        const ensureReach = (p: V3, hand: Hand, why: string) => {
          if (reachable(a, here(), hand, p, seatedAt(a, a0))) return;
          const an = Object.values(loc.anchors).find(x => onAnchor(x, p, .15));
          const access = an && an.access.length ? an.access.filter(q => reachable(a, q, handToward(q, p), p, false)).sort((x, y) => dist2(x, here()) - dist2(y, here()))[0] : undefined;
          const dest: V3 = access ?? [p[0] - (hand === 'L' ? -.25 : .25), 0, p[2] + .3];
          const arrive = moveTo(a, dest, a0, s, why);
          if (arrive > a0) {const sh2 = arrive - a0; a0 += sh2; a1 = Math.min(e + 6, a1 + sh2);}
        };
        const verb = pa.verb.toLowerCase();
        /** Give the action at least MIN_FRAMES: extend toward the shot end (+10), then start earlier (>= shot start). */
        const need = (type: string) => {
          const n = MIN_FRAMES[type] ?? 14;
          if (a1 - a0 < n) a1 = Math.min(e + 10, a0 + n);
          if (a1 - a0 < n) a0 = Math.max(s, a1 - n);
        };
        const push = (act: Partial<Action> & {type: Action['type']}) => {need(act.type); a.actions.push({start: a0, end: a1, ...act} as Action);};
        const faceToward = (r: string) => {const t = posAt(A[r], a0); const v = t[0] < here()[0] ? -.35 : .35; yawKeys[a.id].push({f: a0 - 6, v: 0}, {f: a0 + 4, v}, {f: a1, v}, {f: a1 + 10, v: 0});};

        if (verb === 'offer') {
          const to = pa.to ?? other(); if (!to) {report.adjustments.push(`${sh.id}: offer has no recipient`); continue;}
          const prop = pa.target ? props.find(p => p.id === pa.target) : undefined;
          const hand: Hand = prop?.heldBy?.actor === a.id ? prop.heldBy.hand : handToward(here(), posAt(A[to], a0));
          push({type: 'offer', to, hand}); faceToward(to);
        } else if (verb === 'hand-over' || verb === 'give') {
          const pid = pa.target ?? pa.effect?.prop; const to = pa.to ?? pa.effect?.holder ?? other();
          if (!pid || !to || !A[to]) {report.adjustments.push(`${sh.id}: ${verb} lacks prop or recipient`); continue;}
          if (dist2(here(), posAt(A[to], a0)) > .9) moveTo(A[to], [here()[0] + (posAt(A[to], a0)[0] < here()[0] ? -.7 : .7), 0, here()[2]], a0, s, `receive ${pid} from ${a.id}`);
          const p = props.find(x => x.id === pid);
          let giveHand: Hand = p?.heldBy?.actor === a.id ? p.heldBy.hand : handToward(here(), posAt(A[to], a0));
          if (p && holderOf(pid) !== a.id) {
            // pick it up first, with the hand NEAREST the object (no cross-body reach); that hand then gives.
            const pp = propPos(pid)!;
            giveHand = handToward(here(), pp);
            ensureReach(pp, giveHand, `pick up ${pid}`);
            const total = MIN_FRAMES.grab + MIN_FRAMES.give;
            if (a1 - a0 < total) {
              // not enough room in the shot: start the pick-up earlier, after the actor's previous action
              const busyUntil = Math.max(from, ...a.actions.map(x => x.end));
              a1 = Math.min(e + 10, Math.max(a1, a0 + total));
              a0 = Math.max(busyUntil + 2, Math.min(a0, a1 - total));
            }
            const g1 = a0 + Math.max(MIN_FRAMES.grab, Math.round((a1 - a0) * .45));
            a.actions.push({type: 'grab', prop: pid, hand: giveHand, hold: 'chest', start: a0, end: g1} as Action);
            a0 = g1;
          }
          const recvHand: Hand = handToward(posAt(A[to], a0), here());
          // both hands must reach the meeting point (midway between them, chest height): bring the receiver closer
          const meet = (): V3 => {const r = posAt(A[to], a0), h = here(); return [(h[0] + r[0]) / 2, 1.0 * a.scale, Math.max(h[2], r[2]) + .05];};
          if (!reachable(a, here(), giveHand, meet(), false) || !reachable(A[to], posAt(A[to], a0), recvHand, meet(), false)) {
            const side = posAt(A[to], a0)[0] < here()[0] ? -1 : 1;
            let ok = false;
            for (const gap of [.6, .5, .42]) {
              const dest: V3 = [here()[0] + side * gap, 0, here()[2]];
              const m: V3 = [(here()[0] + dest[0]) / 2, 1.0 * a.scale, Math.max(here()[2], dest[2]) + .05];
              if (reachable(a, here(), giveHand, m, false) && reachable(A[to], dest, recvHand, m, false)) {moveTo(A[to], dest, a0, Math.max(from, a0 - 40), `take ${pid} from ${a.id}`); ok = true; break;}
            }
            if (!ok) report.adjustments.push(`${sh.id}: hand-over of ${pid} may be out of reach (giver ${giveHand} hand, receiver ${to})`);
          }
          push({type: 'give', prop: pid, hand: giveHand, to, toHand: recvHand});
          A[to].actions.push({type: 'receive', from: a.id, hand: recvHand, start: a0, end: a1} as Action);
          faceToward(to);
        } else if (verb === 'refuse') {
          const o = other(); push({type: 'refuse', hand: o ? handToward(here(), posAt(A[o], a0)) : 'R'}); if (o) faceToward(o);
        } else if (verb === 'hesitate') {
          const held = props.find(p => p.heldBy && p.heldBy.actor !== a.id);
          const tgt = held?.id ?? other();
          if (!tgt) {push({type: 'react', kind: 'fear'}); continue;}
          const tp = held ? (posAt(A[held.heldBy!.actor], a0)) : posAt(A[tgt], a0);
          push({type: 'hesitate', target: tgt, hand: handToward(here(), tp)});
        } else if (['look', 'look-up', 'turn', 'watch'].includes(verb)) {
          let tg = targetPoint();
          if (verb === 'turn' && !pa.target && (sh.camera.subject === pa.actor || !loc.subjects[sh.camera.subject])) tg = loc.interior ?? tg;
          if (verb === 'look-up' && Array.isArray(tg)) tg = [tg[0], tg[1] + .5, tg[2]];
          if (tg) push({type: 'look', target: tg}); else report.adjustments.push(`${sh.id}: ${verb} had no target`);
          if (typeof tg === 'string' && A[tg]) faceToward(tg);
        } else if (verb === 'inspect' || verb === 'point') {
          const tg = targetPoint();
          if (!tg) {report.adjustments.push(`${sh.id}: ${verb} had no target`); continue;}
          const tp = typeof tg === 'string' ? (propPos(tg) ?? posAt(A[tg], a0)) : tg;
          push({type: 'point', target: tp, hand: handToward(here(), tp)});
          a.actions.push({type: 'look', target: tp, start: a0, end: a1} as Action);
        } else if (['pick-up', 'grab', 'take'].includes(verb)) {
          const pid = pa.target; const pp = pid ? propPos(pid) : null;
          if (!pid || !pp) {report.adjustments.push(`${sh.id}: ${verb} without a known prop`); continue;}
          const hand = handToward(here(), pp); ensureReach(pp, hand, `grab ${pid}`);
          push({type: 'grab', prop: pid, hand, hold: 'chest'});
        } else if (['place', 'put', 'put-down', 'place-object'].includes(verb)) {
          const pid = pa.target ?? pa.effect?.prop; if (!pid) continue;
          const spec = propSpec(pid).spec;
          const at = placeOn(spec.anchor, here(), 'R') ?? [here()[0] + .25, .8, here()[2] + .3];
          ensureReach(at, handToward(here(), at), `place ${pid}`);
          push({type: 'place', prop: pid, at, hand: handToward(here(), at)});
        } else if (verb === 'count-money') {
          const pid = pa.target ?? 'money';
          const spec = propSpec(pid).spec;
          if (spec.multiple) {
            const base = propPos(pid) ?? placeOn(spec.anchor, here(), 'R');
            if (!base) {report.adjustments.push(`${sh.id}: no surface to count ${pid} on`); continue;}
            const hand = handToward(here(), base); ensureReach(base, hand, `count ${pid}`);
            const ids = Array.from({length: spec.multiple}, (_, i) => `${pid}_${i + 1}`);
            const pi = props.findIndex(p => p.id === pid); if (pi >= 0) props.splice(pi, 1);
            const vi = visuals.findIndex(v => v.id === pid); if (vi >= 0) visuals.splice(vi, 1);
            ids.forEach((id, i) => {props.push({id, kind: spec.kind, rest: [base[0] + (i % 2) * .06, base[1], base[2] - Math.floor(i / 2) * .06], holdOffset: spec.holdOffset, carry: 'none'}); visuals.push({id, visual: spec.visual});});
            const stackAt: V3 = [base[0] + (hand === 'R' ? -.16 : .16), base[1], base[2] - .02];
            push({type: 'count', item: 'coin', count: ids.length, coins: ids, stackAt, hand});
          } else {
            const held = props.find(p => p.heldBy?.actor === a.id);
            if (!held) {report.adjustments.push(`${sh.id}: count-money but ${a.id} holds no money`); continue;}
            push({type: 'count', item: 'bill', count: 3, hand: held.heldBy!.hand === 'R' ? 'L' : 'R'});
          }
        } else if (verb === 'serve-food') {
          const cont = pa.target ? propPos(pa.target) : null;
          const ladle = props.find(p => propSpec(p.id).spec.kind === 'utensil' && p.id !== pa.target);
          const plate = props.find(p => p.kind === 'plate');
          if (!cont || !ladle || !plate) {report.adjustments.push(`${sh.id}: serve-food needs container, utensil and plate (location dressing)`); continue;}
          const hand = handToward(here(), cont);
          // dressing placement next to the server, within reach
          ladle.rest = placeOn(['table'], here(), hand) ?? ladle.rest;
          plate.rest = placeOn(['table'], here(), hand === 'R' ? 'L' : 'R') ?? plate.rest;
          // every generated hand target must be reachable (the scoop/serve points sit above the table)
          const scoop: V3 = [cont[0], cont[1] + .16, cont[2]], serveAt: V3 = [plate.rest[0], plate.rest[1] + .14, plate.rest[2]];
          for (const [p, why] of [[ladle.rest, 'grab utensil'], [scoop, 'scoop'], [serveAt, 'serve']] as [V3, string][]) ensureReach(p, hand, why);
          // four steps, each at least its minimum duration
          const minTotal = MIN_FRAMES.grab + MIN_FRAMES.move * 2 + MIN_FRAMES.place;
          if (a1 - a0 < minTotal) {a1 = Math.min(e + 10, a0 + minTotal); if (a1 - a0 < minTotal) a0 = Math.max(s, a1 - minTotal);}
          const q = (k: number) => a0 + Math.round((a1 - a0) * k);
          a.actions.push(
            {type: 'grab', prop: ladle.id, hand, hold: 'chest', start: a0, end: q(.27)} as Action,
            {type: 'move', at: scoop, hand, cue: 'rice_pour', start: q(.27), end: q(.52)} as Action,
            {type: 'move', at: serveAt, hand, cue: 'plate_clink', start: q(.52), end: q(.77)} as Action,
            {type: 'place', prop: ladle.id, at: [ladle.rest[0], ladle.rest[1], ladle.rest[2]], hand, start: q(.77), end: q(1)} as Action);
          visualEvents.push({prop: pa.target!, f: q(.38), key: 'fill', to: .15, ramp: 6}, {prop: plate.id, f: q(.64), key: 'rice', to: 1, ramp: 8});
        } else if (verb === 'turn-object' || verb === 'flip') {
          const pid = pa.target; const pp = pid ? propPos(pid) : null;
          if (!pid || !pp) {report.adjustments.push(`${sh.id}: ${verb} without a known prop`); continue;}
          const hand = handToward(here(), pp); ensureReach([pp[0], pp[1] - .28, pp[2]], hand, `turn ${pid}`);
          push({type: 'flip', prop: pid, hand: handToward(here(), pp)});
          visualEvents.push({prop: pid, f: a0 + Math.round((a1 - a0) * .45), key: 'flip', to: 1, ramp: 14});
        } else if (['stamp', 'tap', 'knock'].includes(verb)) {
          const pp = pa.target ? propPos(pa.target) : null; if (!pp) {report.adjustments.push(`${sh.id}: ${verb} without target`); continue;}
          const hand = handToward(here(), pp); ensureReach(pp, hand, verb);
          push({type: 'tap', target: [pp[0], pp[1] + .02, pp[2]], hand, count: verb === 'knock' ? 2 : 1});
          if (verb === 'stamp') visualEvents.push({prop: pa.target!, f: a0 + Math.round((a1 - a0) * .45), key: 'stamped', to: 1, ramp: 1});
        } else if (['walk', 'wade', 'run'].includes(verb)) {
          const speed = verb === 'run' ? 2.2 : verb === 'wade' ? .45 : 1.0;
          const mark = markOf[a.id].mark.pos;
          if (sh.continuity?.timeJump && loc.entrance && dist2(posAt(a, a0), mark) < .05) {
            // arrives from the direction of the location entrance; starts part-way so it stays a walk (<= WALK_MAX)
            const full = dist2(loc.entrance, mark), canWalk = WALK_MAX * (a1 - a0) / FPS;
            const k = Math.min(1, canWalk / full);
            const start: V3 = [mark[0] + (loc.entrance[0] - mark[0]) * k, 0, mark[2] + (loc.entrance[2] - mark[2]) * k];
            if (k < 1) report.adjustments.push(`${a.id} enters part-way (${(k * full).toFixed(2)} of ${full.toFixed(2)} m) to keep a walking pace`);
            a.path = a.path.filter(p => p.f < a0);
            a.path.push({f: a0, x: start[0], z: start[2]}, {f: a1, x: mark[0], z: mark[2]});
            a.path.sort((p, q) => p.f - q.f);
            if (a.path[0].f >= a0) a.path.unshift({f: from, x: start[0], z: start[2]});
          } else if (loc.path) {
            const [p0, p1] = loc.path, cur = posAt(a, a0);
            const total = dist2(p0, p1), dir: V3 = [(p1[0] - p0[0]) / total, 0, (p1[2] - p0[2]) / total];
            const along = Math.max(0, Math.min(total, (cur[0] - p0[0]) * dir[0] + (cur[2] - p0[2]) * dir[2]));
            const next = Math.min(total, along + speed * (a1 - a0) / FPS);
            const pt = (k: number): V3 => [p0[0] + dir[0] * k, 0, p0[2] + dir[2] * k];
            if (next - along > .05) {a.path.push({f: a0, x: pt(along)[0], z: pt(along)[2]}, {f: a1, x: pt(next)[0], z: pt(next)[2]}); a.path.sort((p, q) => p.f - q.f);}
          } else report.adjustments.push(`${sh.id}: ${verb} with no path in ${key}`);
        } else if (verb === 'adjust-clothes') {
          // tug the shirt front with both hands (a collar touch would fold the stickman arm through the shoulder)
          const r = here(), hemY = (2.18 - (556 + (330 - 556) * a.height) / 250) * a.scale;
          need('tap');
          a.actions.push({type: 'tap', target: [r[0] - .1, hemY, r[2] + .04], hand: 'L', count: 1, start: a0, end: a1} as Action,
            {type: 'tap', target: [r[0] + .1, hemY, r[2] + .04], hand: 'R', count: 1, start: a0, end: a1} as Action);
        } else if (verb === 'wake-up') {
          push({type: 'react', kind: 'joy'}); report.adjustments.push(`${sh.id}: wake-up rendered as a stretch (no lying-down pose)`);
        } else if (verb === 'stand-up' || verb === 'stand') {
          if (seatedAt(a, a0)) push({type: 'stand'}); else a.emotions.push({f: a0, e: sh.beat.emotion});
        } else if (verb === 'sit') {
          const seat = (Object.values(loc.marks).find(m => m.seatY) as Mark | undefined);
          if (!seat) {report.adjustments.push(`${sh.id}: no seat in ${key}`); continue;}
          moveTo(a, seat.pos, a0, s, 'sit down'); push({type: 'sit', seatY: seat.seatY! * a.scale / .8});
        } else if (verb === 'smile') a.emotions.push({f: a0, e: 'happy'});
        else if (verb === 'slump') push({type: 'react', kind: 'sad'});
        else if (verb === 'shock') push({type: 'react', kind: 'shock'});
        else if (verb === 'shrug') push({type: 'react', kind: 'shrug'});
        else if (verb === 'talk' || verb === 'idle') { /* face/lip only */ }
        else {report.unmappedVerbs.push(`${sh.id}: ${pa.actor} "${pa.verb}"`); const tg = targetPoint(); if (tg) push({type: 'look', target: tg});}
      }
    }
    for (const a of actors) {
      a.emotions.sort((x, y) => x.f - y.f);
      if (yawKeys[a.id].length) a.yaw = [{f: from, v: 0}, ...yawKeys[a.id].sort((x, y) => x.f - y.f)];
      a.actions.sort((x, y) => x.start - y.start);
    }

    // 5) camera subjects (+ pan origins) per shot
    const subjects: Record<string, Subject> = {}, panFrom: Record<string, Subject> = {};
    const resolve = (name: string, shot: PlanShot): Subject => {
      if (A[name]) return `head:${name}`;
      const single = name.replace(/s$/, '');
      const prop = props.find(p => p.id === name) ?? props.find(p => p.id === single) ?? props.find(p => p.id.startsWith(single + '_'));
      if (prop) {
        const pile = props.filter(p => p.id.startsWith(single + '_'));
        if (pile.length > 1) return [pile.reduce((s2, p) => s2 + p.rest[0], 0) / pile.length, pile[0].rest[1] + .03, pile.reduce((s2, p) => s2 + p.rest[2], 0) / pile.length];
        // an object in someone's hand: frame between it and the most involved actor's face
        if (prop.heldBy) {const viewer = shot.cast.find(c => c.role !== prop.heldBy!.actor && A[c.role]); return viewer ? {mix: [`prop:${prop.id}`, `head:${viewer.role}`, .3]} : `prop:${prop.id}`;}
        // the actor who uses it, else the first visible actor in the shot (so the camera frames a person with the object)
        const user = shot.actions.find(x => x.target === prop.id)?.actor ?? shot.cast.find(c => A[c.role] && c.position !== 'offscreen')?.role;
        return user && A[user] && ['MS', 'MCU'].includes(shot.camera.size) ? {mix: [`head:${user}`, `prop:${prop.id}`, .68]} : `prop:${prop.id}`;
      }
      if (loc.subjects[name]) return loc.subjects[name];
      if (loc.anchors[name]) return loc.anchors[name].center;
      report.unsupported.push(`camera subject "${name}" in ${shot.id}`);
      return Object.values(loc.subjects)[0] ?? [0, 1, 0];
    };
    shots.forEach((sh, i) => {
      subjects[sh.id] = resolve(sh.camera.subject, sh);
      if (sh.camera.move === 'pan') panFrom[sh.id] = i > 0 ? subjects[shots[i - 1].id] : (Object.values(loc.subjects)[0] ?? [0, 1, 0]);
    });

    runs.push({key: `run${gi}`, location: key, set: loc.set, lightingEnv: loc.lightingEnv, timeOfDay: shots[0].location.timeOfDay, waterY: loc.waterY,
      from, to, scene: {fps: FPS, frames: to, actors, props}, ambience: loc.ambience, subjects, panFrom, visuals, visualEvents});
  }
  return {runs, report};
}

// ------------------------------------------------------------------ anchor geometry
function closestOn(an: Anchor, p: V3): V3 {
  const [w, d] = an.size, c = an.center;
  if (an.type === 'wall' || an.type === 'sign' || an.type === 'billboard') return [clampN(p[0], c[0] - w / 2, c[0] + w / 2), clampN(p[1], c[1] - d / 2, c[1] + d / 2), c[2]];
  return [clampN(p[0], c[0] - w / 2 + .06, c[0] + w / 2 - .06), c[1], clampN(p[2], c[2] - d / 2 + .06, c[2] + d / 2 - .06)];
}
function onAnchor(an: Anchor, p: V3, tol = .001): boolean {
  const [w, d] = an.size, c = an.center;
  if (an.type === 'wall' || an.type === 'sign' || an.type === 'billboard') return Math.abs(p[0] - c[0]) <= w / 2 + tol && Math.abs(p[1] - c[1]) <= d / 2 + tol && Math.abs(p[2] - c[2]) < .2 + tol;
  return Math.abs(p[0] - c[0]) <= w / 2 + tol && Math.abs(p[2] - c[2]) <= d / 2 + tol && Math.abs(p[1] - c[1]) < .1 + tol;
}
const clampN = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
