// The sound of a scene file: music, places and effects from the audio library, under the narration. Only rules and calculations; mix.py makes the sound.
// Every time is a frame of the whole video, so sound stays with the narration when a cut moves.
import {stormBreaks, wetAt} from './weather.ts';
import type {Doc} from './format.ts';

/** A stretch of music or of the sound of a place. It repeats when it is longer than the recording. */
export type Stretch = {id: string; sound: string; from: number; to: number; /** Louder or softer than usual, in dB. */ gain?: number; fadeIn?: number; fadeOut?: number; /** Starts this many frames into the recording. */ skip?: number};
export type Hit = {id: string; sound: string; at: number; gain?: number};
export type Bus = 'voice' | 'music' | 'ambience' | 'effects';
export type Sound = {
  /** dB, 0 as usual. */
  voice?: number; musicLevel?: number; ambienceLevel?: number; effectsLevel?: number;
  /** How much the music makes way for the voice, in dB. */
  duck?: number;
  /** Tracks that are silent. */
  off?: Bus[];
  music?: Stretch[]; ambience?: Stretch[]; effects?: Hit[];
};
export type Row = 'music' | 'ambience' | 'effects';
export const ROWS = ['music', 'ambience', 'effects'] as const, BUSES = ['voice', 'music', 'ambience', 'effects'] as const;
export const LEVEL: Record<Bus, 'voice' | 'musicLevel' | 'ambienceLevel' | 'effectsLevel'> = {voice: 'voice', music: 'musicLevel', ambience: 'ambienceLevel', effects: 'effectsLevel'};
export const SOUND = {gain: [-24, 12], level: [-24, 12], duck: [0, 18], fade: [0, 150]} as const, DUCK = 4.5, FADE = 24;
/** What the library knows of a recording. */
export type Recording = {category: string; moods: string[]; seconds: number; kind: 'music' | 'sound'};
export type Catalog = Record<string, Recording>;
/** Which row a recording belongs in. */
export const rowOf = (r: Recording): Row => r.kind === 'music' ? 'music' : r.category === 'ambience' ? 'ambience' : 'effects';
const KINDS: Record<string, string> = {emotional_sad: 'Sad', heartwarming: 'Warm', comedy: 'Comedy', suspense_mystery: 'Mystery', horror_tension: 'Tension', betrayal_anger: 'Anger', inspirational: 'Hope', dramatic_revelation: 'Reveal',
  ambience: 'Places', object: 'Things', footsteps: 'Steps and movement', reaction: 'Reactions', impact: 'Hits', transition: 'Changes'};
export const kindOf = (category: string) => KINDS[category] ?? category;
export const nameOf = (sound: string) => {const s = sound.replace(/^amb_/, '').replace(/_/g, ' '); return s[0].toUpperCase() + s.slice(1);};

const least = (length: number) => Math.min(15, length);
export function soundProblems(input: unknown, known?: Catalog): string[] {
  const s = input as Sound, out: string[] = [], real = (n: unknown, [lo, hi]: readonly [number, number]) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi, ids = new Set<string>();
  if (!s || typeof s !== 'object' || Array.isArray(s)) return ['sound must be a list of tracks'];
  for (const key of Object.values(LEVEL)) if (s[key] !== undefined && !real(s[key], SOUND.level)) out.push(`sound: ${key} must be from ${SOUND.level.join(' to ')} dB`);
  if (s.duck !== undefined && !real(s.duck, SOUND.duck)) out.push(`sound: duck must be from ${SOUND.duck.join(' to ')} dB`);
  if (s.off !== undefined && !(Array.isArray(s.off) && s.off.every(b => BUSES.includes(b)))) out.push('sound: off must name voice, music, ambience or effects');
  for (const row of ROWS) {
    if (s[row] === undefined) continue;
    if (!Array.isArray(s[row])) {out.push(`sound: ${row} must be a list`); continue;}
    for (const c of s[row]!) {
      const say = (what: string) => out.push(`sound: ${row} "${c?.id}": ${what}`), frame = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
      if (typeof c?.id !== 'string' || !c.id) {say('needs an id'); continue;}
      if (ids.has(c.id)) say('has the same id as another one');
      ids.add(c.id);
      // the name becomes a file name
      if (typeof c.sound !== 'string' || !/^[a-z0-9_]+$/i.test(c.sound) || (known && !Object.hasOwn(known, c.sound))) say(`there is no sound called "${c.sound}"`);
      if ('at' in c ? !frame(c.at) : !frame(c.from) || !frame(c.to) || c.to <= c.from) say('needs whole frames, the end after the start');
      if (row === 'effects' ? !('at' in c) : 'at' in c) say(row === 'effects' ? 'needs a frame to start at' : 'needs a start and an end');
      if (c.gain !== undefined && !real(c.gain, SOUND.gain)) say(`gain must be from ${SOUND.gain.join(' to ')} dB`);
      if (!('at' in c)) {for (const f of ['fadeIn', 'fadeOut'] as const) if (c[f] !== undefined && !(frame(c[f]) && c[f]! <= SOUND.fade[1])) say(`${f} must be from 0 to ${SOUND.fade[1]} frames`); if (c.skip !== undefined && !frame(c.skip)) say('skip must be a whole frame');}
    }
  }
  return out;
}

