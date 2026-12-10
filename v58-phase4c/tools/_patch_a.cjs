const fs = require('fs');
function patch(f, list) { let s = fs.readFileSync(f, 'utf8'); for (const [a, b] of list) { if (s.split(a).length !== 2) throw Error(f + ' miss: ' + a.slice(0, 80)); s = s.replace(a, b); } fs.writeFileSync(f, s); }
const P = 'v58-phase4c/rig/planner4c.ts';
patch(P, [
  ["import {cameraAt58} from '../../v58-phase3c2/rig/camera58.ts';", "import {cameraAt58} from '../../v58-phase3c2/rig/camera58.ts';\nimport {orbitItems, EXTENTS} from './metaphor.ts';"],
  ["margin: .05};", "margin: .06, faceMargin: .08};"],
  ["pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: true});", "pts.push({kind: 'face', id: a.id, f, p: [p.root[0], p.root[1] + H, p.root[2]], key: !run.insert});"],
  ["p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: true});", "p: [p.root[0] + dx * ba.scale / .8, p.root[1] + H + dy, p.root[2]], key: !run.insert});"],
  ["key: !v.decor});} catch {/* prop not placed yet */}}", `key: !v.decor});} catch {/* prop not placed yet */}
      // 4C: important labels / metaphor objects are framed by their whole footprint, and every orbiting item is its own key point
      const ex = EXTENTS[v.visual]; let anchor: V3 | null = null; try {anchor = propWorld(b, v.id, f, (id: string) => poses[id] ?? poseAt(b, id, f)).pos as V3;} catch {/* not placed */}
      if (ex && anchor && !v.decor) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pts.push({kind: 'prop', id: v.id + '~x', f, p: [anchor[0] + sx * ex.hw, anchor[1] + (ex.y0 ?? 0) + sy * ex.hh, anchor[2]], key: true});
      if (v.visual === 'worry_orbit' && anchor) for (const it of orbitItems(f / 30, anchor, veAt(run, v.id, 'close', f, 0))) for (const [sx, sy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) pts.push({kind: 'prop', id: v.id + '~o', f, p: [it.pos[0] + sx * it.r, it.pos[1] + sy * it.r, it.pos[2]], key: true});
    }`],
  ["    const v = pointVisibility(cam, q.p, set, THRESHOLDS.margin);", "    const v = pointVisibility(cam, q.p, set, q.kind === 'face' ? THRESHOLDS.faceMargin : THRESHOLDS.margin);"],
  ["type Pt = {kind:", `/** visual-event value at frame f (same ramp rule as the renderer's valueAt) */
function veAt(run: Run, prop: string, key: string, f: number, def: number) {let v = def; for (const e of run.visualEvents ?? []) if (e.prop === prop && e.key === key && f >= e.f) v = v + (e.to - v) * Math.max(0, Math.min(1, (f - e.f) / Math.max(1, e.ramp))); return v;}
type Pt = {kind:`],
]);
// the for-of body above ended with an extra closing brace line: the original loop line was "for (const v of run.visuals ?? []) {try {...} catch {...}}" - fix balance
let s = fs.readFileSync(P, 'utf8');
s += `
export {collect, measure, pointVisibility, sampleFrames, veAt};
export type {Pt, Metrics};

/** Dense trajectory verification: EVERY 2nd frame of the shot (plus the last) is measured with the camera it will really have (face edges,
 *  key hands, props, label footprints, orbit items, projection margins, foreground cover, room bounds), and the camera PATH is swept
 *  against slightly inflated solids so a camera cannot pass through (or graze) furniture between two sampled frames. */
export function verifyTrajectory(set: string, cams: Cam[], run: Run, step = 2) {
  const b = bake(run.scene), frames: number[] = []; for (let f = run.from; f < run.to; f += step) frames.push(f); if (frames.at(-1) !== run.to - 1) frames.push(run.to - 1);
  const pts = collect(run, b, frames); let acc: Metrics | null = null, fail: string | null = null;
  for (const f of frames) {
    const cam = cams[Math.min(cams.length - 1, f - run.from)], depth = Math.hypot(cam.look[0] - cam.pos[0], cam.look[1] - cam.pos[1], cam.look[2] - cam.pos[2]), m = measure(set, cam, pts.filter(p => p.f === f), depth);
    if (!m.ok && !fail) fail = 'frame ' + (f - run.from) + '/' + (run.to - run.from) + ': ' + (m.worst[0] ?? (m.offscreen[0] ? m.offscreen[0] + ' outside safe frame' : m.fgCover > THRESHOLDS.fgCover ? 'foreground cover ' + m.fgCover.toFixed(2) : m.inside ? 'camera inside ' + m.inside : m.outOfRoom ? 'camera outside the room' : 'failed'));
    acc = !acc ? m : {ok: acc.ok && m.ok, minFace: Math.min(acc.minFace, m.minFace), minHand: Math.min(acc.minHand, m.minHand), minProp: Math.min(acc.minProp, m.minProp), offscreen: [...new Set([...acc.offscreen, ...m.offscreen])], fgCover: Math.max(acc.fgCover, m.fgCover), fgBy: m.fgBy, inside: acc.inside ?? m.inside, outOfRoom: acc.outOfRoom || m.outOfRoom, worst: [...acc.worst, ...m.worst].slice(0, 4), exempt: [...new Set([...(acc.exempt ?? []), ...(m.exempt ?? [])])]};
  }
  const occ = ((OCCLUDERS[set] ?? []) as Box[]), grow = (bx: Box, g: number): Box => ({...bx, s: [bx.s[0] + g, bx.s[1] + g, bx.s[2] + g] as V3});
  let swept: string | null = null;
  for (let i = 1; i < cams.length && !swept; i++) for (const bx of occ) {
    const g = grow(bx, .2);
    if (segmentHitsBox(cams[i - 1].pos, cams[i].pos, g) !== null || [0, 1, 2].every(k => Math.abs(cams[i].pos[k] - bx.c[k]) <= g.s[k] / 2)) {swept = 'camera path touches ' + bx.name + ' at frame ' + i; break;}
  }
  if (swept && !fail) fail = swept;
  return {ok: !fail, fail, metrics: acc!, samples: frames.length};
}
`;
fs.writeFileSync(P, s);
patch('v58-phase4c/rig/catalog4c.ts', [["from './planner4b.ts'", "from './planner4c.ts'"]]);
// orbit prop uses the shared formulas
let p = fs.readFileSync('v58-phase4c/render/props4c.tsx', 'utf8');
const i = p.indexOf("    case 'worry_orbit'"), j = p.indexOf("    case 'title_card'");
if (i < 0 || j < 0) throw Error('orbit block not found');
p = p.slice(0, i) + `    case 'worry_orbit': {   // close 0..1: necessities crowd in beside the head (positions come from rig/metaphor.ts, shared with the QC)
      const c = ve('close', 0), items = orbitItems(f / 30, [0, 0, 0], c);
      return <group position={p}>{items.map((it, n) => <group key={n} position={it.pos} scale={it.scale}>
        {it.kind === 0 && <Bx p={[0, 0, 0]} s={[.17, .075, .006]} c={G1} />}{it.kind === 1 && <Label p={[0, 0, 0]} w={.2} h={.12} text={v.text?.split('|')[0] ?? 'BILLS'} bg="#f6d9d2" fg="#8a1f1f" />}{it.kind === 2 && <FoodBowl p={[0, -.03, 0]} full={1} />}</group>)}</group>;
    }
` + p.slice(j);
p = p.replace("import type {V} from '../../m3/render/props';", "import type {V} from '../../m3/render/props';\nimport {orbitItems} from '../rig/metaphor';");
fs.writeFileSync('v58-phase4c/render/props4c.tsx', p);
console.log('patched A');
