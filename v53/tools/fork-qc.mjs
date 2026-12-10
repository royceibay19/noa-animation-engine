// Builds v53/qc/framing53.ts and v53/qc/plan53.ts from the UNCHANGED V5.1 / V5.2 QC by exact, counted replacements.
// V5.3 changes: face radius x the actor's head scale (child/teen heads are drawn larger) and the head point follows the
// head scaling about the neck. V5.3.1 adds three checks that V5.1 did not have (all warnings, used by the solver):
//  - head-cut:        a prominent on-screen face whose HEAD is more than a quarter outside the left/right frame edge
//                     (V5.1 only flagged cuts through the eyes of big faces)
//  - cast-offscreen:  an actor performing an action in the shot whose face is off screen while the action runs
//  - face-hidden:     eyes / mouth hidden behind another character's body or a solid prop (rice container, bucket, bag)
// Re-run: node v53/tools/fork-qc.mjs
import fs from 'node:fs';
const fork = (from, to, header, R, tail = '') => {
  let out = header + '\n' + fs.readFileSync(from, 'utf8');
  for (const [a, b, n = 1] of R) {const c = out.split(a).length - 1; if (c !== n) throw new Error(`${from}: expected ${n} match(es), got ${c}: ${a.slice(0, 80)}`); out = out.split(a).join(b);}
  fs.writeFileSync(to, out + tail); console.log(`${to} written (${R.length} replacement rules)`);
};
const CHECKS53 = `
// ---------------------------------------------------------------- V5.3.1 additions (not in V5.1)
/** Head centre moves up when the head is drawn larger around the neck (svg: head centre y 130, neck pivot y 215, feet 556;
 * the V4 head point 1.55 x scale x height sits at svg y 130). Renderer: v53/render/Character53.tsx. */
export const HEAD_LIFT = (215 - 130) / (556 - 130) * 1.55;
function frameState(...args: Parameters<typeof frameState51>) {
  const st = frameState51(...args);
  for (const id of st.ids) {
    const a = st.b.actors[id] as {scale: number; height: number; headScale?: number}, k = a.headScale ?? 1;
    if (k !== 1) {const h = st.heads[id]; st.heads[id] = [h[0], h[1] + HEAD_LIFT * (k - 1) * a.scale * a.height, h[2]];}
  }
  return st;
}
/** Solid props that can hide a face: width, height, depth (m3/render/props.tsx sizes). */
export const PROP_SOLIDS: Record<string, [number, number, number]> = {rice_container: [.27, .36, .27], bucket: [.32, .34, .32], paper_bag: [.3, .36, .2]};
const HIDE_SHRINK = .85, CUT_FRACTION = .1;
const NO_ONSCREEN_VERBS = /^(exit|leave|enter|arrive|hide)$/;

function checks53(story: Story6, st: ReturnType<typeof frameState>, frame: number, cam: Cam, list: FaceBox[], travelling: boolean, zoom: number): Violation[] {
  const out: Violation[] = [], shot = st.shot;
  // head-cut: a quarter or more of a prominent head outside the left / right edge while its centre is on screen
  if (!travelling && !['INSERT', 'CU', 'ECU'].includes(shot.camera.size)) for (const f of list) {   // close-ups fill the frame with the head by design
    if (f.r < PROMINENT || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) continue;
    const hw = f.r / ASPECT, cut = Math.max(0, hw - f.x, f.x + hw - 1) / (2 * hw);
    if (cut > CUT_FRACTION) out.push({kind: 'head-cut', frame, actor: f.id, need: {}, depth: f.depth, detail: \`\${f.id} head \${Math.round(cut * 100)}% outside the \${f.x < .5 ? 'left' : 'right'} frame edge\`});
  }
  // cast-offscreen: an actor doing something in this shot must be seen doing it
  if (!travelling) {
    const u = st.u, entrance = (a: {verb: string}) => !!(shot as {continuity?: {timeJump?: boolean}}).continuity?.timeJump && /^(walk|wade|run)$/.test(a.verb);
    // an entrance (walk after a time jump starts at the location entrance) only has to be on screen for its last 40%
    type Act = {actor?: string; verb: string; start?: number; end?: number};
    const acting = new Set<string>(((shot as {actions?: Act[]}).actions ?? []).filter((a: Act) => a.actor && !NO_ONSCREEN_VERBS.test(a.verb) && u >= (entrance(a) ? (a.start ?? 0) + .6 * ((a.end ?? 1) - (a.start ?? 0)) : (a.start ?? 0)) && u <= (a.end ?? 1)).map((a: Act) => a.actor!));
    for (const id of acting) {
      if (!st.ids.includes(id)) continue;
      const f = list.find(x => x.id === id);
      if (!f || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) out.push({kind: 'cast-offscreen', frame, actor: id, need: {}, depth: f?.depth ?? 0, detail: \`\${id} acts in this shot but is off screen\${f ? \` (face at \${f.x.toFixed(2)},\${f.y.toFixed(2)})\` : ''}\`});
    }
  }
  // face-hidden: eye line / mouth of a prominent face behind another character's body or head, or a solid prop
  const boxes: Box[] = [];
  for (const id of st.ids) {
    const a = st.b.actors[id] as {scale: number; height: number; headScale?: number; torso53?: number}, r = st.poses[id].root, s = a.scale * a.height, h = st.heads[id];
    const tw = .24 * s * (a.torso53 ?? 1) * HIDE_SHRINK, hr = .36 * s * (a.headScale ?? 1) * HIDE_SHRINK;
    boxes.push({name: id, min: [r[0] - tw, r[1] + .57 * s, r[2] - .03], max: [r[0] + tw, r[1] + 1.19 * s, r[2] + .03]});
    boxes.push({name: id, min: [h[0] - hr, h[1] - hr, h[2] - .03], max: [h[0] + hr, h[1] + hr, h[2] + .03]});
  }
  for (const v of st.run.visuals) {
    const S = PROP_SOLIDS[v.visual]; if (!S) continue;
    const p = propWorld(st.b, v.id, frame, id => st.poses[id] ?? poseAt(st.b, id, frame)).pos;
    boxes.push({name: v.id, min: [p[0] - S[0] / 2, p[1], p[2] - S[2] / 2], max: [p[0] + S[0] / 2, p[1] + S[1], p[2] + S[2] / 2]});   // props: true size (the glass container still hides a face behind it)
  }
  for (const f of list) {
    if (f.r < PROMINENT || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) continue;
    const a = st.b.actors[f.id], h = st.heads[f.id], R = HEAD_R * a.scale * a.height * ((a as {headScale?: number}).headScale ?? 1);
    // both eyes and the mouth (a solid beside the face centre can still cover one eye)
    const pts: [string, V3][] = [['left eye', [h[0] - R * .35, h[1] + R * .05, h[2] + .02]], ['right eye', [h[0] + R * .35, h[1] + R * .05, h[2] + .02]], ['mouth', [h[0], h[1] - R * .45, h[2] + .02]]];
    const hit = (p: V3) => boxes.find(bx => bx.name !== f.id && segmentHits(cam.pos as V3, p, bx));
    const hid = pts.map(([n, p]) => [n, hit(p)] as const).find(([, b]) => b);
    if (hid) out.push({kind: 'face-hidden', frame, actor: f.id, need: {}, depth: f.depth, detail: \`\${f.id} \${hid[0]} hidden behind \${hid[1]!.name}\`});
  }
  return out;
}
`;
fork('v51/qc/framing51.ts', 'v53/qc/framing53.ts', '// V5.3 fork of v51/qc/framing51.ts (V5.1 untouched; generated by v53/tools/fork-qc.mjs): head scale + V5.3.1 checks (see the end).', [
  ["from '../rig/", "from '../../v51/rig/", 3],
  ['HEAD_R * a.scale * a.height', 'HEAD_R * a.scale * a.height * ((a as {headScale?: number}).headScale ?? 1)', 2],
  ["import {frameState51 as frameState} from '../../v51/rig/sceneState51.ts';", "import {frameState51} from '../../v51/rig/sceneState51.ts';"],
  ["'face-angle' | 'set-edge';", "'face-angle' | 'set-edge' | 'head-cut' | 'cast-offscreen' | 'face-hidden';"],
  ["  return out.concat(signChecks(st, frame, cam, bands, zoom, shot));", "  out.push(...checks53(story, st, frame, cam, list, travelling, zoom));\n  return out.concat(signChecks(st, frame, cam, bands, zoom, shot));"],
  ["  const c = best.c, fixes: string[] = [];", `  // V5.3.1: only when the V5.1 search still leaves problems, a wider second search (truck up to .6 screen, pull back
  // up to x2) - shots the V5.1 grid already solved are unchanged
  if (best.e.n) for (const dist of [1, 1.32, 1.52, 1.75, 2]) for (let sx = -.6; sx <= .601; sx += .1) for (let sy = -.3; sy <= .301; sy += .1) {const r = cost(+sx.toFixed(2), +sy.toFixed(2), dist); if (r.total < best.total - 1e-9) best = r;}
  const c = best.c, fixes: string[] = [];`],
  ["'face-too-big': 1};","'face-too-big': 1, 'head-cut': 1, 'cast-offscreen': 1.5, 'face-hidden': 2};"],
], CHECKS53);
fork('v52/qc/plan52.ts', 'v53/qc/plan53.ts', '// V5.3 fork of v52/qc/plan52.ts (V5.2 untouched; generated by v53/tools/fork-qc.mjs): uses framing53 (head-scale aware, V5.3.1 checks).', [
  ["from '../../v51/qc/framing51.ts'", "from './framing53.ts'", 2],
  ["from './bands52.ts'", "from '../../v52/qc/bands52.ts'", 1],
  ["k.startsWith('face-occluded') ? 'furniture occlusion' :", "k.startsWith('face-occluded') ? 'furniture occlusion' : k.startsWith('face-hidden') ? 'character / prop occlusion' :"],
]);
