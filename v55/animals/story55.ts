// V5.5 story integration of animals (pure; called by produce55 after staging + environment attach).
//   * only LITERAL mentions (v55/animals/detect.ts) put an animal on screen; everything else is listed with its reason
//   * an animal enters at the first shot whose sentence mentions it and stays for the rest of that scene run; a
//     "follow" keeps it with the person in later runs where that person appears
//   * large / farm animals never appear indoors (reported, not substituted); nothing appears in the explainer space
//   * verbs become animal actions at the spoken word; person verbs become interactions with contact constraints
//   * shots that talk about the animal frame person + animal together (MS / WS)
//   * background wildlife is OFF unless requested, only in outdoor families, behind the story, silent except ambience
import {SPECIES, designOf, REGISTRY} from './species.ts';
import type {AnimalAction} from './species.ts';
import type {DetectResult, StoryAnimal, AnimalVerb} from './detect.ts';
import {applyInteractions, moveAnimal, posOn} from './interact.ts';
import type {Interaction} from './interact.ts';
import type {AnimalTrack} from './rig.ts';
import {layoutFor} from '../../v54/env/layoutCache.ts';
import {groundAt, runLayout} from '../rig/ground55.ts';
import {FAMILY} from '../../v54/env/families.ts';

export type AnimalArgs = {mode: 'auto' | 'off'; designs: Record<string, string>; remove: string[]; turnArt: boolean; errors: string[]};
export function parseAnimalArgs(animals: string, design: string, remove: string, turnArt: string): AnimalArgs {
  const errors: string[] = [], designs: Record<string, string> = {};
  if (animals && !['auto', 'off'].includes(animals)) errors.push('--animals must be auto or off');
  if (turnArt && !['draft', 'off'].includes(turnArt)) errors.push('--turn-art must be draft or off');
  for (const pair of (design || '').split(',').filter(Boolean)) {
    const [id, d] = pair.split('=');
    if (!id || !REGISTRY.some(x => x.id === d)) errors.push(`--animal-design: "${pair}" - use animalId=designId; designs: ${REGISTRY.map(x => x.id).join(', ')}`);
    else designs[id.trim()] = d.trim();
  }
  return {mode: animals === 'off' ? 'off' : 'auto', designs, remove: (remove || '').split(',').map(x => x.trim()).filter(Boolean), turnArt: turnArt === 'draft', errors};
}
export const splitSentences = (text: string) => text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?]["”]?)\s+(?=["“]?[A-ZÀ-Ý])/).map(t => ({text: t}));

/** Human-readable animal plan (preview before approval and production log). */
export function describeDetection(det: DetectResult, args: AnimalArgs): string[] {
  const out: string[] = [];
  if (args.mode === 'off') return ['--animals=off: no animals will be shown'];
  if (!det.mentions.length) return ['no animal words in this script - no animals (nothing is added)'];
  for (const a of det.animals) {
    if (args.remove.includes(a.id)) {out.push(`${a.id}: removed by --animal-remove`); continue;}
    out.push(`SHOW ${a.id}${a.name ? ` "${a.name}"` : ''}: ${args.designs[a.id] ?? a.design} (sentences ${[...new Set(a.sentences)].map(s => s + 1).join(', ')})`);
  }
  for (const v of det.verbs) out.push(`  ${v.animal} "${v.verb}" (sentence ${v.sentence + 1}) -> ${v.supported ? v.interaction ?? v.action : 'NOT SUPPORTED: ' + v.why}`);
  for (const m of det.mentions.filter(m => !['literal', 'name'].includes(m.cls))) out.push(`not shown: "${m.word}" (sentence ${m.sentence + 1}) - ${m.cls}: ${m.why}`);
  for (const u of det.unsupported) out.push(`UNSUPPORTED ${u}`);
  return out;
}

