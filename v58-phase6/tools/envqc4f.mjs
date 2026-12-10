// V5.8 Phase 4E - environment QC: selection, continuity / transitions, walkability, lighting, geometry parity, dynamic visibility, manifest.
// Every check reads the SAME layout data the renderer draws (buildLayout / layoutFor of the registered 4E family).
import {ENV4E} from '../env/envdefs4e.ts';
import {FAMILY, buildLayout} from '../../v54/env/families.ts';
import {layoutFor} from '../../v54/env/layoutCache.ts';
import {OCCLUDERS, segmentHitsBox} from '../../v58-phase3c2/rig/occlusion.ts';
import {vehicleAt, VEHICLE_SIZE} from '../../v54/world/world.ts';
import {bake} from '../../v55/rig/performer55.ts';
import {collect, sampleFrames} from '../rig/planner4f.ts';

const ENV_BY_KEY = Object.fromEntries(Object.entries(ENV4E).map(([n, d]) => [d.key, n]));
const len = v => Math.hypot(...v);

/** World box swept by an animated part over its whole motion: every corner of every primitive, rotated about the pivot through the
 *  full sway range [-amp, +amp] (spin: a full turn), in fine steps; union = axis-aligned box (conservative, the primitives' own rotation ignored). */
export function sweptBox(a) {
  const ax = a.axis === 'x' ? 0 : a.axis === 'y' ? 1 : 2, angs = a.kind === 'spin' ? Array.from({length: 36}, (_, i) => i / 36 * Math.PI * 2) : Array.from({length: 13}, (_, i) => -a.amp + 2 * a.amp * i / 12);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const q of a.prims) {const s = q.t === 'cyl' ? [q.s[0], q.s[1], q.s[0]] : q.s, rot = q.r && q.r.some(v => Math.abs(v) > 1e-6), h = rot ? [0, 1, 2].map(() => Math.hypot(...s) / 2) : s.map(v => v / 2);   // exact half extents; a rotated primitive is padded to its bounding sphere
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {const c = [q.p[0] + sx * h[0], q.p[1] + sy * h[1], q.p[2] + sz * h[2]];
      for (const t of angs) {const co = Math.cos(t), si = Math.sin(t), w = [...c];
        if (ax === 0) {w[1] = c[1] * co - c[2] * si; w[2] = c[1] * si + c[2] * co;} else if (ax === 1) {w[0] = c[0] * co + c[2] * si; w[2] = -c[0] * si + c[2] * co;} else {w[0] = c[0] * co - c[1] * si; w[1] = c[0] * si + c[1] * co;}
        for (let k = 0; k < 3; k++) {lo[k] = Math.min(lo[k], a.pivot[k] + w[k]); hi[k] = Math.max(hi[k], a.pivot[k] + w[k]);}}}}
  return {name: 'anim@' + a.pivot.map(x => +x.toFixed(2)).join(','), c: lo.map((v, k) => (v + hi[k]) / 2), s: lo.map((v, k) => hi[k] - v), decor: a.prims.every(q => q.glow && Math.max(...q.s) < .05)};
}
/** World box of a vehicle at a frame (yaw 0 = along +x). */
export function vehicleBox(v, f) {
  const at = vehicleAt(v, f); if (!at) return null; const [l, h, w] = VEHICLE_SIZE[v.kind], c = Math.abs(Math.cos(at.yaw)), s = Math.abs(Math.sin(at.yaw));
  return {name: 'vehicle:' + v.id, c: [at.p[0], at.p[1] + h / 2, at.p[2]], s: [l * c + w * s, h, l * s + w * c]};
}

