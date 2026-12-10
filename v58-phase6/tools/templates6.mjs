// V5.8 Phase 6 - GENERAL beat templates (any story): travel, setting / hook, hand-over, handling (place / stamp / write / read /
// prepare / eat / open), conversation, perception, decision, social, emotion, abstract concept, weather stand-in.
// Same contract as the 4B-4F templates (compile4f.mjs): fractions u of the beat, actors (lead slot id 'lito' for any story; other
// actors use their CAST ROLE as id), props with ownership, visuals, visual events, a declared sync anchor. Staging comes from the
// semantic slots (semantic6.mjs): who does it (agent), to whom (target), which object (prop), where (env), time of day.
// Every staging spot below was chosen from the REAL collider boxes of each set (walkable floor in front of the furniture), and all
// two-person contact happens in ONE depth plane (the 2D rig reaches only inside the actor's own plane).

const mk = (type, lo, hi, extra = {}) => ({type, lo, hi, ...extra});
/** walkable floor per set (x range, standing depth z, centre) - measured from the layout colliders */
export const SPOT = {
  door: {cx: .05, z: .55, xl: -1.0, xr: .9}, store: {cx: 0, z: .2, xl: -.9, xr: .9}, home: {cx: .4, z: .45, xl: -1.2, xr: 1.5},
  office: {cx: 0, z: .9, xl: -1.1, xr: 1.1}, site: {cx: 0, z: .45, xl: -1.2, xr: 1.2}, mind: {cx: 0, z: .2, xl: -.6, xr: .6},
};
const HANDHELD = new Set(['envelope4b', 'board', 'billfan', 'wallet4b', 'parcel', 'bowl']);
const scribble1 = () => [{uv: [-.05, .02]}, {uv: [-.01, .026]}, {uv: [.03, .018]}];   // one short mark (stamp / signature) on the held page
const scribble2 = () => {const p = []; for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) p.push({uv: [+(-.06 + k * .035).toFixed(3), +(.035 - j * .05 + (k % 2 ? .006 : -.006)).toFixed(3)], up: j > 0 && k === 0}); return p;};
const emoOf = (e, def = 'neutral') => ({happy: 'happy', hopeful: 'hopeful', sad: 'sad'})[e] ?? def;
const reactOf = e => ({happy: 'joy', hopeful: 'joy', sad: 'sad'})[e] ?? 'shrug';
/** actor id + character for a cast role ('lito' = the lead slot) */
const who = (c, role) => role === c.lead || !role ? {id: 'lito'} : {id: role, char: c.roleChar(role)};
const envOf = (c, def) => {const e = c.slots?.env; return e === 'work' ? c.work : e && SPOT[e] ? e : def;};

