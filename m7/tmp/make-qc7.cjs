// one-off generator: forks M6 framing.ts / plan.ts into the M7 layer with the two new checks (M6 untouched)
const fs = require('fs');
const path = require('path');
const R = path.resolve(__dirname, '..', '..');
let s = fs.readFileSync(path.join(R, 'm6/qc/framing.ts'), 'utf8');
const rep = (a, b) => {if (!s.includes(a)) throw Error('missing ' + a.slice(0, 60)); s = s.replace(a, b);};
rep(`// M6 camera-framing QC + automatic correction (pure). Works on the SAME camera math the renderer uses.`,
`// M7 camera-framing QC (fork of M6 framing.ts; M6 is untouched). Adds two checks the M6 report listed as gaps:
//  - sign-under-text: readable in-scene text (billboards, signboards, wall calendars) covered by captions/banners
//  - face-occluded: a face hidden by furniture (counters, nightstands, table tops, standing mirrors) - ray test
// Everything else is identical to M6.`);
rep(`import {frameState} from '../rig/sceneState.ts';
import type {Story6} from '../rig/sceneState.ts';
import {project, visibleHeight, ASPECT} from '../rig/camera.ts';
import type {Correction, Cam, V3} from '../rig/camera.ts';`,
`import {frameState} from '../../m6/rig/sceneState.ts';
import type {Story6} from '../../m6/rig/sceneState.ts';
import {project, visibleHeight, ASPECT} from '../../m6/rig/camera.ts';
import type {Correction, Cam, V3} from '../../m6/rig/camera.ts';
import {propWorld, poseAt} from '../../m4/rig/performer.ts';
import {LOCATIONS} from '../../m4/rig/locations.ts';`);
rep(`export type Violation = {kind: 'face-under-text' | 'face-cut' | 'subject-offscreen' | 'face-too-big' | 'camera-inside';`,
    `export type Violation = {kind: 'face-under-text' | 'face-cut' | 'subject-offscreen' | 'face-too-big' | 'camera-inside' | 'sign-under-text' | 'face-occluded';`);
rep(`/** Faces on screen at a frame,`, `// readable text panels (renderer sizes, m3/render/props.tsx): width, height, centre offset from the prop position
export const TEXT_PANELS: Record<string, {w: number; h: number; dy: number}> = {billboard: {w: 3.2, h: 1.65, dy: .1}, signboard: {w: 1.0, h: .58, dy: 0}, wall_calendar: {w: .5, h: .62, dy: 0}};
// furniture that can hide a face: solid boxes from the floor to the anchor top, or a thin slab for table tops
export type Box = {min: V3; max: V3; name: string};
export function occluders(story: Story6, frame: number): Box[] {
  const st = frameState(story, frame), loc = LOCATIONS[st.run.location], out: Box[] = [];
  if (!loc) return out;
  for (const [name, a] of Object.entries(loc.anchors)) {
    const [cx, cy, cz] = a.center, [w, d] = a.size;
    if (a.type === 'counter' || a.type === 'nightstand') out.push({name, min: [cx - w / 2, 0, cz - d / 2], max: [cx + w / 2, cy, cz + d / 2]});
    else if (a.type === 'table') out.push({name, min: [cx - w / 2, cy - .06, cz - d / 2], max: [cx + w / 2, cy, cz + d / 2]});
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

/** Faces on screen at a frame,`);
rep("      out.push({kind: 'face-cut', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} face cut through the eyes by the frame edge`});\n  }\n  return out;\n}",
"      out.push({kind: 'face-cut', frame, actor: f.id, need: {}, depth: f.depth, detail: `${f.id} face cut through the eyes by the frame edge`});\n  }\n" + `  // furniture occlusion: eye-line and mouth points of prominent on-screen faces
  const boxes = occluders(story, frame);
  for (const f of list) {
    if (f.r < PROMINENT || f.x < 0 || f.x > 1 || f.y < 0 || f.y > 1) continue;
    const a = st.b.actors[f.id], h = st.heads[f.id], R = HEAD_R * a.scale * a.height;
    const eyes: V3 = [h[0], h[1] + R * .05, h[2] + .02], mouth: V3 = [h[0], h[1] - R * .45, h[2] + .02];
    const hit = (p: V3) => boxes.find(bx => segmentHits(cam.pos as V3, p, bx));
    const he = hit(eyes), hm = hit(mouth);
    if (he || hm) out.push({kind: 'face-occluded', frame, actor: f.id, need: {}, depth: f.depth, detail: \`\${f.id} \${he ? 'eyes' : 'mouth'} hidden by the \${(he ?? hm)!.name}\`});
  }
  // in-scene text under on-screen text
  for (const v of st.run.visuals) {
    const P = TEXT_PANELS[v.visual]; if (!P || !bands.length) continue;
    const c = propWorld(st.b, v.id, frame, id => poseAt(st.b, id, frame)).pos;
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => project(cam, [c[0] + sx * P.w * .4, c[1] + P.dy + sy * P.h * .4, c[2]] as V3, zoom));
    if (pts.some(p => p.depth <= .05)) continue;
    const x0 = Math.max(0, Math.min(...pts.map(p => p.x))), x1 = Math.min(1, Math.max(...pts.map(p => p.x)));
    const y0 = Math.max(0, Math.min(...pts.map(p => p.y))), y1 = Math.min(1, Math.max(...pts.map(p => p.y)));
    if (x1 <= x0 || y1 <= y0 || y1 - y0 < .05) continue;                        // off screen or too small to read
    for (const b of bands) {
      const cover = Math.max(0, Math.min(y1, b.y1) - Math.max(y0, b.y0)) / (y1 - y0);
      if (cover > .25) out.push({kind: 'sign-under-text', frame, actor: v.id, band: b.name, need: {}, depth: pts[0].depth, detail: \`\${v.id} text \${Math.round(cover * 100)}% covered by \${b.name}\`});
    }
  }
  return out;
}`);
rep(`const WEIGHT: Record<Violation['kind'], number> = {'camera-inside': 4, 'subject-offscreen': 3, 'face-under-text': 2, 'face-cut': 1.5, 'face-too-big': 1};`,
    `const WEIGHT: Record<Violation['kind'], number> = {'camera-inside': 4, 'subject-offscreen': 3, 'face-under-text': 2, 'face-occluded': 2, 'face-cut': 1.5, 'sign-under-text': 1.2, 'face-too-big': 1};`);
