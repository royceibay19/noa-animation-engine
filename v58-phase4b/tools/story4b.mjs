// Phase 4B pipeline stage (no rendering): load story + events, compile, register occluders, plan every shot (3C.2 planner, extended).
import fs from 'node:fs';
import path from 'node:path';
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
export async function build(folder, opts = {}) {
  const dir = path.resolve(folder), story = read(path.join(dir, 'story-final.json')), ctx = read(path.join(dir, 'contextual-events-v58.json'));
  const {compile, ENVKEY} = await import('./compile4b.mjs');
  const {registerFamily} = await import('../rig/catalog4b.ts');
  const {planShot} = await import('../rig/planner4b.ts');
  const {FAMILY} = await import('../../v54/env/families.ts');
  // actor templates per character come from the approved production runs (keeps headScale / torso proportions and wardrobe fields)
  const tmpl = {};
  for (const r of story.runs) for (const a of r.scene.actors) if (!tmpl[a.character]) {const {id, path: _p, emotions, actions, present, words, sitting, seed, gait, ...rest} = a; tmpl[a.character] = rest;}
  const lang = opts.lang ?? ctx.language ?? story.lang ?? 'tl';
  const comp = compile(ctx.events, {...story, lang}, {lang, actorTemplates: tmpl});
  for (const k of new Set(Object.values(comp.env54.runs).map(r => r.key))) if (FAMILY[k]) registerFamily(k, comp.env54.runs[Object.keys(comp.env54.runs).find(i => comp.env54.runs[i].key === k)].seed);
  const plans = []; let prevStage;
  comp.shots.forEach((s, i) => {const p = planShot(comp.runs[i], s.camera.size, prevStage); plans.push(p); if (p.staging !== 'as-staged') prevStage = p.staging;});
  return {dir, story, ctx, comp, plans, lang, tmpl};
}
if (process.argv[2]) {
  const {comp, plans} = await build(process.argv[2]);
  plans.forEach((p, i) => { const b = comp.boards[i], m = p.chosen; console.log(p.id, b.kind.padEnd(16), b.events.join('+').padEnd(8), p.status.padEnd(4), (p.move ?? '').padEnd(14), 'face', m.minFace.toFixed(2), 'hand', m.minHand.toFixed(2), 'prop', m.minProp.toFixed(2), 'fg', m.fgCover.toFixed(2), m.offscreen.length ? 'OFF:' + m.offscreen.slice(0, 3).join('|') : '', (m.exempt?.length ? 'exempt:' + m.exempt.length : '')); });
}