const INDOOR = new Set(['family_kitchen', 'bedroom', 'gov_office', 'classroom', 'hospital_ward', 'polling_area', 'sari_sari_store', 'mind_space']);
const OUTDOOR_ONLY = new Set(['carabao', 'cow', 'pig', 'goat', 'chicken', 'rooster']);
const MIN_WALK = .3;   // metres a person must travel for "follows" to be visible
const ARM_VERBS = new Set(['point', 'offer', 'refuse', 'react', 'hesitate', 'move', 'tap', 'look']);
const bare = (w: string) => w.toLowerCase().replace(/[^a-z0-9à-ÿ'-]/g, '');

type Run = {key: string; location: string; from: number; to: number; scene: any; subjects: Record<string, unknown>; visuals: any[]; animals?: AnimalTrack[]; storyId?: string};
type Shot = {id: string; startFrame: number; endFrame: number; anchor?: {sentence: number}; camera: {size: string; subject: string}; cast: {role: string}[]; location: {timeOfDay: string; weather: string}};
type StoryLike = {id: string; fps: number; durationInFrames: number; shots: Shot[]; runs: Run[]; env54?: any; castProfiles?: Record<string, {profile: {kind: string}}>; animalsAmbience?: {run: string; gain: number}[]};
type Words = {wordTimes: {start: number; end: number}[][]; sentences: {words: string[]; text: string}[]};
export type AnimalManifest = {mode: string; shown: {run: string; id: string; design: string; species: string; name?: string; from: number; to: number; at: number[]; why: string}[];
  unsupported: string[]; interactions: string[]; adjustments: string[]; wildlife: string[]; turnArtActors: number};

export function applyStoryAnimals(story: StoryLike, det: DetectResult, words: Words, o: AnimalArgs & {wildlife?: boolean; seed: number; log: (s: string) => void}): AnimalManifest {
  const man: AnimalManifest = {mode: o.mode, shown: [], unsupported: [], interactions: [], adjustments: [], wildlife: [], turnArtActors: 0};
  for (const run of story.runs) run.storyId = story.id;
  if (o.turnArt) for (const run of story.runs) for (const a of run.scene.actors) if (story.castProfiles?.[a.character]?.profile.kind === 'custom') {a.turn = true; man.turnArtActors++;}
  if (o.mode !== 'off') {
    man.unsupported.push(...det.unsupported);
    const animals = det.animals.filter(a => !o.remove.includes(a.id));
    for (const id of o.remove) if (!det.animals.some(a => a.id === id)) man.unsupported.push(`--animal-remove=${id}: no such animal in this script (${det.animals.map(a => a.id).join(', ') || 'none'})`);
    for (const a of animals) if (o.designs[a.id]) {
      const d = designOf(o.designs[a.id]);
      if (d.species !== a.species) man.unsupported.push(`--animal-design ${a.id}=${d.id}: design is a ${d.species}, the script says ${a.species} - override ignored`);
      else a.design = d.id;
    }
    const following = new Map<string, string>();   // animal id -> human it follows
    for (const run of story.runs) {
      const shots = story.shots.filter(s => s.startFrame >= run.from && s.startFrame < run.to);
      const humans = run.scene.actors.filter((a: any) => !a.id.startsWith('extra'));
      const here: {a: StoryAnimal; first: Shot; t: AnimalTrack}[] = [];
      let slot = 0;
      for (const a of animals) {
        const mine = shots.filter(s => s.anchor && a.sentences.includes(s.anchor.sentence));
        const follows = following.has(a.id) && humans.some((h: any) => h.id === following.get(a.id));
        if (!mine.length && !follows) continue;
        const sp = SPECIES[a.species], design = designOf(a.design);
        if (run.location === 'mind_space') {man.adjustments.push(`${a.id}: not shown in the explainer space (${run.key})`); continue;}
        if (INDOOR.has(run.location) && OUTDOOR_ONLY.has(a.species)) {man.unsupported.push(`${a.id} (${a.species}) is mentioned in an indoor scene (${run.location}) - not shown (no farm animals indoors)`); continue;}
        const first = mine[0] ?? shots[0];
        const enter = follows ? run.from : first.startFrame;
        // the person this animal is about: the human of its first interaction in this run, else the first story actor
        const verbsHere = det.verbs.filter(v => v.animal === a.id && mine.some(s => s.anchor!.sentence === v.sentence));
        const want = following.get(a.id) ?? verbsHere.find(v => v.human)?.human?.toLowerCase();
        const human = humans.find((h: any) => h.id === want) ?? humans[0];
        const L = sp.length * design.size;
        const hp = human ? posOn(human.path, enter) : [0, 0, .2] as [number, number, number];
        const blocked = (x: number, z: number) => {
          const e = story.env54?.runs?.[run.key];
          if (!e || !FAMILY[e.key]) return false;
          const lay = layoutFor(e.key, e.seed, {timeOfDay: e.timeOfDay, weather: e.weather});
          return lay.colliders.some(c => c.min[1] < .6 && x + L / 2 > c.min[0] && x - L / 2 < c.max[0] && z > c.min[2] - .1 && z < c.max[2] + .1);
        };
        const side = (hp[0] > 0 ? -1 : 1) * (slot % 2 ? -1 : 1), ring = Math.floor(slot / 2);
        const off = .42 + L * .55 + ring * (L + .25);
        const candidates: [number, number][] = [[side * off, -.3], [-side * off, -.3], [side * (off + .3), -.45], [-side * (off + .3), -.45], [side * off, .15], [-side * off, .15]];   // behind the person first: low things in front (kerbs) hide small animals
        const pick = candidates.find(([dx, dz]) => !blocked(hp[0] + dx, hp[2] + dz) && !here.some(h => Math.abs(h.t.path[0].x - (hp[0] + dx)) < (L + .15) && Math.abs(h.t.path[0].z - (hp[2] + dz)) < .25)) ?? candidates[0];
        if (blocked(hp[0] + pick[0], hp[2] + pick[1])) man.adjustments.push(`${a.id}: no free spot beside ${human?.id ?? 'the set centre'} in ${run.key} - check framing`);
        slot++;
        const x = +(hp[0] + pick[0]).toFixed(3), z = +(hp[2] + pick[1]).toFixed(3);
        const t: AnimalTrack = {id: a.id, design: a.design, role: 'story', path: [{f: run.from, x, z}], actions: [], present: [enter, run.to], seed: (o.seed ^ (slot * 7919)) >>> 0,
          why: follows && !mine.length ? `follows ${following.get(a.id)}` : `mentioned in sentence ${(first.anchor?.sentence ?? 0) + 1}`};
        {const lay = runLayout(story as never, run.key); if (lay) t.groundY = groundAt(lay, x, z);}
        here.push({a, first, t});
        man.shown.push({run: run.key, id: a.id, design: a.design, species: a.species, name: a.name, from: enter, to: run.to, at: [x, z], why: t.why!});
      }
      if (!here.length) continue;
      run.animals = here.map(h => h.t);
      // verbs -> timed actions + interactions
      const list: Interaction[] = [];
      for (const {a, t} of here) {
        const sp = SPECIES[a.species];
        if (following.has(a.id) && humans.some((h: any) => h.id === following.get(a.id)) && !det.verbs.some(v => v.animal === a.id && v.interaction === 'follow' && shots.some(s => s.anchor?.sentence === v.sentence)))
          list.push({kind: 'follow', human: following.get(a.id)!, animal: a.id, start: run.from, end: run.to});
        for (const v of det.verbs.filter(v => v.animal === a.id && v.supported)) {
          const sh = shots.find(s => s.anchor?.sentence === v.sentence); if (!sh) continue;
          const wi = words.sentences[v.sentence]?.words.findIndex(w => bare(w) === bare(v.verb)) ?? -1;
          const at = wi >= 0 ? Math.round(words.wordTimes[v.sentence][wi].start * story.fps) : sh.startFrame + 10;
          const start = Math.max(t.present![0] + 2, Math.min(run.to - 30, at));
          const sentEnd = Math.round((words.wordTimes[v.sentence]?.at(-1)?.end ?? sh.endFrame / story.fps) * story.fps);
          if (v.interaction) {
            const who = following.get(a.id) ?? v.human?.toLowerCase();
            const human = humans.find((h: any) => h.id === who) ?? humans[0];
            if (!human) {man.unsupported.push(`${a.id} ${v.interaction}: no person in ${run.key} - not performed`); continue;}
            if (v.interaction === 'follow') {following.set(a.id, human.id); list.push({kind: 'follow', human: human.id, animal: a.id, start: Math.max(run.from, sh.startFrame), end: run.to}); continue;}
            // wait until the person has stopped walking
            let s = Math.max(sh.startFrame, start - 12);
            const still = (f: number) => {const p = posOn(human.path, f), q = posOn(human.path, f + 6); return Math.hypot(p[0] - q[0], p[2] - q[2]) < .03;};
            while (s < run.to - 80 && !still(s)) s += 3;
            const end = Math.min(run.to - 1, Math.max(s + 96, sentEnd + 12));
            if (end - s < 70) {man.unsupported.push(`${a.id}: no time to ${v.interaction} in ${run.key} (${end - s} frames) - not performed`); continue;}
            list.push({kind: v.interaction as Interaction['kind'], human: human.id, animal: a.id, start: s, end});
          } else if (v.action && !['walk', 'run'].includes(v.action)) {
            const long = ['sit', 'rest', 'eat', 'graze', 'peck', 'sniff', 'wag', 'purr'].includes(v.action);
            t.actions.push({type: v.action as AnimalAction, start, end: Math.min(run.to - 1, long ? Math.max(start + 75, sentEnd + 15) : start + 48)});
            if (v.action === 'fly') t.flight = [{f: start, y: 0}, {f: start + 30, y: .9}];
          } else if (v.action) {   // walked / ran / came: arrive at the spot by the spoken word
            const k = t.path[0], dir = k.x >= 0 ? 1 : -1, dist = v.action === 'run' ? 1.6 : 1.0, speed = v.action === 'run' ? sp.run : sp.walk;
            const arrive = Math.min(run.to - 1, Math.max(at + 20, t.present![0] + Math.round(dist / speed * 30) + 4));
            t.path = [{f: run.from, x: k.x + dir * dist, z: k.z}, {f: t.present![0] + 2, x: k.x + dir * dist, z: k.z}, {f: arrive, x: k.x, z: k.z}];
          }
        }
        // every animal looks alive: a gentle default for the species when nothing is scripted
        if (!t.actions.length && !list.some(l => l.animal === a.id)) t.actions.push(sp.actions.includes('wag') ? {type: 'wag', start: t.present![0] + 20, end: Math.min(run.to - 1, t.present![0] + 70)} : {type: 'look', start: t.present![0] + 20, end: Math.min(run.to - 1, t.present![0] + 60), target: [0, .5, 3]});
      }
      // person arm actions from the plan that would fight an interaction's hand are dropped (reported)
      for (const it of list.filter(l => l.kind !== 'follow')) {
        const human = run.scene.actors.find((x: any) => x.id === it.human);
        const drop = human.actions.filter((x: any) => ARM_VERBS.has(x.type) && x.end > it.start && x.start < it.end);
        if (drop.length) {human.actions = human.actions.filter((x: any) => !drop.includes(x)); man.adjustments.push(`${run.key}: ${it.human} ${drop.map((x: any) => x.type).join('/')} replaced by ${it.kind} ${it.animal}`);}
      }
      sequence(list, run.to, man, run.key);
      const before = new Set(run.scene.props.map((p: any) => p.id));
      // the feeding bowl replaces a food container the planner put in the feeder's hand and never used
      for (const it of list.filter(l => l.kind === 'feed')) {
        const used = (id: string) => run.scene.actors.some((x: any) => x.actions.some((y: any) => y.prop === id || y.target === id));
        const spare = run.scene.props.filter((p: any) => ['plate', 'bowl'].includes(p.kind) && p.heldBy?.actor === it.human && !used(p.id));
        if (spare.length) {
          const ids = new Set(spare.map((p: any) => p.id));
          run.scene.props = run.scene.props.filter((p: any) => !ids.has(p.id)); run.visuals = run.visuals.filter(v => !ids.has(v.id));
          man.adjustments.push(`${run.key}: unused ${[...ids].join(', ')} removed - the feeding bowl replaces it`);
        }
      }
      const res = applyInteractions(run.scene.actors, run.scene.props, run.animals, list, run.to);
      for (const p of run.scene.props) if (!before.has(p.id) && p.kind === 'bowl') run.visuals.push({id: p.id, visual: 'food_bowl'});
      // never claim a follow that cannot be seen: the plan must actually walk that person during the window
      for (const it of list.filter(l => l.kind === 'follow')) {
        const human = run.scene.actors.find((x: any) => x.id === it.human), at = posOn(human.path, it.start);
        let moved = 0;
        for (let g = it.start; g <= Math.min(it.end, run.to); g += 3) {const q = posOn(human.path, g); moved = Math.max(moved, Math.hypot(q[0] - at[0], q[2] - at[2]));}
        if (moved < MIN_WALK) {
          res.report = res.report.filter(r => !r.startsWith(`${it.animal} follows ${it.human} f${it.start}-`));
          res.unsupported.push(`follow ${it.animal}: ${it.human} is not staged to walk f${it.start}-${it.end} (the planner placed no walk) - following is NOT visible; the animal only stays beside them`);
        }
      }
      man.interactions.push(...res.report.map(r => `${run.key}: ${r}`));
      man.unsupported.push(...res.unsupported.map(r => `${run.key}: ${r}`));
      // framing: shots that talk about an animal show the person and the animal together
      for (const sh of shots) {
        const on = here.filter(h => sh.anchor && h.a.sentences.includes(sh.anchor.sentence) && sh.endFrame > h.t.present![0]);
        if (!on.length) continue;
        const who = list.find(l => on.some(h => h.t.id === l.animal))?.human ?? humans.find((h: any) => sh.cast.some(c => c.role === h.id))?.id ?? humans[0]?.id;
        const A = on[0].t.id;
        // centred between the two sideways and aimed low, so the animal sits above the captions and the face stays in frame
        run.subjects[sh.id] = who ? `pair:${who}:${A}` : `animal:${A}`;
        const mid = Math.round((sh.startFrame + sh.endFrame) / 2), h = who ? run.scene.actors.find((x: any) => x.id === who) : null;
        const gap = h ? Math.abs(posOn(h.path, mid)[0] - posOn(on[on.length - 1].t.path, mid)[0]) : 0;
        const size = gap > 1.0 || on.length > 1 ? 'WS' : 'MS';
        // small animals are framed from slightly above: at eye level kerbs and low set pieces in front hide them
        if (on.some(h => SPECIES[h.a.species].height < .45) && (sh.camera as {angle?: string}).angle !== 'high') {(sh.camera as {angle?: string}).angle = 'high'; man.adjustments.push(`${sh.id}: camera angle high (small animal in frame)`);}
        if (['INSERT', 'CU', 'MCU'].includes(sh.camera.size) || (size === 'WS' && sh.camera.size === 'MS')) {man.adjustments.push(`${sh.id}: framing ${sh.camera.size} -> ${size} (person and ${on.map(h => h.t.id).join(', ')} together)`); sh.camera.size = size;}
      }
    }
    for (const a of animals) if (!man.shown.some(x => x.id === a.id)) man.unsupported.push(`${a.id}: no scene could show it (see above)`);
  }
  if (o.wildlife) addWildlife(story, man, o.seed);
  for (const l of man.interactions) o.log(`  animals: ${l}`);
  for (const l of man.adjustments) o.log(`  animals: ${l}`);
  o.log(`  animals: ${man.shown.length ? man.shown.map(s => `${s.id} (${s.design}) in ${s.run}`).join('; ') : 'none'}${man.wildlife.length ? `; wildlife ${man.wildlife.join(', ')}` : ''}`);
  return man;
}

/** One person does one hands-on interaction at a time: an earlier one is shortened (never below 70 frames) and a later
 *  one starts after it (keeping at least 70 frames before the scene ends, otherwise it is reported and dropped). */
export function sequence(list: Interaction[], to: number, man: {unsupported: string[]; adjustments: string[]}, key: string) {
  const MIN = 72, busy: Record<string, Interaction> = {};
  for (const it of [...list].filter(l => l.kind !== 'follow').sort((a, b) => a.start - b.start)) {
    const prev = busy[it.human];
    if (prev && it.start < prev.end + 2) {
      const cut = Math.max(prev.start + MIN, it.start - 2);
      if (cut < prev.end) {man.adjustments.push(`${key}: ${prev.kind} ${prev.animal} shortened to f${cut} so the ${it.kind} can follow`); prev.end = cut;}
      if (it.start < prev.end + 2) {
        man.adjustments.push(`${key}: ${it.kind} ${it.animal} starts after the ${prev.kind} (f${prev.end + 2})`);
        it.start = prev.end + 2; it.end = Math.min(to - 1, Math.max(it.end, it.start + MIN + 24));
      }
    }
    if (it.end - it.start < MIN) {man.unsupported.push(`${key}: ${it.kind} ${it.animal}: no time left after the previous interaction - not performed`); list.splice(list.indexOf(it), 1); continue;}
    busy[it.human] = it;
  }
  // following starts when the hands-on interactions with that person are over
  for (const f of list.filter(l => l.kind === 'follow')) {const b = busy[f.human]; if (b && b.end > f.start && b.end < f.end - 30) f.start = b.end;}
}

/** Optional background wildlife: far behind the story marks, only species allowed for that family, never indoors. */
function addWildlife(story: StoryLike, man: AnimalManifest, seed: number) {
  for (const [i, run] of story.runs.entries()) {
    if (INDOOR.has(run.location)) continue;
    const allowed = REGISTRY.filter(d => SPECIES[d.species].wildlife?.includes(run.location) && ['bird', 'chicken'].includes(d.species));
    if (!allowed.length) continue;
    const d = allowed[(seed + i) % allowed.length];
    const sp = SPECIES[d.species], x = ((seed >>> i) & 1 ? 1 : -1) * 1.7, z = -1.6;
    const id = `wild_${run.key}`;
    const t: AnimalTrack = {id, design: d.id, role: 'background', path: [{f: run.from, x, z}, {f: run.from + 30, x, z}, {f: run.from + 120, x: x - Math.sign(x) * sp.walk * 1.5, z}],
      actions: [{type: 'peck', start: run.from + 130, end: Math.max(run.from + 160, run.to - 20)}], present: [run.from, run.to], why: 'background wildlife'};
    run.animals = [...(run.animals ?? []), t];
    story.animalsAmbience = [...(story.animalsAmbience ?? []), ...(d.species === 'bird' ? [{run: run.key, gain: .12}] : [])];
    man.wildlife.push(`${d.id} in ${run.key}`);
  }
}
export {moveAnimal};
export type {AnimalVerb};