/** Leaves out what is as usual. Nothing left: the video has its own sound, untouched. */
export function tidySound(s: Sound): Sound | undefined {
  const out = Object.fromEntries(Object.entries(s).filter(([, v]) => v && !(Array.isArray(v) && !v.length))) as Sound;
  if (s.duck === 0) out.duck = 0;
  if (out.duck === DUCK) delete out.duck;
  return Object.keys(out).length ? out : undefined;
}
export const withSound = (d: Doc, s: Sound): Doc => {const {sound: _, ...rest} = d, now = tidySound(s); return now ? {...rest, sound: now} : rest;};
const freeId = (s: Sound, name: string) => {const used = new Set(ROWS.flatMap(r => (s[r] ?? []).map(c => c.id))); let id = name; for (let n = 2; used.has(id); n++) id = `${name}-${n}`; return id;};

export type Clip = {row: Row; id: string; sound: string; from: number; to: number; gain: number; fadeIn: number; fadeOut: number};
/** Everything that sounds, with where it ends. */
export const clips = (d: Doc, known: Catalog): Clip[] => ROWS.flatMap(row => (d.sound?.[row] ?? []).map(c => 'at' in c
  ? {row, id: c.id, sound: c.sound, from: c.at, to: c.at + Math.max(1, Math.round((known[c.sound]?.seconds ?? .5) * d.fps)), gain: c.gain ?? 0, fadeIn: 0, fadeOut: 0}
  : {row, id: c.id, sound: c.sound, from: c.from, to: c.to, gain: c.gain ?? 0, fadeIn: c.fadeIn ?? FADE, fadeOut: c.fadeOut ?? FADE}));

/** Puts a recording in at a frame. Music goes on to the next music or the end; the sound of a place to the end of its scene. */
export function addSound(d: Doc, name: string, known: Catalog, frame: number): {doc: Doc; id: string} {
  const s = d.sound ?? {}, row = rowOf(known[name]), id = freeId(s, name);
  if (row === 'effects') return {id, doc: withSound(d, {...s, effects: [...s.effects ?? [], {id, sound: name, at: frame}]})};
  const scene = d.scenes.find(x => frame < x.endFrame) ?? d.scenes[d.scenes.length - 1], next = Math.min(...(s[row] ?? []).filter(c => c.from > frame).map(c => c.from), d.durationInFrames);
  const to = Math.max(frame + least(d.durationInFrames - frame), row === 'music' ? next : Math.min(next, scene.endFrame));
  return {id, doc: withSound(d, {...s, [row]: [...s[row] ?? [], {id, sound: name, from: frame, to}]})};
}
const each = (d: Doc, id: string, make: (c: Stretch | Hit) => Stretch | Hit | null): Doc => withSound(d, {...d.sound, ...Object.fromEntries(ROWS.filter(r => d.sound?.[r]).map(r => [r, d.sound![r]!.flatMap(c => c.id === id ? make(c) ?? [] : [c])]))});
export const removeSound = (d: Doc, id: string) => each(d, id, () => null);
/** Moves it whole (`part` "all"), or only its start or end. */
export const moveSound = (d: Doc, id: string, part: 'all' | 'from' | 'to', to: number): Doc => each(d, id, c => {
  const last = d.durationInFrames, at = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(v)));
  if ('at' in c) return {...c, at: at(to, 0, last - 1)};
  if (part === 'from') return {...c, from: at(to, 0, c.to - least(c.to))};
  if (part === 'to') return {...c, to: at(to, c.from + 15, Math.max(last, c.from + 15))};
  const from = at(to, 0, Math.max(0, last - 15));
  return {...c, from, to: from + c.to - c.from};
});
export const setSound = (d: Doc, id: string, more: {gain?: number; fadeIn?: number; fadeOut?: number}): Doc => each(d, id, c => {
  const out = {...c, ...more} as Stretch;
  if (!out.gain) delete out.gain;
  for (const f of ['fadeIn', 'fadeOut'] as const) if (out[f] === FADE) delete out[f];
  return out;
});

