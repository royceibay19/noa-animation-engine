'use strict';
// Phase 3C.2 - rebuilds the eight Phase 3C.1 preview shots (same staging as v58-phase3c1/preview.cjs, unchanged) so that
// the occlusion diagnostic and the corrected preview work on exactly what 3C.1 rendered. Read-only on all inputs.
const fs = require('node:fs'), path = require('node:path');
const read = f => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

async function buildShots(folder) {
  const root = path.resolve(__dirname, '..', '..'), dir = path.resolve(folder);
  const story = read(path.join(dir, 'story.json')), ctx = read(path.join(dir, 'contextual-events-v58.json'));
  const latest = prefix => { const f = fs.readdirSync(dir).filter(n => n.startsWith(prefix) && n.endsWith('.json')).sort().at(-1); if (!f) throw Error('Missing ' + prefix); return read(path.join(dir, f)); };
  const repair = latest('physical-repair-v58-'), advanced = latest('physical-phase3b-');
  const { bake } = await import('../../v55/rig/performer55.ts');
  const base = repair.results.find(x => x.id === 'B1' && x.status === 'compiled');
  if (!base) throw Error('Missing passed B1');
  const shots = [], runs = [], meta = [];
  for (const e of ctx.events.slice(0, 8)) {
    const start = Math.round(e.start * 30), end = Math.round(e.end * 30), n = end - start;
    const old = repair.results.find(x => x.id === e.id && x.status === 'compiled');
    let run, subject; const kind = e.kind;
    if (old) {
      run = structuredClone(old.run); subject = [0, .95, -.98];
      run.visuals = run.visuals.filter(v => v.id === 'money'); run.scene.props = run.scene.props.filter(v => v.id === 'money');
    } else {
      const a0 = advanced.results.find(x => x.id === e.id && x.run);
      run = structuredClone(a0?.run || base.run);
      const a = run.scene.actors.find(x => x.id === 'lito');
      run.scene.actors = [a]; delete a.sitting; delete a.yaw;
      a.path = [{ f: start, x: 0, z: -.98 }]; a.present = [start, end]; a.emotions = [{ f: start, e: 'neutral' }]; a.actions = [];
      run.scene.props = []; run.visuals = []; run.visualEvents = []; subject = [0, .95, -.98];
      const add = (type, lo, hi, extra) => a.actions.push({ type, start: start + Math.round(n * lo), end: start + Math.round(n * hi), ...extra });
      if (kind === 'empty-wallet') {
        a.emotions = [{ f: start, e: 'sad' }];
        run.scene.props = [{ id: 'wallet58', kind: 'paper', rest: [0, .9, -.95], heldBy: { actor: 'lito', hand: 'L' }, carry: 'chest', holdOffset: [0, 0, .04] }];
        run.visuals = [{ id: 'wallet58', visual: 'wallet58' }];
        run.visualEvents = [{ prop: 'wallet58', key: 'open', f: start + Math.round(n * .15), to: 1, ramp: Math.round(n * .25) }];
        add('look', .08, .94, { target: [0, .85, -.9] }); add('react', .55, .98, { kind: 'sad' });
      } else if (kind === 'work') {
        run.set = 'gov_office'; run.location = 'gov_office/default';
        run.scene.props = [{ id: 'paperwork58', kind: 'paper', rest: [0, .88, -.85], heldBy: { actor: 'lito', hand: 'L' }, carry: 'chest' }];
        run.visuals = [{ id: 'paperwork58', visual: 'paper_sheet' }];
        add('look', .05, .95, { target: [0, .85, -.85] }); add('count', .1, .88, { item: 'bill', count: 3, hand: 'R' });
      } else add('react', .1, .85, { kind: 'shrug' });
    }
    // Phase 3C.2 expressions: 3C.1 left every non-wallet shot on the 'neutral' preset, whose mouth curve is a smile (Lito grinned while
    // narration talked about debt). Emotion follows the narration meaning of the beat; the second key is the turn inside the beat.
    const EMO = { salary: ['hopeful', 'sad'], 'empty-wallet': ['sad', 'sad'], intro: ['neutral', 'hopeful'], work: ['determined', 'determined'], payment: ['sad', 'sad'], borrow: ['sad', 'fear'] }[kind] || ['neutral', 'neutral'];
    for (const a of run.scene.actors) {
      const lead = a.id === 'lito';
      a.emotions = lead ? [{ f: start, e: EMO[0] }, { f: start + Math.round(n * .55), e: EMO[1] }] : [{ f: start, e: 'neutral' }];
    }
    const id = 'V58-' + e.id;
    run.key = id; run.from = start; run.to = end; run.scene.frames = end; run.subjects = { [id]: subject }; run.panFrom = {}; run.storyId = 'v58-preview';
    const shot = { id, startFrame: start, endFrame: end, purpose: 'story', beat: { emotion: kind === 'empty-wallet' ? 'sad' : 'neutral', intensity: .5 },
      location: { id: run.set, layout: 'default', timeOfDay: 'day', weather: 'clear' }, cast: run.scene.actors.map(a => ({ role: a.id, position: 'center' })), props: [], actions: [],
      camera: { size: old ? 'MS' : 'MCU', angle: 'eye', move: 'hold', subject: 'lito', screenPos: 'center' }, lighting: 'neutral', transitionIn: 'cut' };
    shots.push(shot); runs.push(run); meta.push({ id, kind, old: !!old, set: run.set });
  }
  const durationInFrames = shots.at(-1).endFrame;
  const preview = { ...story, id: 'v58-phase3c2-' + Date.now(), durationInFrames, shots, runs, cast: [...story.cast, { role: 'counterparty58', character: 'james' }],
    wardrobe53: [], env54: undefined, camera51: {}, corrections: {}, narration: { ...story.narration, endFrame: durationInFrames } };
  return { preview, meta, bake };
}
module.exports = { buildShots, read };