export function envQC(r) {
  const {comp, subs, cam4f, story} = r, out = [], add = (name, pass, detail) => out.push({name, pass, detail});
  const runs = comp.runs, E = comp.env54.runs;
  // 1. selection: semantic, by beat kind + occupation (never event ids)
  const want = b => b.kind === 'borrow' || b.kind === 'store' ? 'store' : (b.env.startsWith('mind') ? 'mind' : null);
  const sel = comp.boards.map(b => ({shot: b.shot, kind: b.kind, env: ENV_BY_KEY[b.env] ?? b.env}));
  const plain = comp.boards.filter(b => !ENV_BY_KEY[b.env] && FAMILY[b.env]).map(b => b.shot + ' ' + b.env);   // Phase 6: a registered V5.4 layout that 4E never enriched (office) is allowed and REPORTED
  const bad = comp.boards.filter(b => !FAMILY[b.env] || (!ENV_BY_KEY[b.env] && !b.semantic) || (b.kind === 'work' && ENV_BY_KEY[b.env] !== (comp.meta.work === 'site' ? 'site' : 'office')) || (want(b) === 'store' && ENV_BY_KEY[b.env] !== 'store'));
  add('[4E env] selection: every beat uses a registered 4E environment chosen from beat kind + occupation (work at the workplace, credit at the store)', !bad.length, bad.length ? bad.map(b => b.shot + ' ' + b.env).join(', ') : [...new Set(sel.map(s => s.kind + '->' + s.env))].join(', '));
  out.push({name: '[6 env] beats staged in a registered V5.4 layout that 4E did not enrich (allowed, reported for human review)', pass: !plain.length, advisory: true, detail: plain.join(', ') || 'none'});
  // 2. continuity: one layout per location (same key -> same seed -> identical geometry), time of day changes only across an explicit fade
  const seedOf = {}, cont = [];
  for (const run of runs) {const e = E[run.key]; if (seedOf[e.key] !== undefined && seedOf[e.key] !== e.seed) cont.push(run.key + ' reseeds ' + e.key); seedOf[e.key] = e.seed;}
  const sh = comp.shots, tc = [];   /* Phase 6 fix: 4E-5 read story.shots = the source V5.7 shot list (stale); the compiled shots are the ones rendered */
  for (let i = 1; i < sh.length; i++) {const a = sh[i - 1].location, b = sh[i].location; if (a.id !== 'mind_space' && b.id !== 'mind_space' && a.timeOfDay !== b.timeOfDay && sh[i].transitionIn !== 'fade') tc.push(sh[i].id);}
  const fades = sh.filter(s => s.transitionIn === 'fade').map(s => s.id + '(' + s.location.timeOfDay + ')');
  add('[4E env] continuity: each location keeps ONE layout (same seed every visit); time-of-day changes only across an explicit fade', !cont.length && !tc.length, cont.concat(tc.map(x => 'hard cut across a time change: ' + x)).join(', ') || Object.keys(seedOf).length + ' locations, 1 layout each; time transitions: ' + (fades.join(', ') || 'none'));
  // 3. walkability: every actor root position on every frame is on open ground (not inside a collider), with a 0.12 m body radius
  const walk = []; let samples = 0;
  for (const run of runs) {
    const e = E[run.key], L = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
    for (const a of run.scene.actors) for (let f = run.from; f < run.to; f += 3) {
      const pth = a.path, k = pth.findIndex(p => p.f > f), p0 = k <= 0 ? pth[k < 0 ? pth.length - 1 : 0] : pth[k - 1], p1 = k <= 0 ? p0 : pth[k], u = p1.f === p0.f ? 0 : (f - p0.f) / (p1.f - p0.f), x = p0.x + (p1.x - p0.x) * u, z = p0.z + (p1.z - p0.z) * u; samples++;
      for (const c of L.colliders) {if (c.max[1] < .06 || c.min[1] > 1.0) continue; if (a.sitting && c.kind === 'furniture' && c.min[1] > .5) continue;
        if (x + .12 > c.min[0] && x - .12 < c.max[0] && z + .12 > c.min[2] && z - .12 < c.max[2]) {walk.push(`${run.key}/${a.id}@${f - run.from} in ${c.name}`); break;}}
    }
  }
  add('[4E env] walkability: every actor position (every 3rd frame, 0.12 m body radius) is on open ground, never inside furniture / walls / props', !walk.length, walk.slice(0, 4).join(' | ') || samples + ' actor-frames clear');
  // 4. lighting: interiors carry practical lights (more at night); outdoor daytime uses the sky override; night interiors add a warm practical
  const lit = [], litRep = [];
  for (const run of runs) {const e = E[run.key], fam = FAMILY[e.key], L = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather}), lights = L.lights.length;
    const ok = fam.outdoor ? (e.timeOfDay === 'day' || lights >= 1) : (lights >= 1 && (e.timeOfDay !== 'night' || lights >= 2)); if (!ok) lit.push(run.key + ' ' + e.key + ' ' + e.timeOfDay + ' lights ' + lights);
    litRep.push((ENV_BY_KEY[e.key] ?? e.key) + '/' + e.timeOfDay + ':' + (fam.outdoor && e.timeOfDay === 'day' ? 'sky' : lights + 'L'));}
  add('[4E env] lighting: interiors have practical lights (2+ at night), outdoor daytime has the daylight sky, no unlit night set', !lit.length, lit.join(', ') || [...new Set(litRep)].join(' '));
  // 5. geometry parity: the QC occluder catalog and the renderer's layout come from the same data (renderer path = layoutFor / EnvSet cache)
  const par = [];
  for (const [key, seed] of Object.entries(seedOf)) {
    const tods = [...new Set(Object.values(E).filter(e => e.key === key).map(e => e.timeOfDay))];
    for (const tod of tods) {const a = layoutFor(key, seed, {timeOfDay: tod, weather: 'clear'}), b = buildLayout(key, seed, {timeOfDay: 'day', weather: 'clear'});
      if (JSON.stringify(a.colliders) !== JSON.stringify(b.colliders)) par.push(key + ' colliders differ at ' + tod);
      const occ = OCCLUDERS['fam:' + key] ?? []; for (const c of a.colliders.filter(c => !c.name.startsWith('canopy') && Math.abs((c.min[0] + c.max[0]) / 2) < 7 && Math.abs((c.min[2] + c.max[2]) / 2) < 6)) if (!occ.some(o => o.name === c.name)) par.push(key + ' collider ' + c.name + ' missing from QC catalog');}
  }
  add('[4E env] geometry parity: every collider the renderer builds (any time of day) is in the QC occlusion catalog; night and day share the same solids', !par.length, par.slice(0, 4).join(' | ') || Object.keys(seedOf).length + ' layouts, ' + Object.keys(seedOf).reduce((n, k) => n + (OCCLUDERS['fam:' + k]?.length ?? 0), 0) + ' catalog boxes');
  // 6. dynamic visibility: moving scenery (swept boxes of every animated part) and passing vehicles never come between the camera and a key point
  const dyn = []; let tests = 0, decor = 0, vehFrames = 0;
  for (const s of subs) {
    const run = s.run, e = E[comp.runs[s.parentIdx]?.key ?? run.key]; if (!e) {dyn.push(s.id + ': no environment run'); continue;} const L = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
    const sw = L.anims.map(sweptBox); decor += sw.filter(x => x.decor).length; const solid = sw.filter(x => !x.decor), b = bake(run.scene);
    const frames = []; for (let f = run.from; f < run.to; f += 2) frames.push(f); frames.push(run.to - 1);
    const pts = collect(run, b, frames).filter(q => q.key), cams = cam4f[s.id].c;
    for (const q of pts) {const c = cams[q.f - run.from]; if (!c) continue; const cp = c.slice(0, 3);
      const boxes = solid.concat((e.vehicles ?? []).map(v => vehicleBox(v, q.f)).filter(Boolean)); vehFrames += boxes.length - solid.length;
      for (const bx of boxes) {tests++; const t = segmentHitsBox(cp, q.p, bx); if (t !== null && t < .98) {dyn.push(`${s.id}@${q.f - run.from} ${bx.name} covers ${q.kind}:${q.id}`); break;}}}
  }
  add('[4E env] dynamic visibility: no animated scenery part (swept over its whole motion) and no passing vehicle ever blocks a face / hand / key prop, every 2nd frame of every shot', !dyn.length, dyn.slice(0, 4).join(' | ') || tests + ' segment tests clear (' + vehFrames + ' vehicle-point tests; ' + decor + ' decorative light motes exempt)');
  // 7. metaphor orbit never passes in front of the character (found on frames in the first 4E render: a debt item crossed Lito's face; props do not occlude in the box QC)
  const orb = [];
  for (const run of runs) for (const v of run.visuals.filter(v => v.visual === 'icon_ring')) {const p = run.scene.props.find(q => q.id === v.id), front = p.rest[2] + .5 * .6 + .12;
    for (const a of run.scene.actors) for (const q of a.path) if (front >= q.z - .05) orb.push(run.key + ' orbit front z ' + front.toFixed(2) + ' vs ' + a.id + ' z ' + q.z);}
  add('[4E env] metaphor orbit items pass BEHIND the character (never between camera and face / body)', !orb.length, orb.slice(0, 3).join(' | ') || 'orbit front edge behind the actor plane in every metaphor run');
  return out;
}

