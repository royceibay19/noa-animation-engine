// V5.8 Phase 4D narrator: Noa is restored with the EXISTING V5.6 narrator pieces (performance(), the approved Noa actor, NarratorInset56 drawing) in INSET mode:
// a small round head-and-shoulders inset in a free corner, per shot. A corner is accepted only if no key point of the shot (faces, working hands, key props, label /
// metaphor footprints, orbit items) projects inside the inset on any sampled frame of the 4D camera; otherwise the corner with the fewest conflicts is used and the
// conflict is reported. Noa's mouth is driven by the approved word timing (all 131 speech.json entries); Lito carries no words, so he never lip-syncs the narration.
// NOT done in 4D: world-space Noa standing in the set against the 4C/4D cameras (the V5.6 placement search is tied to the V5.1 camera model).
import {INSET, INSET_R, performance} from '../../v56/narrator/narrator56.ts';
import {INSET_EXTRA} from '../env/envdefs4e.ts';
Object.assign(INSET, INSET_EXTRA);   // same extension is applied in the renderer bundle
import {project, ASPECT} from '../../m6/rig/camera.ts';
import {collect} from '../rig/planner4e.ts';
import {bake} from '../../v55/rig/performer55.ts';


/** Key points grouped per object (id without the ~suffix) -> projected bounding box; true if any box intersects the inset box. */
export function insetHits(keyPts, camOf, box) {
  const by = new Map();
  for (const q of keyPts) {const a = camOf(q.f), pr = project({pos: a.slice(0, 3), look: a.slice(3, 6), fov: a[6]}, q.p); if (pr.depth <= .1) continue; const k = q.f + '|' + q.kind + ':' + q.id.split('~')[0], b = by.get(k) ?? {x0: 9, x1: -9, y0: 9, y1: -9, name: q.kind + ':' + q.id.split('~')[0], f: q.f}; b.x0 = Math.min(b.x0, pr.x); b.x1 = Math.max(b.x1, pr.x); b.y0 = Math.min(b.y0, pr.y); b.y1 = Math.max(b.y1, pr.y); by.set(k, b);}
  const hits = []; for (const b of by.values()) if (b.x1 > box.x0 && b.x0 < box.x1 && b.y1 > box.y0 && b.y0 < box.y1) hits.push(b);
  return hits;
}
/** 4E: the key actor's torso is protected too (a lower-corner inset sat on Lito's vest in a reaction close-up of the first 4E render):
 *  for every key face centre, a torso box 0.22 m either side, from the chin down 0.55 m, in the actor's plane. */
export function withBody(pts) {
  const out = [...pts]; for (const q of pts) if (q.kind === 'face' && !q.id.includes('~')) for (const dx of [-.22, .22]) for (const dy of [-.12, -.67]) out.push({...q, kind: 'body', id: q.id + '~b', p: [q.p[0] + dx, q.p[1] + dy, q.p[2]]});
  return out;
}
const ORDER = ['top-right', 'top-left', 'mid-right', 'mid-left', 'bottom-right', 'bottom-left'];
const hashOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991;

export function placeNarrator(r, speechWords) {
  const {story, subs, cam4e} = r, N = story.durationInFrames, segments = [], shots = [];
  const base = {...story, shots: subs.map(s => ({id: s.id, startFrame: s.start, endFrame: s.end, beat: {emotion: s.run.scene.actors.find(a => a.id === 'lito')?.emotions?.[0]?.e ?? 'neutral'}, actions: [], cast: []}))};
  let prevCorner = null;
  for (const s of subs) {
    const run = s.run, b = bake(run.scene), frames = []; for (let f = run.from; f < run.to; f += 3) frames.push(f); frames.push(run.to - 1);
    const keyPts = withBody(collect(run, b, frames).filter(q => q.key)), cams = cam4e[s.id].c, rx = INSET_R / ASPECT * 1.08, ry = INSET_R * 1.08;
    const score = corner => {
      const c = INSET[corner], hit = insetHits(keyPts, f => cams[Math.min(cams.length - 1, f - run.from)], {x0: c.x - rx, x1: c.x + rx, y0: c.y - ry, y1: c.y + ry});
      return {corner, hits: hit.length, what: [...new Set(hit.map(h => h.name))]};
    };
    const tried = ORDER.map(score).sort((x, y) => x.hits - y.hits || (x.corner === prevCorner ? -1 : 0) - (y.corner === prevCorner ? -1 : 0) || ORDER.indexOf(x.corner) - ORDER.indexOf(y.corner));
    const best = tried[0];
    if (best.hits > 0) {shots.push({shot: s.id, mode: 'none', corner: null, conflicts: best.hits, conflictWith: best.what, why: 'every inset corner would cover a key object; Noa is left out of this shot', tried: tried.map(t => t.corner + ':' + t.hits).join(' ')}); continue;}
    prevCorner = best.corner;
    segments.push({from: s.start, to: s.end, corner: best.corner, shot: s.id});
    shots.push({shot: s.id, mode: 'inset', corner: best.corner, conflicts: 0, conflictWith: [], tried: tried.map(t => t.corner + ':' + t.hits).join(' ')});
  }
  // one inset performer for the whole story; the expression of each segment follows the beat (never `neutral` = smile on a sad beat), restrained gestures from performance()
  const emotions = [], acts = [], gestures = [];
  let prevGesture = null;
  for (const sg of segments) {
    const p = performance(base, base.shots.find(x => x.id === sg.shot), 'inset', prevGesture), ex = p.emotions[1]?.e ?? p.emotions[0].e;
    emotions.push(...p.emotions.map(e => e.e === 'neutral' ? {...e, e: ex} : e)); acts.push(...p.actions); if (p.gestures.length) {prevGesture = p.gestures[0].split(' ')[0]; gestures.push({shot: sg.shot, gestures: p.gestures});}
  }
  emotions.sort((a, b) => a.f - b.f);
  const actor = {id: 'narr-inset', character: 'noa', scale: .8, height: 1, seed: hashOf(story.id + 'inset'), path: [{f: 0, x: 0, z: 0}], emotions: [{f: 0, e: emotions[0]?.e ?? 'neutral'}, ...emotions.filter(e => e.f > 0)], actions: acts.sort((a, b) => a.start - b.start), surface: 'floor', words: speechWords.map(w => ({text: w.text, start: w.start, end: w.end}))};
  return {narrator56: {version: 1, narrated: [0, N], shots, inset: {actor, segments}}, gestures};
}