export const T6 = {
  /** opening rhetorical question / neutral setting without an object: the lead in the place, looking around */
  hook(c) {
    const env = envOf(c, 'door'), S = SPOT[env];
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'hopeful', transitionIn: 'fade', anchor: {type: 'cut', what: 'the lead revealed in the place (question opens the story)'},
      actors: [{id: 'lito', x: S.cx, z: S.z, emo: [[0, 'curious']], actions: [mk('look', .05, .3, {target: [S.cx - .8, 1.0, S.z + .6]}), mk('react', .3, .7, {kind: 'shrug'}), mk('look', .72, 1, {target: [S.cx, 1.05, S.z + 3]})]}], props: [], visuals: [], ve: []};   // the open question = a questioning shrug
  },
  /** setting: a sign (text quoted by the narration only) or the place itself; the lead reads / looks at it */
  establish(c) {
    const env = envOf(c, 'door'), S = SPOT[env], sign = c.slots?.prop?.visual === 'signboard' || c.slots?.signText, x = sign ? S.cx - .45 : S.cx - .25;   // beside the sign, never in front of its text
    if (sign) return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'action', actor: 'lito', act: 'point', what: 'the lead points at the sign (the sign is read)'},
      actors: [{id: 'lito', x, z: S.z, emo: [[0, 'curious'], [.7, emoOf(c.slots?.emotion, 'sad')]], actions: [mk('look', .05, .95, {target: [x + .87, 1.25, S.z - .05]}), mk('point', .3, .62, {target: [x + .87, 1.25, S.z - .05], hand: 'R'})]}],
      props: [{id: 'sign', kind: 'paper', rest: [x + .87, 1.25, S.z - .1]}], visuals: [{id: 'sign', visual: 'signboard', text: c.slots?.signText ?? ''}, {id: 'post', visual: 'signpost'}], staticProps: [{id: 'post', at: [x + .87, 0, S.z - .12]}], ve: []};   // V5.x signboard = text panel drawn AT the prop: raise it to sign height
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'cut', what: 'the place / the lead revealed (setting beat)'},
      actors: [{id: 'lito', x: S.cx, z: S.z, emo: [[0, emoOf(c.slots?.emotion, 'curious')]], actions: [mk('look', .05, .5, {target: [S.cx + .9, 1.0, S.z - .4]}), mk('look', .55, 1, {target: [S.cx, 1.05, S.z + 3]})]}], props: [], visuals: [], ve: []};
  },
  /** travel: the lead (and any companion) walks across the place; a carried object stays in the hand */
  travel(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, x0 = S.xl + .2, k = Math.min(1, (c.scaleOf?.(c.lead) ?? .8) / .8), x1 = x0 + (S.cx + .35 - x0) * k, mate = (c.slots?.others ?? [])[0];   // a child takes shorter steps: shorter walk, same time (no run-blend arm swing)
    const sad = c.slots?.emotion === 'sad', prop = c.slots?.prop && HANDHELD.has(c.slots.prop.visual) ? c.slots.prop : null;
    const actors = [{id: 'lito', x: x0, z, path: [[0, x0, z], [.08, x0, z], [.78, x1, z]], gait: sad ? 'tired' : 'walk', emo: [[0, emoOf(c.slots?.emotion, 'neutral')]], actions: [mk('look', .8, 1, {target: [x1, 1.05, z + 3]})]}];
    if (mate) {const m = who(c, mate); actors.push({...m, x: x0 - .5, z, path: [[0, x0 - .5, z], [.12, x0 - .5, z], [.8, x1 - .5, z]], gait: 'walk', emo: [[0, 'neutral']], actions: [mk('look', .82, 1, {target: 'lito'})]});}
    return {env, camera: {size: 'MS', move: {kind: 'truck', amt: .25}}, lighting: sad ? 'cool' : 'neutral', anchor: {type: 'walk', actor: 'lito', what: 'the first step of the walk'},
      actors, props: prop ? [{id: 'carry', kind: 'paper', rest: [x0, .9, z], heldBy: {actor: 'lito', hand: 'L'}, carry: 'chest', holdOffset: [0, 0, .04]}] : [], visuals: prop ? [{id: 'carry', visual: prop.visual}] : [], ve: []};
  },
  /** hand-over: giver -> receiver in one depth plane (anchor = the transfer) */
  handover(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, giver = who(c, c.slots?.agent), recv = c.slots?.target ? who(c, c.slots.target) : null;
    const vis = c.slots?.prop && HANDHELD.has(c.slots.prop.visual) ? c.slots.prop.visual : c.slots?.purchase ? 'billfan' : 'envelope4b', sc = Math.min(c.scaleOf?.(c.slots?.agent) ?? .8, c.scaleOf?.(c.slots?.target) ?? .8), half = sc < .7 ? .285 : .365, gx = S.cx - half, rx = S.cx + half;   // a child's shorter arm: stand closer
    if (!recv) return T6.social({...c, slots: {...c.slots, others: []}});
    const g = {...giver, x: gx, z, emo: [[0, 'neutral']], actions: [mk('look', 0, .14, {target: recv.id}), mk('give', .16, .48, {prop: 'obj', hand: 'R', to: recv.id, toHand: 'L'}), mk('look', .5, 1, {target: recv.id})]};
    const r = {...recv, x: rx, z, emo: [[0, 'neutral'], [.55, emoOf(c.slots?.emotion, 'hopeful')]], actions: [mk('receive', .16, .48, {from: giver.id, hand: 'L'}), mk('look', .5, 1, {target: [rx, .85, z + .06]})]};
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'event', ev: 'transfer', prop: 'obj', what: `${c.slots?.prop?.noun ?? 'the object'} changes hands`},
      actors: [g, r], props: [{id: 'obj', kind: 'paper', rest: [gx + .05, .8, z - .1], heldBy: {actor: giver.id, hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'obj', visual: vis}], ve: vis === 'billfan' ? [{prop: 'obj', key: 'n', u: 0, to: 4, ramp: .01}] : []};
  },
  /** one actor handles an object: place it on a side table, stamp / write on a held page, read, prepare a meal, eat (seated), open */
  handle(c) {
    const sub = c.ev?.sub ?? 'place', env = envOf(c, 'door'), S = SPOT[env], z = S.z, a = who(c, c.slots?.agent), vis = c.slots?.prop?.visual;
    if (sub === 'eat' || (sub === 'prepare' && env === 'home' && !c.slots?.target)) return T6.meal(c);
    if (sub === 'stamp' || sub === 'write') {
      const x = S.cx - .1, local = sub === 'stamp' ? scribble1() : scribble2();
      if (c.dur < 2.3) return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'action', actor: a.id, act: 'tap', what: sub === 'stamp' ? 'the stamp comes down on the page' : 'the pen touches the page'},   // a short beat cannot fit reach-in + stroke + tail: one tap on the held page (no ink), flagged
        actors: [{...a, x, z, emo: [[0, 'neutral']], actions: [mk('look', .02, .3, {target: [x - .05, .9, z + .05]}), mk('tap', .04, .96, {target: [x - .04, .87, z + .04], hand: 'R', count: 1})]}],
        props: [{id: 'page', kind: 'paper', rest: [x - .1, .9, z], heldBy: {actor: a.id, hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'tool', kind: 'paper', rest: [x + .2, .5, z], heldBy: {actor: a.id, hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],
        visuals: [{id: 'page', visual: 'board'}, {id: 'tool', visual: sub === 'stamp' ? 'stamper' : 'pen'}], ve: [], flags: [`${sub} staged as ONE tap of the held ${sub === 'stamp' ? 'stamp' : 'pen'} on the page (beat ${c.dur.toFixed(1)} s is too short for a pen path; no mark is drawn)`]};
      return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'pen', which: 'first', what: sub === 'stamp' ? 'stamp touches the page' : 'pen touches the page'},
        actors: [{...a, x, z, emo: [[0, 'neutral']], actions: [mk('look', .05, .3, {target: [x - .05, .9, z + .05]})]}],
        props: [{id: 'page', kind: 'paper', rest: [x - .1, .9, z], heldBy: {actor: a.id, hand: 'L'}, carry: 'chest', holdOffset: [.05, .05, 0]}, {id: 'tool', kind: 'paper', rest: [x + .2, .5, z], heldBy: {actor: a.id, hand: 'R'}, carry: 'none', holdOffset: [0, 0, 0]}],
        visuals: [{id: 'page', visual: 'board'}, {id: 'tool', visual: sub === 'stamp' ? 'stamper' : 'pen'}],
        writes: [{actor: a.id, hand: 'R', visual: 'page', onProp: 'page', lo: .3, hi: .9, local}], ve: [], flags: sub === 'stamp' ? ['stamp staged as one short mark made with a hand stamp (no ink-pad / stamp imprint shape)'] : []};
    }
    if (sub === 'read' || sub === 'open') {
      const x = S.cx, v = sub === 'open' && ['wallet4b', 'envelope4b'].includes(vis) ? vis : 'board';
      return {env, camera: {size: 'MCU', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: sub === 'open' && v !== 'board' ? {type: 've', prop: 'obj', key: 'open', idx: 0, at: 'mid', what: 'the object opens'} : {type: 'cut', what: 'the lead with the page (reading revealed)'},
        actors: [{...a, x, z, emo: [[0, emoOf(c.slots?.emotion, 'curious')]], actions: [mk('look', .05, .95, {target: [x, .85, z + .05]})]}],
        props: [{id: 'obj', kind: 'paper', rest: [x, .9, z + .03], heldBy: {actor: a.id, hand: 'L'}, carry: 'chest', holdOffset: [0, 0, .04]}], visuals: [{id: 'obj', visual: v}],
        ve: v === 'board' ? [] : [{prop: 'obj', key: 'open', u: .2, to: 1, ramp: .2}]};
    }
    // place (and prepare away from the kitchen): carry the object and set it down on a side table in the actor's own plane
    const x = S.cx - .25, v = vis && HANDHELD.has(vis) ? vis : 'envelope4b';
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'event', ev: 'detach', prop: 'obj', what: `${c.slots?.prop?.noun ?? 'the object'} is set down`},
      actors: [{...a, x, z, emo: [[0, 'neutral']], actions: [mk('look', .05, .3, {target: [x + .32, .62, z - .1]}), mk('place', .3, .62, {prop: 'obj', hand: 'R', at: [x + .25, .6, z - .12]}), mk('look', .66, 1, {target: [x, 1.05, z + 3]})]}],
      props: [{id: 'obj', kind: 'paper', rest: [x + .05, .85, z - .05], heldBy: {actor: a.id, hand: 'R'}, carry: 'chest', holdOffset: [0, 0, .04]}],
      visuals: [{id: 'obj', visual: v}, {id: 'stand', visual: 'workbench'}], staticProps: [{id: 'stand', at: [x + .4, 0, z - .1]}], ve: [{prop: 'stand', key: 'w', u: 0, to: .5, ramp: .01}], flags: c.slots?.prop?.kind === 'drawer' ? ['drawer not in the set: set down on a side table'] : []};
  },
  /** a meal at the kitchen table: seated, the bowl on the table (eating itself is not in the rig: reported by the planner) */
  meal(c) {
    const bx = -1.05, bz = -.3, a = who(c, c.slots?.agent), sad = c.slots?.emotion === 'sad', guest = c.ev?.sub === 'prepare' ? (c.slots?.others ?? []).find(r => r !== c.lead) : null;
    if (guest) {const g = who(c, guest);   // preparing a meal FOR someone: they sit at the table, the agent presents it standing beside them
      return {env: 'home', camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'neutral', anchor: {type: 'action', actor: a.id, act: 'offer', what: 'the meal is presented'},
        actors: [{...g, x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, 'neutral'], [.6, 'happy']], actions: [mk('look', .05, .45, {target: a.id}), mk('look', .5, 1, {target: [-.55, .8, -.35]})]},
          {...a, x: bx - .55, z: bz, emo: [[0, 'hopeful']], actions: [mk('look', 0, .3, {target: [-.55, .8, -.35]}), mk('offer', .3, .62, {to: g.id, hand: 'R'}), mk('look', .64, 1, {target: g.id})]}],
        props: [{id: 'bowl', kind: 'paper', rest: [-.55, .79, -.35]}], visuals: [{id: 'bowl', visual: 'bowl'}], ve: []};}
    return {env: 'home', camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: sad ? 'cool' : 'neutral', anchor: {type: 'action', actor: a.id, act: 'react', what: 'reaction at the table (the meal / being alone)'},
      actors: [{...a, x: bx, z: bz, sitting: {seatY: .45}, emo: [[0, sad ? 'sad' : 'neutral']], actions: [mk('look', .05, .5, {target: [-.55, .8, -.35]}), mk('react', .45, .9, {kind: sad ? 'sad' : 'shrug'})]}],
      props: [{id: 'bowl', kind: 'paper', rest: [-.55, .79, -.35]}], visuals: [{id: 'bowl', visual: 'bowl'}], ve: []};
  },
  /** conversation: two people face each other and take turns with open-hand gestures (no lip-sync: only Noa speaks) */
  talk(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, A = who(c, c.slots?.agent), B = c.slots?.target ? who(c, c.slots.target) : null;
    if (!B) return T6.emotion(c);
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .05}}, lighting: 'neutral', anchor: {type: 'action', actor: A.id, act: 'offer', what: 'the speaker gestures (conversation)'},
      actors: [{...A, x: S.cx - .35, z, emo: [[0, 'neutral']], actions: [mk('look', 0, 1, {target: B.id}), mk('offer', .12, .45, {to: B.id, hand: 'R'})]},
        {...B, x: S.cx + .38, z, emo: [[0, 'neutral'], [.5, emoOf(c.slots?.emotion, 'hopeful')]], actions: [mk('look', 0, 1, {target: A.id}), mk('offer', .55, .85, {to: A.id, hand: 'L'})]}], props: [], visuals: [], ve: []};
  },
  /** perception: the agent watches the other person, who does what the narration describes (walking = slow tired walk) */
  observe(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, A = who(c, c.slots?.agent), B = c.slots?.target ? who(c, c.slots.target) : null;
    if (!B) return T6.emotion(c);
    const walks = /lakad|walk/.test(c.ev?.phrase?.toLowerCase() ?? ''), bx0 = S.cx + .05, bx1 = S.cx + .75;
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .05}}, lighting: 'neutral', anchor: {type: 'action', actor: A.id, act: 'look', what: 'the agent turns to watch (noticing)'},
      actors: [{...A, x: S.cx - .55, z, emo: [[0, 'neutral'], [.5, emoOf(c.slots?.emotion === 'happy' ? 'sad' : c.slots?.emotion, 'sad')]], actions: [mk('look', .08, 1, {target: B.id})]},
        {...B, x: bx0, z, path: walks ? [[0, bx0, z], [.15, bx0, z], [.95, bx1, z]] : undefined, gait: walks ? 'tired' : undefined, emo: [[0, emoOf(c.slots?.emotion, 'neutral')]], actions: []}], props: [], visuals: [], ve: []};
  },
  /** decision: hesitation, a look at the person it concerns, then a decisive gesture forward */
  decision(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, mate = (c.slots?.others ?? [])[0], x = S.cx - .2, actors = [];
    const tgt = mate ? who(c, mate).id : [x + .8, 1.0, z + .3];
    actors.push({id: 'lito', x, z, emo: [[0, 'curious'], [.55, 'hopeful']], actions: [mk('hesitate', .04, .26, {target: tgt, hand: 'R'}), mk('look', .26, .36, {target: tgt}), mk('point', .38, .7, {target: [x + 1.2, 1.0, z + .8], hand: 'R'})]});
    if (mate) actors.push({...who(c, mate), x: x + .75, z, emo: [[0, 'neutral']], actions: [mk('look', .1, 1, {target: 'lito'})]});
    return {env, camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'hopeful', anchor: {type: 'action', actor: 'lito', act: 'point', what: 'decisive gesture (the decision is made)'}, actors, props: [], visuals: [], ve: []};
  },
  /** social behaviour: together / helping / waiting - the lead beside the other person (or alone when nobody is named) */
  social(c) {
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, mate = c.slots?.target && c.slots.target !== c.lead ? c.slots.target : (c.slots?.others ?? [])[0], wait = /wait|hintay/.test(c.ev?.phrase?.toLowerCase() ?? '');
    const actors = [{id: 'lito', x: mate ? S.cx - .3 : S.cx, z, emo: mate ? [[0, emoOf(c.slots?.emotion, wait ? 'sad' : 'hopeful')]] : [[0, 'neutral'], [.4, emoOf(c.slots?.emotion, wait ? 'sad' : 'hopeful')]], actions: mate ? [mk('look', 0, .4, {target: who(c, mate).id}), mk('offer', .35, .7, {to: who(c, mate).id, hand: 'R'}), mk('look', .72, 1, {target: [S.cx, 1.05, z + 3]})] : [mk('look', .05, .35, {target: [S.cx + 1.2, 1.0, z + .2]}), mk('react', .35, .8, {kind: wait ? 'sad' : 'shrug'}), mk('look', .82, 1, {target: [S.cx, 1.05, z + 3]})]}];   // nobody named: the lead's own reaction (a crowd is not staged)
    if (mate) actors.push({...who(c, mate), x: S.cx + .4, z, emo: [[0, 'hopeful']], actions: [mk('look', 0, 1, {target: 'lito'})]});
    return {env, camera: {size: mate ? 'MS' : 'MCU', move: {kind: 'push-in', amt: .06}}, lighting: 'hopeful', anchor: mate ? {type: 'action', actor: 'lito', act: 'offer', what: 'reaching out to the other person (togetherness / help)'} : {type: 'action', actor: 'lito', act: 'react', what: 'the lead reacts (social beat without a named partner)'}, actors, props: [], visuals: [], ve: []};
  },
  /** emotion: close on the person who feels it; the reaction is the anchor */
  emotion(c) {
    if (c.slots?.prop?.visual === 'bowl' && (c.slots?.env === 'home')) return T6.meal(c);
    const env = envOf(c, 'door'), S = SPOT[env], z = S.z, A = who(c, c.slots?.agent), e = c.slots?.emotion ?? 'sad';
    return {env, camera: {size: 'MCU', move: {kind: 'push-in', amt: .07}}, lighting: e === 'sad' ? 'cool' : 'hopeful', anchor: {type: 'action', actor: A.id, act: 'react', what: 'the emotional reaction'},
      actors: [{...A, x: S.cx, z, emo: [[0, e === 'sad' ? 'sad' : 'neutral'], [.35, emoOf(e, 'sad')]], actions: [mk('look', .05, .3, {target: [S.cx, 1.0, z + 3]}), mk('react', .3, .8, {kind: reactOf(e)})]}], props: [], visuals: [], ve: []};
  },
  /** abstract concept: the mind stage; the concept's own words (quoted by the narration) appear as a title card */
  concept(c) {
    const text = c.slots?.concept, cx = 0, cz = 0;
    const base = {env: 'mind', camera: {size: 'MS', move: {kind: 'push-in', amt: .08}}, lighting: 'dramatic'};
    if (text) return {...base, anchor: {type: 've', prop: 'card', key: 'show', idx: 1, at: 'mid', overlay: true, what: 'concept title card pops in'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'curious']], actions: [mk('look', .1, .5, {target: [cx, 1.9, cz - .4]}), mk('react', .6, .95, {kind: 'shrug'})]}],
      props: [{id: 'card', kind: 'paper', rest: [cx, 1.78, cz - .5]}], visuals: [{id: 'card', visual: 'title_card', text}], ve: [{prop: 'card', key: 'show', u: 0, to: 0, ramp: .01}, {prop: 'card', key: 'show', u: .3, to: 1, ramp: .08}], fx: [{type: 'vignette', from: 1.0, to: .85}]};
    return {...base, anchor: {type: 'action', actor: 'lito', act: 'react', what: 'reflective reaction (abstract idea)'},
      actors: [{id: 'lito', x: cx, z: cz, emo: [[0, 'curious']], actions: [mk('look', .1, .5, {target: [cx, 1.6, cz - .4]}), mk('react', .45, .85, {kind: 'shrug'})]}], props: [], visuals: [], ve: [], fx: [{type: 'vignette', from: 1.0, to: .85}]};
  },
  /** weather stand-in: rain / flood are NOT in the sets (reported); the lead at the doorstep looks down and reacts */
  weather(c) {
    const S = SPOT.door, x = S.cx;
    return {env: 'door', camera: {size: 'MS', move: {kind: 'push-in', amt: .06}}, lighting: 'cool', anchor: {type: 'action', actor: 'lito', act: 'react', what: 'reaction to the (unseen) weather'},
      actors: [{id: 'lito', x, z: S.z, emo: [[0, 'sad']], actions: [mk('look', .05, .45, {target: [x + .2, .05, S.z + .7]}), mk('react', .4, .85, {kind: 'shock'}), mk('look', .86, 1, {target: [x, 1.05, S.z + 3]})]}], props: [], visuals: [], ve: [],
      flags: ['weather not rendered: rain / flood is a reaction-only stand-in']};
  },
};