/** Environment manifest: what each 4E environment contains, where it is used, and its anchors / dynamics / budgets. */
export function envManifest(r) {
  const E = r.comp.env54.runs, used = {};
  for (const run of r.comp.runs) {const e = E[run.key]; (used[e.key] ??= {shots: [], times: new Set()}).shots.push(run.key); used[e.key].times.add(e.timeOfDay);}
  return Object.entries(ENV4E).map(([name, d]) => {
    const u = used[d.key], tods = u ? [...u.times] : d.times, per = tods.map(tod => {const L = buildLayout(d.key, 1, {timeOfDay: tod, weather: 'clear'}), B = FAMILY[d.base] ? buildLayout(d.base, 1, {timeOfDay: tod, weather: 'clear'}) : null;
      return {timeOfDay: tod, prims: L.prims.length, basePrims: B?.prims.length ?? 0, anims: L.anims.length, colliders: L.colliders.length, lights: L.lights.length, signs: L.signs.length, paths: L.paths.map(p => p.name), lanes: L.lanes.map(p => p.name), modules: L.modules};});
    return {name, key: d.key, base: d.base, describe: d.describe, tags: d.tags, outdoor: d.outdoor, anchors: d.anchors, traffic: d.traffic ?? null, usedIn: u?.shots ?? [], status: u ? 'used and rendered in the test story' : 'defined, NOT exercised by the test story', layouts: per};
  });
}
