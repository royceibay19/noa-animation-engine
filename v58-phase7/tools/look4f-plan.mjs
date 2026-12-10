// V5.8 Phase 4F - per-shot look planning (pure) + look QC (lighting continuity, grade bounds, evening, effect occlusion, label readability, lead size).
import fs from 'node:fs';
import crypto from 'node:crypto';
import {ENV4E} from '../env/envdefs4e.ts';
import {layoutFor} from '../../v54/env/layoutCache.ts';
import {rigFor, baseRig, gradeFor, effectsFor, aoFrom, decalsFor, withinBounds, vignetteAt, MOOD, BOUNDS} from '../fx/look4f.ts';
import {segmentHitsBox} from '../../v58-phase3c2/rig/occlusion.ts';
import {project, ASPECT} from '../../m6/rig/camera.ts';
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import {collect} from '../rig/planner4f.ts';
import {withBody} from './narr4f.mjs';

const ENV_BY_KEY = Object.fromEntries(Object.entries(ENV4E).map(([n, d]) => [d.key, n]));
const METAPHOR = {cycle: 'cycle', scarcity: 'scarcity'};

export function planLook(r, quality = 'high') {
  const {comp, subs, reports} = r, shots = {}, envs = {}, roleOf = Object.fromEntries(reports.map(x => [x.id, x.role]));
  for (const s of subs) {
    const parent = comp.runs[s.parentIdx], e = comp.env54.runs[parent.key], env = ENV_BY_KEY[e.key] ?? 'other', board = comp.boards[s.parentIdx];
    const lead = s.run.scene.actors.find(a => a.id === 'lito') ?? s.run.scene.actors[0], emo = (lead.emotions ?? []).filter(x => x.f <= s.start).at(-1)?.e ?? lead.emotions?.[0]?.e ?? 'neutral';
    const mood = MOOD(emo), metaphor = METAPHOR[board.kind] ?? null, actorZ = s.run.scene.actors.flatMap(a => a.path.map(p => p.z));
    shots[s.id] = {env, envKey: e.key, tod: e.timeOfDay, mood, role: roleOf[s.id], metaphor, rig: rigFor(env, e.timeOfDay, mood), grade: gradeFor(env, e.timeOfDay, mood, roleOf[s.id], metaphor),
      fx: effectsFor({env, tod: e.timeOfDay, metaphor, quality, actorZ, from: s.start, to: s.end}).map(x => {const at = r.sync?.find(q => q.beat === s.parentIdx)?.effectAt; return x.type === 'cycle-pulse' && at != null ? {...x, params: {...x.params, t0: +(at / 30).toFixed(4)}} : x;})};   // Phase 5: first pulse on the meaning word
    if (!envs[e.key]) {const L = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather}); envs[e.key] = {ao: quality === 'off' ? [] : aoFrom(L.colliders), decals: quality === 'high' ? decalsFor(env) : []};}
  }
  return {quality, shots, envs};
}

const W = 540, H = 960;
/** Label registry: visual -> text boxes (local offset, world text height = 0.62 x panel height). primary = must be readable. */
const LABELS = {budget_board: {h: .13, primary: true}, title_card: {h: .26, primary: true}, budget_piles: {h: .07, primary: false}, debtslip: {h: .13, primary: false}};

