// V5.8 Phase 4B - narration-driven visual storytelling compiler (reusable: keyed on event.kind + cast occupation + language, never on event ids).
// Input : contextual events (Phase 2 output; kind / start / end / phrase), the story (cast, words, narration, fps), options {lang}.
// Output: shots + staged runs (actors, props with ownership, timed actions, expressions, visual-event ramps), env54 table, 2D fx, and a storyboard report.
// Templates describe beats as FRACTIONS of the shot (u in 0..1) so they work for any shot length.
import {FAMILY} from '../../v54/env/families.ts';
import {trafficFor, ENV4E} from '../env/envdefs4e.ts';   // registers the 4E families (same module in Node and in the renderer bundle)
import {LOCATIONS} from '../../m4/rig/locations.ts';
import {bake, poseAt, propWorld} from '../../v55/rig/performer55.ts';
import {T6} from './templates6.mjs';

export const STR = {
  tl: {debt: 'UTANG', scarcity: 'SCARCITY MINDSET', bills: 'BAYARIN|PAGKAIN', budget: 'RENTA|PAGKAIN|KURYENTE', cta: ['MAG-COMMENT', 'MAG-SUBSCRIBE']},
  en: {debt: 'DEBT', scarcity: 'SCARCITY MINDSET', bills: 'BILLS|FOOD', budget: 'RENT|FOOD|POWER', cta: ['COMMENT', 'SUBSCRIBE']},
};
export const ENVKEY = {site: ENV4E.site.key, office: 'gov_office/office_floor', home: ENV4E.home.key, store: ENV4E.store.key, mind: ENV4E.mind.key, door: ENV4E.door.key};
const defOf = k => FAMILY[k]?.def ?? LOCATIONS[k];
const mark = (k, m) => { const p = defOf(k).marks[m].pos; return [p[0], p[2]]; };
const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const EXTRAS = ['james', 'emma', 'mia', 'sam'];   // Phase 6: a role named by the narration but missing from the cast gets a built-in V4 design (casting, recorded in castExtra)
const FILLER_MAX = 1.5;   // a "continuation" shorter than this is absorbed by the previous shot (grammatical filler), longer ones get a reprise shot

/** occupation -> workplace environment (reusable rule; extend the table for other occupations) */
export function workplaceFor(profile) {
  const role = profile?.role ?? '', acc = profile?.accessories ?? [];
  if (role === 'worker' || acc.includes('hard-hat')) return 'site';
  return 'office';
}

const mk = (type, lo, hi, extra = {}) => ({ type, lo, hi, ...extra });
/** Two short handwriting lines on an upright page, in PAGE-LOCAL metres (u right, v up); the first point of line 2 is a pen-up move (no ink). */
const scribbleLocal = () => { const pts = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) pts.push({uv: [+(-.06 + k * .035).toFixed(3), +(.035 - j * .05 + (k % 2 ? .006 : -.006)).toFixed(3)], up: j > 0 && k === 0}); return pts; };
/** (kept for flat surfaces) Two short handwriting lines on a flat ledger centred at C: 4 + 4 pen points; the first point of line 2 is a pen-up move (no ink). */
const scribble = (C, y) => { const pts = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) pts.push({p: [+(C[0] - .09 + k * .06).toFixed(3), y, +(C[2] - .04 + j * .07 + (k % 2 ? .008 : -.008)).toFixed(3)], up: j > 0 && k === 0}); return pts; };
/** Salary counted bill by bill on the workbench: three separate bill props are picked from a pile and stacked (the performer attaches / detaches each). */
function salaryCounting(c, cx, cz) {   // bench BESIDE Lito, in his own depth plane (the 2D rig cannot reach forward in depth)
  const Lx = cx - .1, Lz = +(cz + .1).toFixed(3), B = [+(Lx + .4).toFixed(3), 0, Lz], zf = +(Lz + .03).toFixed(3), bx0 = +(Lx + .22).toFixed(3), sx = +(Lx + .34).toFixed(3), y0 = .6;
  return {
    env: c.work, camera: {size: 'MS', move: {kind: 'dolly-in', amt: .06}}, lighting: 'neutral', noRestage: true,
    actors: [{id: 'lito', x: Lx, z: Lz, emo: [[0, 'hopeful'], [.75, 'sad']], actions: [mk('look', 0, .1, {target: [bx0, .7, zf]}), mk('count', .1, .9, {item: 'coin', count: 3, hand: 'R', coins: ['b1', 'b2', 'b3'], stackAt: [sx, y0, zf]})]}],
    props: [0, 1, 2].map(i => ({id: 'b' + (i + 1), kind: 'paper', rest: [bx0, +(y0 + (2 - i) * .004).toFixed(3), zf]})).concat([{id: 'bench', kind: 'paper', rest: [B[0], 0, B[2]]}, {id: 'env', kind: 'paper', rest: [+(B[0] + .17).toFixed(3), .585, zf]}]),
    anchor: {type: 'event', ev: 'attach', prop: 'b1', what: 'first bill picked up (individual counting)'},
    visuals: [{id: 'b1', visual: 'bill'}, {id: 'b2', visual: 'bill'}, {id: 'b3', visual: 'bill'}, {id: 'bench', visual: 'workbench'}, {id: 'env', visual: 'envelope4b'}],
    ve: [{prop: 'env', key: 'open', u: 0, to: 1, ramp: .01}, {prop: 'env', key: 'bills', u: 0, to: 0, ramp: .01}, {prop: 'bench', key: 'w', u: 0, to: .5, ramp: .01}], flags: [],
  };
}