/** The audio director's cue sheet as tracks. Where it holds the music back, the music has a gap and goes on after it. */
export type Cues = {music: {asset: string; from: number; to: number; fadeIn: number; fadeOut: number; gain: number}[]; ambience: {asset: string; from: number; to: number}[]; sfx: {asset: string; at: number; gain: number}[]; silences: {from: number; to: number}[]};
export function fromCues(q: Cues, fps: number, length: number): Sound {
  const f = (t: number) => Math.max(0, Math.min(length, Math.round(t * fps))), out: Sound = {music: [], ambience: [], effects: []}, sound = (gain: number) => Math.round(Math.max(SOUND.gain[0], Math.min(SOUND.gain[1], gain)) * 10) / 10;
  const gaps = q.silences.map(s => [f(s.from), f(s.to)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  // the director's sounds fade into each other around their marks, so neighbours overlap by a fade
  for (const m of q.music) {
    let from = f(m.from - m.fadeIn / 2); const start = from, end = f(m.to + m.fadeOut / 2), parts: [number, number][] = [];
    for (const [a, b] of gaps) if (b > from && a < end) {if (a - from >= 15) parts.push([from, a]); from = Math.max(from, b);}
    if (end - from >= 15) parts.push([from, end]);
    parts.forEach(([a, b], i) => out.music!.push({id: freeId(out, m.asset), sound: m.asset, from: a, to: b, ...(sound(m.gain) && {gain: sound(m.gain)}),
      fadeIn: i || a > start ? 2 : Math.round(m.fadeIn * fps), fadeOut: i < parts.length - 1 || b < end ? 2 : Math.round(m.fadeOut * fps), ...(a > start && {skip: a - start})}));
  }
  for (const a of q.ambience) if (f(a.to) - f(a.from) >= 15) out.ambience!.push({id: freeId(out, a.asset), sound: a.asset, from: f(a.from - FADE / 2 / fps), to: f(a.to + FADE / 2 / fps)});
  // the director writes the loudness itself; here 0 is the usual -12
  for (const e of q.sfx) if (f(e.at) < length) {const gain = sound(e.gain + 12); out.effects!.push({id: freeId(out, e.asset), sound: e.asset, at: f(e.at), ...(gain && {gain})});}
  return out;
}

/** Everything the mixer needs, in seconds. The same plan always gives the same sound, so the page and the finished video cannot differ. */
export function planOf(d: Doc) {
  const s = d.sound, fps = d.fps, off = new Set(s?.off), sec = (f: number) => f / fps;
  // rain and thunder of V4 scenes, as strong as V4 plays them
  const wet: [number, number][] = [];
  for (let f = 0, now = 0; f < d.durationInFrames; f++) {const w = wetAt(d, f); if (w !== now) wet.push([sec(f), now = w]);}
  return {
    seconds: sec(d.durationInFrames), voice: d.voice ?? null, wet, storms: stormBreaks(d).map(sec),
    // without a sound of its own a video plays its narration as it was recorded
    levels: s ? {...Object.fromEntries(BUSES.map(b => [b, off.has(b) ? null : s[LEVEL[b]] ?? 0])), duck: s.duck ?? DUCK} : null,
    music: (s?.music ?? []).map(c => ({sound: c.sound, from: sec(c.from), to: sec(c.to), gain: c.gain ?? 0, fadeIn: sec(c.fadeIn ?? FADE), fadeOut: sec(c.fadeOut ?? FADE), skip: sec(c.skip ?? 0)})),
    ambience: (s?.ambience ?? []).map(c => ({sound: c.sound, from: sec(c.from), to: sec(c.to), gain: c.gain ?? 0, fadeIn: sec(c.fadeIn ?? FADE), fadeOut: sec(c.fadeOut ?? FADE), skip: sec(c.skip ?? 0)})),
    effects: (s?.effects ?? []).map(c => ({sound: c.sound, at: sec(c.at), gain: c.gain ?? 0})),
  };
}
export type Plan = ReturnType<typeof planOf>;