fs.writeFileSync(path.join(R, 'm7/qc/framing7.ts'), s);

let p = fs.readFileSync(path.join(R, 'm6/qc/plan.ts'), 'utf8');
const rp = (a, b) => {if (!p.includes(a)) throw Error('missing ' + a.slice(0, 60)); p = p.replace(a, b);};
rp(`// M6 pre-render QC:`, `// M7 pre-render QC (fork of M6 plan.ts using framing7: adds sign/caption overlap + furniture occlusion).\n// M6 pre-render QC:`);
rp(`import {solveShot, solveFrames, frameViolations} from './framing.ts';
import type {ShotFraming} from './framing.ts';
import {checkContinuity} from './continuity.ts';
import type {Finding} from './continuity.ts';
import {bandsAtVideo, ZONES6} from '../rig/hook6.ts';
import type {HookPlan6} from '../rig/hook6.ts';
import {frameState, pointAt} from '../rig/sceneState.ts';
import type {Story6} from '../rig/sceneState.ts';
import {project, HEIGHT} from '../rig/camera.ts';
import type {Correction} from '../rig/camera.ts';`,
`import {solveShot, solveFrames, frameViolations} from './framing7.ts';
import type {ShotFraming} from './framing7.ts';
import {checkContinuity} from '../../m6/qc/continuity.ts';
import type {Finding} from '../../m6/qc/continuity.ts';
import {bandsAtVideo, ZONES6} from '../../m6/rig/hook6.ts';
import type {HookPlan6} from '../../m6/rig/hook6.ts';
import {frameState, pointAt} from '../../m6/rig/sceneState.ts';
import type {Story6} from '../../m6/rig/sceneState.ts';
import {project, HEIGHT} from '../../m6/rig/camera.ts';
import type {Correction} from '../../m6/rig/camera.ts';`);
rp(`check: 'framing', at: s.shot, detail: \`\${k}:`, `check: k.startsWith('sign-under-text') ? 'sign/caption overlap' : k.startsWith('face-occluded') ? 'furniture occlusion' : 'framing', at: s.shot, detail: \`\${k}:`);
fs.writeFileSync(path.join(R, 'm7/qc/plan7.ts'), p);
console.log('ok');