// ------------------------------------------------------------------------------------------------ templates (one per event kind)
// ctx: {env(key name), S: strings, occ: occurrence index of this kind, dur: seconds, name, work: 'site'|'office', lang}
const T = {
  salary(c) {
    const env = c.work, [cx, cz] = mark(ENVKEY[env], 'center'), z = cz + .12, v = c.occ;
    const count = false;
    if (v >= 1) return salaryCounting(c, cx, cz);
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .07}}, lighting: 'neutral', anchor: {type: 'event', ev: 'transfer', prop: 'pay', what: 'salary envelope changes hands'},
      actors: [
        {id: 'lito', x: cx - .35, z, emo: count ? [[0, 'hopeful'], [.72, 'sad']] : [[0, 'curious'], [.5, 'hopeful']],
          actions: [mk('receive', .14, .5, {from: 'paymaster', hand: 'R'}), mk('look', 0, .14, {target: 'paymaster'}), ...(count ? [mk('count', .7, .97, {item: 'bill', count: 4, hand: 'L'})] : [mk('look', .56, .97, {target: [cx - .3, .86, z + .06]})])]},   // Phase 5: looks down at the envelope as it opens (was a joy fling that snapped the held envelope when timed to the word)
        {id: 'paymaster', char: 'james', x: cx + .35, z, emo: [[0, 'neutral']], actions: [mk('give', .14, .5, {prop: 'pay', hand: 'L', to: 'lito', toHand: 'R'})]},
      ],
      props: [{id: 'pay', kind: 'paper', rest: [cx + .5, .8, z - .1], heldBy: {actor: 'paymaster', hand: 'L'}, carry: 'chest', holdOffset: [0, 0, .04]},
        ...(count ? [{id: 'cash', kind: 'paper', rest: [cx - .3, .8, z - .1], heldBy: {actor: 'lito', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04], fromU: .66}] : [])],
      visuals: [{id: 'pay', visual: 'envelope4b'}, ...(count ? [{id: 'cash', visual: 'billfan'}] : [])],
      ve: count ? [{prop: 'pay', key: 'open', u: .52, to: 1, ramp: .1}, {prop: 'pay', key: 'out', u: .6, to: 1, ramp: .08}, {prop: 'pay', key: 'gone', u: .66, to: 1, ramp: .01}, {prop: 'cash', key: 'n', u: 0, to: 4, ramp: .01}, {prop: 'cash', key: 'riffle', u: .7, to: 1, ramp: .02}]
        : [{prop: 'pay', key: 'open', u: .6, to: 1, ramp: .12}, {prop: 'pay', key: 'out', u: .7, to: .5, ramp: .12}],
    };
  },
  'empty-wallet'(c) {
    const env = 'home', [cx, cz] = mark(ENVKEY.home, 'right'), x = cx + .95, z = cz - .0, v = c.occ;
    return {
      env, camera: {size: 'MCU', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', anchor: v ? {type: 've', prop: 'wallet', key: 'open', idx: 0, at: 'mid', what: 'wallet opens (already empty)'} : {type: 've', prop: 'wallet', key: 'bills', idx: 1, at: 'mid', what: 'the last bills disappear from the wallet (depletion)'},
      actors: [{id: 'lito', x, z, emo: [[0, 'sad']], actions: [mk('look', .05, .9, {target: [x, .85, z + .05]}), mk('react', v ? .5 : .55, .98, {kind: 'sad'})]}],
      props: [{id: 'wallet', kind: 'paper', rest: [x, .9, z + .03], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'wallet', visual: 'wallet4b'}],
      ve: [{prop: 'wallet', key: 'open', u: .15, to: 1, ramp: .25}, {prop: 'wallet', key: 'bills', u: 0, to: v ? 0 : 1, ramp: .01}, {prop: 'wallet', key: 'bills', u: .45, to: 0, ramp: .1}, {prop: 'wallet', key: 'coin', u: .3, to: v ? 0 : 1, ramp: .02}],
    };
  },
  intro(c) {
    const env = 'door', [cx, cz] = mark(ENVKEY.door, 'center'), ent = defOf(ENVKEY.door).marks.offscreen.pos;
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'hopeful', transitionIn: 'fade', noRestage: true, anchor: {type: 'fx', fx: 'name', overlay: true, enter: 8, what: 'name card appears (half faded in on the word)'},
      actors: [{id: 'lito', x: cx - 1.0, z: cz + .05, path: [[0, cx - 1.0, cz + .05], [.62, cx, cz]], emo: [[0, 'neutral'], [.7, 'hopeful']], actions: [mk('look', .55, 1, {target: [cx, 1.05, cz + 3]})]}],
      props: [], visuals: [], ve: [], fx: [{type: 'name', text: c.name.toUpperCase(), at: Math.round(c.dur * 30 * .35)}],
    };
  },
  work(c) {
    const env = c.work, k = ENVKEY[env], [cx, cz] = mark(k, 'center'), v = c.occ, z = cz + .1;
    if (env === 'office') {   // non-construction occupations: desk-side paperwork at the service counter (kept simple; not exercised by the Lito story)
      return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', actors: [{id: 'lito', x: cx, z: cz - .3, emo: [[0, 'determined']], actions: [mk('react', .2, .9, {kind: 'shrug'})]}], props: [], visuals: [], ve: []};
    }
    const x0 = cx - .55, x1 = cx + .45, tired = v >= 1;
    return {   // construction: carry a block from the pile to the workbench (grab -> walk -> place), then a tired shrug
      env, camera: {size: 'MS', move: {kind: 'truck', amt: .25}}, lighting: tired ? 'cool' : 'neutral', noRestage: true, anchor: [{type: 'event', ev: 'attach', prop: 'blk', what: 'hand grips the hollow block (work starts)'}, {type: 'event', ev: 'detach', prop: 'blk', what: 'block set down on the bench (work done)'}],
      actors: [{id: 'lito', x: x0 - .3, z, path: [[0, x0 - .3, z], [.2, x0 - .3, z], [.66, x1 - .3, z]], gait: tired ? 'tired' : 'walk', emo: [[0, 'sad']],
        actions: [mk('grab', .04, .2, {prop: 'blk', hand: 'R', hold: 'chest'}), mk('place', .68, .86, {prop: 'blk', hand: 'R', at: [x1 - .1, .62, z - .12]}), mk('react', .88, .99, {kind: tired ? 'sad' : 'shrug'})]}],
      props: [{id: 'blk', kind: 'block', rest: [x0 - .12, .6, z - .05], carry: 'side', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'blk', visual: 'block'}, {id: 'pile', visual: 'blockpile'}, {id: 'bench', visual: 'workbench'}],
      staticProps: [{id: 'pile', at: [x0 - .02, 0, z - .08]}, {id: 'bench', at: [x1, 0, z - .1]}], ve: [{prop: 'pile', key: 'n', u: 0, to: 6, ramp: .01}],
    };
  },
  payment(c) {
    const env = 'home', [cx, cz] = mark(ENVKEY.home, 'right'), x = cx + .5, z = cz + 1.4, v = c.occ;   // in front of the chairs, table behind them
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true, anchor: {type: 'event', ev: 'transfer', prop: 'money', what: 'money handed to the creditor (debt payment)'},
      actors: [
        {id: 'lito', x: x - .35, z, emo: [[0, 'sad']], actions: [mk('give', .12, .4, {prop: 'money', hand: 'R', to: 'creditor', toHand: 'L'}), mk('look', .42, .75, {target: [x + .45, .95, z]}), mk('react', .6, .97, {kind: 'sad'})]},
        {id: 'creditor', char: 'emma', x: x + .4, z, emo: [[0, 'determined']], actions: [mk('receive', .12, .4, {from: 'lito', hand: 'L'})]},
      ],
      props: [{id: 'money', kind: 'paper', rest: [x - .3, .8, z - .1], heldBy: {actor: 'lito', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}, {id: 'debts', kind: 'paper', rest: [x + .5, .8, z - .1], heldBy: {actor: 'creditor', hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'money', visual: 'billfan'}, {id: 'debts', visual: 'debtpile', text: c.S.debt}],
      ve: [{prop: 'money', key: 'n', u: 0, to: v ? 6 : 5, ramp: .01}, {prop: 'debts', key: 'n', u: 0, to: 4, ramp: .01}, {prop: 'debts', key: 'n', u: .7, to: v ? 8 : 6, ramp: .2}],
    };
  },
  borrow(c) {   // both stand OUTSIDE the store window (no grille between them and the camera); the vendor keeps the credit ledger and writes in it
    const env = 'store', k = ENVKEY.store, [cx, cz] = mark(k, 'center'), vx = cx + .35;
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true, anchor: [{type: 'cut', what: 'cut to the store: Lito turns to the vendor (borrowing revealed); the credit entry is written as follow-through'}, {type: 'action', actor: 'lito', act: 'offer', what: 'Lito reaches out to ask for credit (gesture apex)'}, {type: 'pen', which: 'first', what: 'pen touches the credit page (the debt is written down)'}],
      actors: [
        {id: 'lito', x: cx - .4, z: cz, emo: [[0, 'sad']], actions: [mk('look', 0, .12, {target: 'vendor'}), mk('hesitate', .12, .4, {target: 'vendor', hand: 'R'}), mk('offer', .42, .72, {to: 'vendor', hand: 'R'})]},
        {id: 'vendor', char: 'mia', x: vx, z: cz, emo: [[0, 'neutral']], actions: []},
      ],
      props: [{id: 'book', kind: 'paper', rest: [vx - .05, .9, cz], heldBy: {actor: 'vendor', hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'pen', kind: 'paper', rest: [vx + .2, .5, cz], heldBy: {actor: 'vendor', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],
      visuals: [{id: 'book', visual: 'board'}, {id: 'pen', visual: 'pen'}],
      writes: [{actor: 'vendor', hand: 'R', visual: 'book', onProp: 'book', lo: .4, hi: .98, local: scribbleLocal()}],   // the credit entry: pen-to-paper on the page she holds (4D approximation removed)
      ve: [], flags: [],
    };
  },
  cycle(c) {   // repetition: Lito paces the same stretch again and again (work -> pay -> debt icons orbit him), arrows loop on the floor
    const env = 'mind', X = .3, Z = .25, path = [[0, -X, Z], [.26, X, Z], [.34, X, Z], [.6, -X, Z], [.68, -X, Z], [1, X, Z]];
    return {
      env, camera: {size: 'WS', move: {kind: 'pull-out', amt: .06}}, lighting: 'memory', noRestage: true, anchor: {type: 'effect', what: 'first pulse of the debt-cycle ring'},
      actors: [{id: 'lito', x: -X, z: Z, path, gait: 'tired', emo: [[0, 'sad']], actions: []}],
      props: [{id: 'icons', kind: 'paper', rest: [0, 1.0, -.3]}, {id: 'ring', kind: 'paper', rest: [0, .03, .2]}],
      visuals: [{id: 'icons', visual: 'icon_ring', text: c.S.debt}, {id: 'ring', visual: 'cycle_ring'}], ve: [],
    };
  },
  scarcity(c) {
    const env = 'mind', v = c.occ, [cx, cz] = mark(ENVKEY.mind, 'center');
    if (v === 0) return {   // naming the concept
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'dramatic', noRestage: true, anchor: {type: 've', prop: 'card', key: 'show', idx: 1, at: 'mid', overlay: true, what: 'concept title card pops in'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']], actions: [mk('look', .1, .5, {target: [cx, 1.9, cz - .4]}), mk('react', .6, .95, {kind: 'sad'})]}],
      props: [{id: 'card', kind: 'paper', rest: [cx, 1.78, cz - .5]}], visuals: [{id: 'card', visual: 'title_card', text: c.S.scarcity}], ve: [{prop: 'card', key: 'show', u: 0, to: 0, ramp: .01}, {prop: 'card', key: 'show', u: .3, to: 1, ramp: .08}], fx: [{type: 'vignette', from: 1.0, to: .85}],
    };
    if (v === 1) return {   // "when money is short": checks an empty wallet
      env, camera: {size: 'MCU', move: {kind: 'push-in', amt: .06}}, lighting: 'dramatic', noRestage: true, anchor: {type: 've', prop: 'wallet', key: 'open', idx: 0, at: 'mid', what: 'wallet opens: no money (scarcity)'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']], actions: [mk('look', .05, .9, {target: [cx, .85, cz + .05]}), mk('react', .55, .97, {kind: 'sad'})]}],
      props: [{id: 'wallet', kind: 'paper', rest: [cx, .9, cz + .03], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'wallet', visual: 'wallet4b'}], ve: [{prop: 'wallet', key: 'open', u: .1, to: 1, ramp: .25}, {prop: 'wallet', key: 'bills', u: 0, to: 0, ramp: .01}], fx: [{type: 'vignette', from: .9, to: .7}],
    };
    return {   // attention narrows to urgent needs
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', noRestage: true, anchor: {type: 've', prop: 'orbit', key: 'close', idx: 1, at: 'onset', soft: true, what: 'necessities start crowding in (continuous)'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'sad']], actions: [mk('look', .05, .35, {target: [cx - .7, 1.0, cz + .1]}), mk('look', .4, .7, {target: [cx + .7, 1.1, cz + .1]}), mk('look', .72, 1, {target: [cx, 1.2, cz + .3]}), mk('react', .7, .98, {kind: 'sad'})]}],
      props: [{id: 'orbit', kind: 'paper', rest: [cx, 1.0, cz]}], visuals: [{id: 'orbit', visual: 'worry_orbit', text: c.S.bills}],
      ve: [{prop: 'orbit', key: 'close', u: 0, to: .3, ramp: .01}, {prop: 'orbit', key: 'close', u: .1, to: 1, ramp: .8}], fx: [{type: 'vignette', from: 1.0, to: .78}],
    };
  },
  'future-contrast'(c) {
    const env = 'mind', [cx, cz] = mark(ENVKEY.mind, 'center');
    return {
      env, camera: {size: 'WS', move: {kind: 'push-in', amt: .07}}, lighting: 'cool', noRestage: true, anchor: {type: 'action', actor: 'lito', act: 'point', what: 'points at the savings jar / future home (gesture apex)'},
      actors: [{id: 'lito', x: cx, z: cz + .5, emo: [[0, 'sad']], actions: [mk('look', .08, .4, {target: [cx, 1.0, cz + .5 + .1]}), mk('look', .4, .74, {target: [cx - .2, .5, cz - 2.4]}), mk('look', .76, 1, {target: [cx, .95, cz + .8]}), mk('point', .45, .7, {target: [cx - .4, .6, cz - 2.4], hand: 'R'})]}],
      props: [{id: 'near', kind: 'paper', rest: [cx, 1.0, cz + .55]}, {id: 'jar', kind: 'paper', rest: [cx - .55, 0, cz - 2.5]}, {id: 'home', kind: 'paper', rest: [cx + .6, 0, cz - 2.6]}],
      visuals: [{id: 'near', visual: 'worry_orbit', text: c.S.bills}, {id: 'jar', visual: 'jar'}, {id: 'home', visual: 'futurehouse'}],
      ve: [{prop: 'near', key: 'close', u: 0, to: 1, ramp: .01}, {prop: 'jar', key: 'fill', u: 0, to: .7, ramp: .01}], fx: [{type: 'vignette', from: .55, to: .7}],
    };
  },
  nonjudgment(c) {
    const env = 'home', bx = -1.05, bz = -.3;
    return {   // calm, orderly budgeting: seated, labelled piles, WRITING on an upright page held at the chest with a pen - no blame
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', noRestage: true, anchor: [{type: 'pen', which: 'last', what: 'last pen stroke of the budget entry (responsible planning completes)'}, {type: 'pen', which: 'first', what: 'first pen stroke of the budget entry (planning starts)'}],
      actors: [{id: 'lito', x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, 'neutral'], [.4, 'hopeful']], actions: [mk('look', .05, .3, {target: [-.3, .8, -.35]})]}],
      props: [{id: 'book', kind: 'paper', rest: [bx - .1, .9, bz], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'budgetboard', kind: 'paper', rest: ENV4E.home.anchors.wallBoard.p}, {id: 'pen', kind: 'paper', rest: [bx + .2, .5, bz], heldBy: {actor: 'lito', hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],
      visuals: [{id: 'book', visual: 'board'}, {id: 'budgetboard', visual: 'budget_board', text: c.S.budget}, {id: 'pen', visual: 'pen'}, {id: 'piles', visual: 'budget_piles', text: c.S.budget}],
      staticProps: [{id: 'piles', at: [-.36, .78, -.45]}],
      writes: [{actor: 'lito', hand: 'R', visual: 'book', onProp: 'book', lo: .22, hi: .97, local: scribbleLocal()}],
      ve: [], flags: [],
    };
  },
  'income-shortfall'(c) {
    const env = 'home', bx = -1.05, bz = -.3;
    return {
      env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', noRestage: true, anchor: {type: 've', prop: 'scale', key: 'tilt', idx: 0, at: 'onset', soft: true, what: 'income / expense scale starts to tip (continuous)'},
      actors: [{id: 'lito', x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, 'sad']], actions: [mk('look', .05, .9, {target: [-.3, .95, -.35]}), mk('react', .55, .98, {kind: 'sad'})]}],
      props: [{id: 'scale', kind: 'paper', rest: [-.3, .78, -.35]}, {id: 'budgetboard', kind: 'paper', rest: ENV4E.home.anchors.wallBoard.p}], visuals: [{id: 'scale', visual: 'scale4b'}, {id: 'budgetboard', visual: 'budget_board', text: c.S.budget}],
      ve: [{prop: 'scale', key: 'tilt', u: .25, to: 1, ramp: .55}],
    };
  },
  question(c) {
    const env = 'door', [cx, cz] = mark(ENVKEY.door, 'center');
    return {
      env, camera: {size: 'MCU', move: {kind: 'push-in', amt: .08}}, lighting: 'hopeful', noRestage: true, anchor: [{type: 'action', actor: 'lito', act: 'point', what: 'points at the viewer (gesture apex)'}, {type: 'cut', what: 'cut to Lito facing the viewer (direct address revealed)'}],
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'curious'], [.6, 'hopeful']], actions: [mk('look', 0, 1, {target: [cx, 1.05, cz + 3]}), mk('point', .35, .8, {target: [cx + .3, 1.0, cz + 2.5], hand: 'R'})]}],
      props: [], visuals: [], ve: [],
    };
  },
  comment(c) {
    const env = 'door', [cx, cz] = mark(ENVKEY.door, 'center'), closing = c.occ >= 1;
    return {
      env, camera: {size: closing ? 'WS' : 'MS', move: {kind: closing ? 'pull-out' : 'push-in', amt: closing ? .12 : .06}}, lighting: 'hopeful', noRestage: true, transitionOut: closing ? 'fade' : undefined, anchor: closing ? null : {type: 'fx', fx: 'cta', overlay: true, enter: 9, what: 'comment / subscribe buttons appear (half faded in on the word)'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'hopeful'], [.5, 'happy']], actions: [mk('look', 0, 1, {target: [cx, 1.05, cz + 3]}), mk(closing ? 'react' : 'point', closing ? .4 : .25, closing ? .85 : .75, closing ? {kind: 'joy'} : {target: [cx - .3, .9, cz + 2.5], hand: 'L'})]}],
      props: [], visuals: [], ve: [], fx: closing ? [] : [{type: 'cta', labels: c.S.cta, at: 6}],
    };
  },
};
T.continuation = null;   // handled by merging / reprise
for (const [k, fn] of Object.entries(T6)) if (!T[k]) T[k] = fn;   // Phase 6: general templates (the approved finance / intro / question / comment / work templates keep priority)
export {T};

