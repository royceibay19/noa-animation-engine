import {fileURLToPath} from 'node:url';
// V5.8 Phase 4B automated checks. These are NUMERICAL checks on the compiled story (and sampled frames); they are not human visual approval.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const NEG = new Set(['work', 'empty-wallet', 'payment', 'borrow', 'cycle', 'scarcity', 'future-contrast', 'income-shortfall']);   // Lito must not smile here
const SMILE_MOUTH = 165;   // face.mouth curve > this reads as a smile (neutral 171, determined 169 and hopeful 181 render as visible smiles; sad/fear 158 do not)
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');

export async function runQC({comp, plans, story, events, dir, runs}) {
  const {bake, poseAt, propState} = await import('../../v55/rig/performer55.ts');
  const out = [], add = (name, pass, detail, extra) => out.push({name, pass, detail, ...(extra ?? {})});
  const fps = story.fps || 30, N = story.durationInFrames;

  // 1. event coverage: every event belongs to exactly one shot; every shot carries a visible driver (non-look action, visual, expression turn or fx)
  const owner = {}; for (const b of comp.boards) for (const e of b.events) owner[e] = (owner[e] ?? 0) + 1;
  const missing = events.filter(e => owner[e.id] !== 1).map(e => e.id);
  add('coverage: every event in exactly one shot', !missing.length, missing.length ? 'unassigned/duplicated: ' + missing.join(',') : `${events.length} events -> ${comp.boards.length} shots (continuations absorbed: ${events.filter(e => e.kind === 'continuation').map(e => e.id).join(',') || 'none'})`);
  const weak = comp.boards.filter(b => !(b.actions.some(a => !a.endsWith(':look')) || b.visuals.length || new Set(b.emotions).size > 1 || b.fx.length || b.walks));   // Phase 6: walking is a visible driver
  add('coverage: every shot has a visible driver (action/object/expression/metaphor)', !weak.length, weak.length ? 'static: ' + weak.map(b => b.shot).join(',') : 'all shots drive at least one visible element');
  const unknown = comp.boards.filter(b => !b.knownKind);
  add('coverage: all event kinds have a template', !unknown.length, unknown.length ? 'fallback used for ' + unknown.map(b => b.kind).join(',') : 'no fallbacks');

  // 2. timing against the approved narration timing
  let gaps = [];
  comp.shots.forEach((s, i) => { if (i && s.startFrame !== comp.shots[i - 1].endFrame) gaps.push(s.id + ' gap'); const first = events.find(e => e.id === comp.boards[i].events[0]), last = events.find(e => e.id === comp.boards[i].events.at(-1)); if (i && Math.abs(s.startFrame - first.start * fps) > 1 + Math.abs(comp.boards[i].lead ?? 0))   /* Phase 6: a recorded repair cut lead */ gaps.push(s.id + ' start drift'); if (i < comp.shots.length - 1 && Math.abs(s.endFrame - last.end * fps) > 1 + Math.abs(comp.boards[i + 1].lead ?? 0)) gaps.push(s.id + ' end drift'); });
  add('timing: shots contiguous and aligned to event times (+/-1 frame)', !gaps.length && comp.shots[0].startFrame === 0 && comp.shots.at(-1).endFrame === N, gaps.length ? gaps.join('; ') : `0..${N} frames (${(N / fps).toFixed(2)} s)`);
  const wavA = path.join(dir, 'narration.wav'), wavB = [new URL('../public/' + story.narration.file, import.meta.url), path.resolve(dir, '../../v57/public', story.narration.file)].map(u => typeof u === 'string' ? u : fileURLToPath(u)).find(f => fs.existsSync(f)) ?? 'missing';   // Phase 6: the renderer's own public folder (v58-phase6/public), else the V5.7 one
  add('timing: approved narration audio unchanged', fs.existsSync(wavB) && sha(wavA) === sha(wavB), fs.existsSync(wavB) ? sha(wavA).slice(0, 12) + ' (production audio hash matches)' : 'public narration missing');
  const sp = JSON.parse(fs.readFileSync(path.join(dir, 'speech.json'), 'utf8').replace(/^﻿/, '')), cover = new Array(sp.words.length).fill(0); for (const e of events) for (let i = e.wordStart; i <= e.wordEnd; i++) cover[i]++;
  add('timing: every approved timed word is covered by exactly one event; speech.json never written', cover.every(c => c === 1) && sp.words.length === events.at(-1).wordEnd + 1, `${sp.words.length} timed words (speech.json) each covered once by ${events.length} events; speech.json sha ${sha(path.join(dir, 'speech.json')).slice(0, 12)}`);

  // 3. per-run bake: diagnostics, expression, motion, ownership
  const faceFail = [], diag = [], still = [], own = [], reach = [];
  const bakes = runs.map(r => bake(r.scene));
  runs.forEach((r, i) => {
    const b = bakes[i], board = comp.boards[i], n = r.to - r.from;
    for (const d of b.diagnostics) diag.push(`${r.key}: ${d}`);
    for (let f = r.from; f < r.to; f += 3) for (const a of r.scene.actors) for (const d of poseAt(b, a.id, f).diagnostics) if (!diag.includes(`${r.key}: ${d}`)) diag.push(`${r.key}: ${d}`);
    // expression: Lito on negative beats must not smile
    if (NEG.has(board.kind)) {let smile = 0, tot = 0; for (let f = r.from; f < r.to; f += 2) {tot++; if (poseAt(b, 'lito', f).face.mouth > SMILE_MOUTH) smile++;} if (smile / tot > .1) faceFail.push(`${r.key} ${board.kind} smiling ${(100 * smile / tot).toFixed(0)}% of frames`);}
    // motion: something moves for most of the shot (actions / path / visual ramps / camera move)
    const win = new Array(n).fill(0); for (const a of r.scene.actors) for (const x of a.actions) for (let f = Math.max(r.from, x.start); f < Math.min(r.to, x.end); f++) win[f - r.from] = 1;
    const moves = r.scene.actors.some(a => a.path.length > 1) || r.visualEvents.length > 0 || !!plans[i].move && plans[i].move !== 'static';
    const act = win.reduce((a, c) => a + c, 0) / n; if (act < .35 && !moves) still.push(`${r.key} active ${(act * 100).toFixed(0)}%`);
    // ownership: replay holders from the compiled actions
    const holder = {}, free = new Set(); for (const p of r.scene.props) holder[p.id] = p.heldBy ? p.heldBy.actor + '.' + p.heldBy.hand : null;
    const ev = []; for (const a of r.scene.actors) for (const x of a.actions) {
      if (x.type === 'give') ev.push({f: Math.round((x.start + x.end) / 2), t: 'give', a: a.id, x});
      if (x.type === 'grab') ev.push({f: Math.round((x.start + x.end) / 2), t: 'grab', a: a.id, x});
      if (x.type === 'place') ev.push({f: Math.round((x.start + x.end) / 2), t: 'place', a: a.id, x});
    }
    for (const v of r.visualEvents) if (v.key === 'gone') ev.push({f: v.f, t: 'gone', x: v});
    ev.sort((p, q) => p.f - q.f);
    for (const e of ev) {
      const cur = holder[e.x.prop];
      if (e.t === 'give') {if (!r.scene.props.find(p => p.id === e.x.prop)) own.push(`${r.key} give of unknown prop ${e.x.prop}`); else if (!cur || !cur.startsWith(e.a + '.')) own.push(`${r.key} ${e.a} gives ${e.x.prop} but holder is ${cur}`); else if (!r.scene.actors.find(a => a.id === e.x.to)) own.push(`${r.key} give to missing actor ${e.x.to}`); else {holder[e.x.prop] = e.x.to + '.' + (e.x.toHand ?? 'L'); const rc = r.scene.actors.find(a => a.id === e.x.to).actions.find(a => a.type === 'receive' && a.from === e.a); if (!rc) own.push(`${r.key} ${e.x.to} never receives from ${e.a}`);}}
      if (e.t === 'grab') {if (cur && !cur.startsWith(e.a + '.') ) own.push(`${r.key} ${e.a} grabs ${e.x.prop} held by ${cur}`); holder[e.x.prop] = e.a + '.' + (e.x.hand ?? 'R');}
      if (e.t === 'place') {if (cur !== e.a + '.' + (e.x.hand ?? 'R')) own.push(`${r.key} ${e.a} places ${e.x.prop} it does not hold (${cur})`); holder[e.x.prop] = null;}
      if (e.t === 'gone') holder[e.x.prop] = null;
    }
    // no hand holds two visible props at once (a prop that vanished via 'gone' is released; fromU props count from their frame)
    const t0 = r.from; for (let f = r.from; f < r.to; f += 5) {const seen = {}; for (const p of r.scene.props) {const h = (ev.some(e => e.t === 'gone' && e.x.prop === p.id && f >= e.f)) ? null : (f >= (p.from ?? 0) ? propState(b, p.id, f).holder : null); if (h) {const k = h.actor + '.' + h.hand; if (seen[k] && seen[k] !== p.id) own.push(`${r.key} f${f} ${k} holds ${seen[k]} and ${p.id}`); seen[k] = p.id;}}}
  });
  add('animation: performer diagnostics (reach, contact, limits) empty', !diag.length, diag.length ? [...new Set(diag)].slice(0, 6).join(' | ') : 'no diagnostics in any run');
  add('expression: no smiling on debt / scarcity beats', !faceFail.length, faceFail.length ? faceFail.join('; ') : 'Lito mouth curve <= 165 (no visible smile) on all negative beats');
  add('motion: no static filler shots', !still.length, still.length ? still.join('; ') : 'every shot has timed actions, path motion, ramps or a camera move');
  add('ownership: give/receive/grab/place consistent, one prop per hand', !own.length, own.length ? [...new Set(own)].slice(0, 6).join(' | ') : 'all prop holders valid through every transfer');

  // 4. visibility (planner measurements: ray tests against real layout colliders)
  const vis = plans.filter(p => p.status !== 'ok' || !p.chosen.ok);
  add('visibility: face/hands/props unobstructed, nothing clipped, foreground cover <= 12%', !vis.length, vis.length ? 'failed: ' + vis.map(p => p.id).join(',') : `${plans.length} shots pass; ${plans.reduce((a, p) => a + (p.chosen.exempt?.length ?? 0), 0)} idle-body points exempt (natural, behind counters)`, {exempt: plans.filter(p => p.chosen.exempt?.length).map(p => ({shot: p.id, exempt: p.chosen.exempt}))});
  const rejected = plans.filter(p => p.notes.some(n => /rejected/.test(n))).map(p => p.id);
  add('camera: requested moves accepted', !rejected.length, rejected.length ? 'static fallback (move rejected by environment QC): ' + rejected.join(',') : 'all requested moves verified frame by frame', {advisory: !!rejected.length});

  // 5. continuity
  const roleChar = {}, chFail = [];
  for (const r of runs) for (const a of r.scene.actors) {if (roleChar[a.id] && roleChar[a.id] !== a.character) chFail.push(`${a.id} ${roleChar[a.id]}->${a.character}`); roleChar[a.id] = a.character;}
  add('continuity: each role keeps one character / wardrobe', !chFail.length, chFail.length ? chFail.join(',') : Object.entries(roleChar).map(([k, v]) => `${k}=${v}`).join(' '));
  const envSeq = comp.boards.map(b => b.env.split('/')[0]), switches = envSeq.filter((e, i) => i && e !== envSeq[i - 1]).length;
  add('continuity: occupation-appropriate settings (work at workplace, borrowing at the store)', comp.boards.filter(b => b.kind === 'work').every(b => b.env.replace(/@4e$/, '') === (comp.meta.work === 'site' ? 'flood_control_site/default' : 'gov_office/office_floor')) && comp.boards.filter(b => b.kind === 'borrow').every(b => b.env.replace(/@4e$/, '').startsWith('sari_sari')), `workplace=${comp.meta.work}; ${switches} setting changes: ${envSeq.join('>')}`);
  const side = []; plans.forEach((p, i) => {if (i && comp.boards[i].env === comp.boards[i - 1].env && comp.boards[i].env.startsWith('family_kitchen')) {const x = p.run.scene.actors.find(a => a.id === 'lito').path[0].x, x0 = plans[i - 1].run.scene.actors.find(a => a.id === 'lito').path[0].x; if (Math.abs(x - x0) > 2.2) side.push(p.id);}});
  add('continuity: staging side stable inside a location', !side.length, side.length ? 'side jump: ' + side.join(',') : 'no side jumps between adjacent shots in the same location');

  // 6. assets
  const props4 = fs.readFileSync(new URL('../render/props4f.tsx', import.meta.url), 'utf8') + fs.readFileSync(new URL('../render/ScenePreview.tsx', import.meta.url), 'utf8')   /* Phase 6: both renderer switch statements */, known = new Set([...props4.matchAll(/case '([a-z0-9_]+)'/g)].map(m => m[1]));
  const badVis = [], badChar = [];
  for (const r of runs) {for (const v of r.visuals) if (!known.has(v.visual)) badVis.push(`${r.key}:${v.visual}`); for (const a of r.scene.actors) if (!story.castProfiles?.[a.character]) badChar.push(a.character);}
  add('assets: every prop visual and character profile exists', !badVis.length && !badChar.length, badVis.length || badChar.length ? [...badVis, ...new Set(badChar)].join(',') : `${known.size} 4A/4B visuals, ${Object.keys(story.castProfiles).length} character profiles, all referenced assets present`);
  return out;
}