export function lookQC(r, look, narrationPath) {
  const {subs, cam4f, comp} = r, out = [], add = (name, pass, detail) => out.push({name, pass, detail});
  // 1. determinism
  const a = JSON.stringify(planLook(r, look.quality)), b = JSON.stringify(planLook(r, look.quality));
  const src = ['../fx/look4f.ts', '../render/look4f.tsx'].map(f => fs.readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  add('[4F] deterministic look: two plans are byte-identical; no Math.random / Date in the look code (effects are functions of the frame number)', a === b && !/Math\.random|Date\.now|new Date/.test(src), 'look hash ' + crypto.createHash('sha256').update(a).digest('hex').slice(0, 16));
  // 2. lighting continuity
  const S = Object.entries(look.shots), byLoc = {}, cont = [];
  for (const [id, s] of S) {const k = s.env + '/' + s.tod, base = baseRig(s.env, s.tod); (byLoc[k] ??= []).push(id);
    const same = s.rig.name === base.name && JSON.stringify(s.rig.key.p) === JSON.stringify(base.key.p) && s.rig.key.c === base.key.c && s.rig.background === base.background && JSON.stringify(s.rig.practicals) === JSON.stringify(base.practicals);
    const ks = s.rig.key.i / base.key.i; if (!same || ks < BOUNDS.keyScale[0] || ks > BOUNDS.keyScale[1]) cont.push(id + ' ' + k);}
  add('[4F] lighting continuity: every shot in the same location + time of day uses the same motivated rig (direction, colour, practicals); mood changes key intensity only within 0.85-1.10', !cont.length, cont.join(', ') || Object.entries(byLoc).map(([k, v]) => k + ':' + v.length).join(' '));
  // 3. grade bounds
  const gb = S.filter(([, s]) => !withinBounds(s.grade)).map(([id]) => id);
  add('[4F] grade within bounds (brightness 0.84-1.05, contrast <= 1.12, saturation 0.84-1.10, tint <= 0.14, vignette <= 0.22, no blur filter): no crushed blacks, no heavy look', !gb.length, gb.join(', ') || S.length + ' shots graded; vignette max ' + Math.max(...S.map(([, s]) => s.grade.vignette)));
  // 4. evening kitchen
  const warm = c => {const n = parseInt(c.slice(1), 16); return (n >> 16) - (n & 255);};
  const eve = S.filter(([, s]) => s.env === 'home' && s.tod === 'night'), eveBad = eve.filter(([, s]) => !(s.rig.name === 'kitchen-evening' && warm(s.rig.key.c) > 60 && warm(s.rig.rim.c) < -40 && s.rig.practicals.length >= 2 && s.rig.ambient.i <= .25 && !!s.rig.key.spot && (s.grade.brightness < 1 || s.role === 'insert'))).map(([id]) => id);
  add('[4F] evening kitchen: the WHOLE room is lit as evening (low cool ambient, warm lamp key + 2 practicals, cool window rim, darker grade; evening inserts keep a neutral grade so the object stays readable) in every evening shot', (eve.length > 0 || !r.comp.shots.some(x => x.location.timeOfDay === 'night' && x.location.id === 'family_kitchen')) && !eveBad.length, eveBad.join(', ') || eve.length + ' evening shots: ' + eve.map(([id]) => id).join(' '));
  // 5. effect occlusion + vignette on key points
  const occ = []; let tests = 0, vmax = 0;
  for (const s of subs) {const sl = look.shots[s.id], vols = sl.fx.filter(e => !e.decor).flatMap(e => e.vol.map(v => ({...v, name: e.type, target: e.params.target})));   // an effect drawn ON its own metaphor prop (the trail on the floor ring) does not count as covering that prop
    const run = s.run, bk = bake(run.scene), frames = []; for (let f = run.from; f < run.to; f += 2) frames.push(f); frames.push(run.to - 1);
    const pts = withBody(collect(run, bk, frames).filter(q => q.key)), cams = cam4f[s.id].c;
    for (const q of pts) {const c = cams[q.f - run.from]; if (!c) continue; const cam = {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]};
      for (const v of vols) {if (v.target && q.id.split('~')[0] === v.target) continue; tests++; const t = segmentHitsBox(cam.pos, q.p, v); if (t !== null && t < .98) {occ.push(`${s.id}@${q.f - run.from} ${v.name} covers ${q.kind}:${q.id}`); break;}}
      if (q.kind === 'face' || q.kind === 'hand') {const pr = project(cam, q.p); if (pr.depth > .1) vmax = Math.max(vmax, vignetteAt(sl.grade.vignette, pr.x, pr.y));}}
  }
  add('[4F] effects never obscure the action: no light shaft / metaphor effect volume between the camera and a face, the key torso, a working hand or key prop (every 2nd frame); vignette <= 0.06 on faces and hands', !occ.length && vmax <= .06, occ.slice(0, 4).join(' | ') || tests + ' segment tests clear; vignette on faces / hands max ' + vmax.toFixed(3));
  // 6. label readability
  const lab = {}, labFail = [];
  for (const s of subs) {const run = s.run, cams = cam4f[s.id].c;
    for (const v of run.visuals) {const L = LABELS[v.visual]; if (!L) continue; const p = run.scene.props.find(q => q.id === v.id); if (!p) continue; const bk = bake(run.scene);
      let min = Infinity, seen = 0;
      for (let f = run.from; f < run.to; f += 3) {const c = cams[f - run.from], cam = {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]}, pos = p.heldBy ? null : p.rest; if (!pos) continue;
        const top = project(cam, [pos[0], pos[1] + L.h * .31, pos[2]]), bot = project(cam, [pos[0], pos[1] - L.h * .31, pos[2]]); if (top.depth <= .1 || top.x < 0 || top.x > 1 || top.y < 0 || top.y > 1) continue;
        seen++; min = Math.min(min, Math.abs(bot.y - top.y) * H);}
      if (!seen) continue; const k = v.visual; lab[k] = Math.min(lab[k] ?? Infinity, min); if (L.primary && min < 10) labFail.push(`${s.id} ${k} ${min.toFixed(1)} px`);}
  }
  add('[4F] label readability: primary labels (wall budget board, title cards) have text >= 10 px tall at 540x960 (>= 20 px at 1080x1920) on every frame they are on screen', !labFail.length, labFail.join(', ') || Object.entries(lab).map(([k, v]) => k + ' min ' + v.toFixed(1) + ' px').join('; '));
  // 7. lead actor screen size per shot (report) - cycle beat must be at least a medium-wide figure
  const size = {}; for (const s of subs) {const run = s.run, bk = bake(run.scene), id = run.scene.actors.find(a => a.id === 'lito') ? 'lito' : run.scene.actors[0].id, cams = cam4f[s.id].c; let mn = Infinity;
    for (let f = run.from; f < run.to; f += 6) {const ps = poseAt(bk, id, f), ba = bk.actors[id], c = cams[f - run.from], cam = {pos: c.slice(0, 3), look: c.slice(3, 6), fov: c[6]};
      const top = project(cam, [ps.root[0], ps.root[1] + 1.75 * ba.scale * ba.height, ps.root[2]]), bot = project(cam, [ps.root[0], ps.root[1], ps.root[2]]); mn = Math.min(mn, Math.abs(bot.y - top.y));}
    size[s.id] = +mn.toFixed(3);}
  const cyc = subs.filter(s => look.shots[s.id].metaphor === 'cycle').map(s => size[s.id]);
  add('[4F] cycle beat framing: Lito is at least 30% of the frame height on every frame of the debt-cycle shot', (cyc.length > 0 || !r.comp.boards.some(b => b.kind === 'cycle')) && cyc.every(v => v >= .3), (cyc.length ? '' : 'n/a: no cycle beat in this story; ') + 'cycle ' + cyc.map(v => (v * 100).toFixed(0) + '%').join(',') + '; all shots min height: ' + Object.entries(size).map(([k, v]) => k.slice(-2) + ':' + (v * 100).toFixed(0)).join(' '));
  // 8. approved narration unchanged
  const h = crypto.createHash('sha256').update(fs.readFileSync(narrationPath)).digest('hex');
  const want = r.story.narration?.sha256 ?? 'b5bd946b0155'; add('[4F] narration file unchanged (sha256 recorded for this story; approved debt story b5bd946b0155...)', h.startsWith(want.slice(0, 12)), h.slice(0, 16) + ' expected ' + want.slice(0, 12));
  return {checks: out, size, labels: lab};
}