/** Compile events -> shots/runs. story: {fps, durationInFrames, castProfiles, cast, names, lang, narration}; actorTemplates: {character: actorDefTemplate}. */
export function compile(events, story, opts) {
  const lang = opts.lang ?? story.lang ?? 'tl', S = STR[lang === 'en' ? 'en' : 'tl'], fps = story.fps || 30;
  const litoRole = story.cast.find(c => !/noa|narr/.test(c.role)) ?? story.cast[0], profile = story.castProfiles?.[litoRole.character]?.profile;
  const work = workplaceFor(profile), name = (story.names?.[0] ?? litoRole.role);
  // 1. group events into shots: continuation events extend the previous shot when short (filler), else become a reprise of it
  const groups = [];
  for (const e of events) {
    const dur = e.end - e.start, prev = groups.at(-1);
    if (e.kind === 'continuation' && prev) {
      if (dur < FILLER_MAX) {prev.events.push(e); prev.end = e.end; continue;}
      groups.push({kind: prev.kind, events: [e], start: e.start, end: e.end, reprise: true, slots: prev.slots, sub: prev.sub}); continue;
    }
    groups.push({kind: e.kind, events: [e], start: e.start, end: e.end, slots: e.slots, sub: e.sub});
  }
  const seen = {}, shots = [], runs = [], env54 = {mode: 'v54', seed: hashStr(story.id ?? 'story'), preset: 'standard', runs: {}}, fx4b = {}, boards = [], castExtra = new Map();
  const total = story.durationInFrames;
  let seenWork = false, lastTod = null;   // 4E: home beats AFTER the character has been at work / been paid take place in the evening; a change of time of day is an explicit fade
  groups.forEach((g, i) => {
    const tpl = T[g.kind] ?? T.establish;   // Phase 6: unknown kinds fall back to a neutral setting beat (reported), not to a finance metaphor
    const known = !!T[g.kind];
    const occ = (seen[g.kind] = (seen[g.kind] ?? -1) + 1);
    const LD = opts.lead ?? {}, startF = i === 0 ? 0 : Math.round(g.start * fps) - (LD[i] ?? 0), endF = i === groups.length - 1 ? total : Math.round(g.end * fps) - (LD[i + 1] ?? 0), n = endF - startF, id = 'V58B-' + String(i + 1).padStart(2, '0');   /* Phase 6: optional cut lead (picture before its phrase; repair only, recorded) */
    const roleChar = r => story.cast.find(x => x.role === r)?.character ?? EXTRAS[hashStr(r) % EXTRAS.length];
    const spec = tpl({work, S, occ, dur: n / fps, name, lang, ev: {...g.events[0], sub: g.sub, phrase: g.events.map(e => e.phrase).join(' ')}, slots: g.slots, lead: litoRole.role, roleChar, scaleOf: r => ((opts.actorTemplates ?? {})[r === litoRole.role || !r ? litoRole.character : roleChar(r)]?.scale ?? .8)});
    const wp = opts.warp?.[i], K = wp ? wp.k ?? [[0, 0], [wp.uA, wp.uT], [1, 1]] : null;
    const W = u => {if (!K) return u; let j = 1; while (j < K.length - 1 && u > K[j][0]) j++; const [a, b] = K[j - 1], [c, d] = K[j]; return b + (u - a) * (d - b) / (c - a);};   // Phase 5: semantic time warp of this beat
    if (wp && spec.fx) spec.fx = spec.fx.map(x => x.at === undefined ? x : {...x, at: Math.round(W(x.at / n) * n)});
    const pl = opts.place?.[i], A = spec.anchor;   // overlay anchor placed exactly on the meaning word (2D / title reveal: no body timing involved)
    if (pl !== undefined && A?.overlay && A.type === 'fx') spec.fx = spec.fx.map(x => x.type === A.fx ? {...x, at: pl - startF - Math.round((A.enter ?? 0) / 2)} : x);   // the 2D fade-in is half way on the word
    if (pl !== undefined && A?.overlay && A.type === 've') {const list = spec.ve.filter(x => x.prop === A.prop && x.key === A.key), v = list[A.idx], rf = Math.max(1, Math.round(v.ramp * n)); spec.ve = spec.ve.map(x => x === v ? {...x, u: (pl - (A.at === 'mid' ? Math.round(rf / 2) : 0) - startF) / n} : x);}
    const fam = ENVKEY[spec.env], famId = fam.split('/')[0], f = u => startF + Math.round(W(u) * n);
    const sT = g.slots?.tod, sFrom = g.slots?.todFrom, timeless = spec.env === 'mind', tod = !timeless && spec.env === 'home' && (sT === 'night' || (seenWork && !(sFrom === 'narration' && sT === 'day'))) ? 'night' : 'day'; if (spec.env === 'site') seenWork = true;   // Phase 6: the narration's own time words win over the 4E 'after work = evening' rule if (spec.env === 'site') seenWork = true;
    const timeCut = !timeless && lastTod !== null && tod !== lastTod; if (!timeless) lastTod = tod;
    const actors = spec.actors.map(a => {
      const char = a.char ?? litoRole.character, tp = (opts.actorTemplates ?? {})[char] ?? {scale: .8, height: .95};
      if (a.char) castExtra.set(a.id, char);
      const path = (a.path ?? [[0, a.x, a.z]]).map(([u, x, z]) => ({f: f(u), x, z}));
      const emos = a.emo.map(([u, e]) => ({f: f(u), e}));
      const actions = a.actions.map(({type, lo, hi, ...x}) => ({type, start: f(lo), end: Math.max(f(lo) + (type === 'give' || type === 'receive' ? Math.min(24, endF - startF - f(lo) + startF - 2) : 6), f(hi)), ...x}));
      const out = {...tp, id: a.id, character: char, seed: hashStr(a.id + char) % 90000, path, emotions: emos, actions, surface: tp.surface ?? 'floor', present: [startF, endF]};
      if (a.sitting) out.sitting = a.sitting; else delete out.sitting;
      if (a.gait) out.gait = [{f: startF, style: a.gait}];
      return out;
    });
    const strokes = {};
    for (const w of (spec.writes ?? []).filter(x => x.onProp)) {   // writing on a HELD page: first pass = the scene without the strokes tells where the page is at every contact frame
      const LEAD = Math.min(24, f(w.lo) - startF - 1), TAIL = 22;   // 4E: longer, eased reach in / out (the vendor's pen travels further from her side than Lito's from the table)
      const t0 = f(w.lo), avail = Math.min(f(w.hi), endF - 2) - t0 - TAIL; w.local = w.local.slice(0, Math.max(2, Math.min(w.local.length, Math.floor(avail / 7))));
      const a = actors.find(x => x.id === w.actor), n = w.local.length, per = Math.max(7, Math.floor(avail / n)), arr = [];
      const tmp = {fps, frames: endF, actors: structuredClone(actors), props: spec.props.map(p => ({id: p.id, kind: p.kind, rest: p.rest, carry: p.carry, holdOffset: p.holdOffset, heldBy: p.heldBy}))}, b0 = bake(tmp);
      // LEAD / TAIL above: slow reach to the first point before the first stroke, and a longer last move so the hand leaves the page gradually (no snapping)
      const target = (pt, fc) => {const pw = propWorld(b0, w.onProp, fc, id => poseAt(b0, id, fc)).pos; return [+(pw[0] + pt.uv[0]).toFixed(4), +(pw[1] + pt.uv[1]).toFixed(4), +(pw[2] + .008).toFixed(4)];};
      a.actions.push({type: 'move', at: target(w.local[0], t0 - Math.round(LEAD / 2)), hand: w.hand, start: t0 - LEAD, end: t0});
      w.local.forEach((pt, i) => {const dur = per + (i === n - 1 ? TAIL : 0), s0 = t0 + i * per, e0 = s0 + dur, fc = Math.round(s0 + dur / 2);
        a.actions.push({type: 'move', at: target(pt, fc), hand: w.hand, start: s0, end: e0}); arr.push({p: pt.uv, f: fc, ...(pt.up ? {up: true} : {})});});
      strokes[w.visual] = arr;
    }
    for (const w of (spec.writes ?? []).filter(x => !x.onProp)) {   // pen path: chained 'move' actions of one hand (the performer keeps the hand at each target); contact = half way through each move
      const a = actors.find(x => x.id === w.actor), n = w.points.length, t0 = f(w.lo), per = Math.max(7, Math.floor((f(w.hi) - t0) / n)), arr = [];
      w.points.forEach((pt, i) => {const s0 = t0 + i * per, e0 = s0 + per; a.actions.push({type: 'move', at: pt.p, hand: w.hand, start: s0, end: e0}); arr.push({p: pt.p, f: Math.round(s0 + per / 2), ...(pt.up ? {up: true} : {})});});
      strokes[w.visual] = arr;
    }
    const L = actors.find(a => a.id === 'lito') ?? actors[0];   /* Phase 6: a beat may show only another character (e.g. the grandmother's emotion) */
    const props = spec.props.map(p => { const o = {id: p.id, kind: p.kind, rest: p.rest, carry: p.carry, holdOffset: p.holdOffset, heldBy: p.heldBy}; if (p.fromU !== undefined) o.from = f(p.fromU); return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)); });
    for (const sp of spec.staticProps ?? []) props.push({id: sp.id, kind: 'paper', rest: sp.at});
    const visuals = spec.visuals.map(v => ({id: v.id, visual: v.visual, ...(v.text ? {text: v.text} : {}), ...(strokes[v.id] ? {strokes: strokes[v.id]} : {})}));
    for (const sp of spec.staticProps ?? []) {const v = visuals.find(x => x.id === sp.id); if (v) v.decor = true; else visuals.push({id: sp.id, visual: sp.id, decor: true});}
    const run = {key: id, location: fam, set: famId, occ: FAMILY[fam] ? 'fam:' + fam : undefined, lightingEnv: 'street', timeOfDay: tod, from: startF, to: endF,
      scene: {fps, frames: endF, actors, props}, ambience: [], subjects: {[id]: [L.path[0].x, .95, L.path[0].z]}, panFrom: {}, visuals,
      visualEvents: spec.ve.map(v => ({prop: v.prop, key: v.key, f: f(v.u), to: v.to, ramp: Math.max(1, Math.round(v.ramp * n))})), storyId: 'v58-4b', noRestage: !!spec.noRestage, camMove: spec.camera.move};
    runs.push(run);
    env54.runs[id] = {key: fam, seed: hashStr(fam), timeOfDay: tod, weather: 'clear', vehicles: trafficFor(spec.env, startF, endF, hashStr(id)), extras: []};
    const emo0 = L.emotions.at(-1).e;
    shots.push({id, startFrame: startF, endFrame: endF, purpose: 'story', beat: {emotion: emo0, intensity: .6}, location: {id: famId, layout: 'default', timeOfDay: tod, weather: 'clear'},
      cast: actors.map(a => ({role: a.id, position: 'center'})), props: [], actions: [], camera: {size: spec.camera.size, angle: 'eye', move: 'hold', subject: 'lito', screenPos: 'center'}, lighting: spec.lighting, transitionIn: spec.transitionIn ?? (timeCut ? 'fade' : 'cut'), transitionOut: spec.transitionOut});
    if (spec.fx?.length) fx4b[id] = spec.fx;
    boards.push({shot: id, kind: g.kind, variant: occ, reprise: !!g.reprise, knownKind: known, events: g.events.map(e => e.id), phrase: g.events.map(e => e.phrase).join(' '), start: +(startF / fps).toFixed(2), end: +(endF / fps).toFixed(2), env: fam,
      actors: actors.map(a => a.id), walks: actors.some(a => a.path.length > 1), actions: actors.flatMap(a => a.actions.map(x => `${a.id}:${x.type}`)), visuals: visuals.map(v => v.visual), emotions: L.emotions.map(e => e.e), camera: spec.camera, lighting: spec.lighting, fx: (spec.fx ?? []).map(x => x.type), flags: spec.flags ?? [], timeOfDay: tod, timeCut, writes: (spec.writes ?? []).length,
      words: [g.events[0].wordStart, g.events.at(-1).wordEnd], anchor: spec.anchor ?? null, warp: wp ?? null, lead: LD[i] ?? 0, sub: g.sub ?? null,
      trigger: g.reprise ? null : g.events[0].trigger ?? null, semantic: g.events[0].category ? {category: g.events[0].category, confidence: g.events[0].confidence, slots: g.slots, uncertain: g.events.flatMap(e => e.uncertain ?? []), unsupported: g.events.flatMap(e => e.unsupported ?? [])} : null});
  });
  return {shots, runs, env54, fx4b, castExtra: [...castExtra].map(([role, character]) => ({role, character})), boards, meta: {lang, work, name, groups: groups.length}};
}
