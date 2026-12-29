// The scene file: what is in it, whether it is correct, and which scene is on at a frame.
// Every time is a whole frame at 30 a second. Frames inside a scene count from the start of that scene.
import {PLACES, PROPS, LIGHTS, V4_PLACES, V4_LIGHTS, V4_CAST, V4_PROPS, PATTERNS, CAST_3D, CAST_FLAT, FACES} from './names.ts';
import {ARMS} from '../lib/rig.ts';
import type {Face, ArmsName} from '../lib/rig.ts';
import {LIMITS, MOVES, VIEWS} from './view.ts';
import type {View} from './view.ts';
import {FLOORS, GRADES, LOOK, RENDER} from './look.ts';
import type {Look, Quality, Render} from './look.ts';
import {soundProblems} from './sound.ts';
import type {Sound} from './sound.ts';

export type V3 = [number, number, number];
/** What changes at `frame`. Anything left out stays as it was. */
export type Act = {frame: number; face?: Face; arms?: ArmsName; lean?: number; tilt?: number; look?: number};
export type Actor = {
  id: string; who: string; at: V3; size?: number; turn?: number;
  /** Walks here, arriving at frame `arrive`. */
  to?: V3; arrive?: number;
  /** Sets off at this frame. Before 0: they were already on the way when the scene began. */
  leave?: number;
  /** The mouth follows the narration. */
  speaks?: boolean;
  /** Studio cast: faces and poses over time. */
  keys?: Act[]; sit?: boolean;
  /** V4 cast. */
  emotion?: string; motion?: string; prop?: string;
};
export type Prop = {id: string; asset: string; at: V3; turn?: number; size?: number};
/** A still view. With `glide` the camera travels to it in that many frames; without it, it cuts. */
export type Shot = {frame: number; pos: V3; look: V3; glide?: number; /** Only when the shots of a scene have different lenses. */ fov?: number};
export type Camera = {type: 'shots'; fov: number; shots: Shot[]} | {type: 'v4'; angle: string; emotion: string; transition: string};
export type Scene = {
  id: string; startFrame: number; endFrame: number; place: string;
  /** Half of a scene that was cut in two: breathing, rain and the V4 camera began `from` frames before it, and run for `of` frames in all. */
  part?: {from: number; of: number};
  /** `main` and `ambient`: 1 is as designed, 2 is twice as strong. `shadows`: 0 (none) to 1. */
  light: {preset: string; mood?: string; main?: number; ambient?: number; shadows?: number};
  weather?: {rain: boolean; strength: number};
  camera: Camera;
  /** The camera controls, laid over `camera`. */
  view?: View;
  look?: Look; render?: Render;
  actors: Actor[]; props: Prop[];
  caption?: string; transition?: 'cut' | 'fade' | 'flash' | 'flashback' | 'fade-black'; ending?: boolean;
  /** V4's crowd and barrier effects, passed on as they are. */
  effects?: Record<string, unknown>[];
};
/** Upright for Reels, TikTok and Shorts, wide for YouTube. The camera and its lens are the same in both: a wide picture shows more at the sides. */
export const FRAMES = {'9:16': [540, 960], '16:9': [960, 540]} as const;
export type Frame = keyof typeof FRAMES;
/** 4K (2160) is left out: the renderer crashes on it with a graphics card of 4 GB, also in draft quality. */
export const RESOLUTIONS = [540, 720, 1080, 1440] as const;
export type Resolution = typeof RESOLUTIONS[number];
export type Doc = {
  format: 'noa-cinematic'; version: 1; title: string; fps: 30; durationInFrames: number; frame: Frame;
  /** Files: 'videos/<name>/speech.json' in the studio, or 'v4:speech.json'. */
  speech?: string; voice?: string;
  captions: 'studio' | 'v4' | 'none'; keywords?: string[];
  /** Left out: as designed. */
  quality?: Quality;
  /** The short side of the finished video, in dots. Left out: Full HD. */
  resolution?: Resolution;
  /** Music, places and effects. Left out: only the narration, as recorded. */
  sound?: Sound;
  scenes: Scene[];
};

const whole = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
const real = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const point = (p: unknown) => Array.isArray(p) && p.length === 3 && p.every(real);
const has = (list: readonly string[], name: unknown) => list.includes(name as string);

/** Everything wrong with a scene file, each with where it is. Empty when it is correct. */
export function problems(input: unknown): string[] {
  const d = input as Doc, out: string[] = [];
  if (!d || typeof d !== 'object' || d.format !== 'noa-cinematic' || !Array.isArray(d.scenes)) return ['this is not a NOA Cinematic scene file'];
  if (d.version !== 1) out.push(`version ${d.version} is not supported (only 1)`);
  if (d.fps !== 30) out.push('fps must be 30');
  if (!has(Object.keys(FRAMES), d.frame)) out.push(`frame "${d.frame}" is not 9:16 or 16:9`);
  if (d.resolution !== undefined && !RESOLUTIONS.includes(d.resolution)) out.push(`resolution ${d.resolution} is not one of ${RESOLUTIONS.join(', ')}`);
  if (!has(['studio', 'v4', 'none'], d.captions)) out.push(`captions "${d.captions}" is not studio, v4 or none`);
  if (d.quality !== undefined && !has(['draft', 'high'], d.quality)) out.push(`quality "${d.quality}" is not draft or high`);
  if (d.sound !== undefined) out.push(...soundProblems(d.sound));
  if (!d.scenes.length) out.push('there are no scenes');
  const seen = new Set<string>();
  let expected = 0;
  for (const s of d.scenes) {
    const say = (what: string) => out.push(`scene "${s.id}": ${what}`);
    if (typeof s.id !== 'string' || !s.id) say('needs an id');
    if (seen.has(s.id)) out.push(`two scenes are called "${s.id}"`);
    seen.add(s.id);
    if (!whole(s.startFrame) || !whole(s.endFrame) || s.endFrame <= s.startFrame) say('startFrame and endFrame must be whole frames, the end after the start');
    if (s.part && !(whole(s.part.from) && whole(s.part.of) && s.part.of > s.part.from)) say('part needs two whole frames');
    if (s.startFrame !== expected) say(`gap or overlap: it starts at ${s.startFrame}, the one before ends at ${expected}`);
    expected = s.endFrame;
    if (!has(PLACES, s.place) && !has(V4_PLACES, s.place)) say(`there is no place called "${s.place}"`);
    if (!has(LIGHTS, s.light?.preset) && !has(V4_LIGHTS, s.light?.preset)) say(`there is no light called "${s.light?.preset}"`);
    for (const [name, most] of [['main', 3], ['ambient', 3], ['shadows', 1]] as const) {
      const n = s.light?.[name];
      if (n !== undefined && !(real(n) && n >= 0 && n <= most)) say(`light: ${name} must be from 0 to ${most}`);
    }
    if (s.weather && (typeof s.weather.rain !== 'boolean' || !real(s.weather.strength))) say('weather needs rain (true or false) and a strength');
    const c = s.camera;
    if (c?.type === 'shots') {
      if (!real(c.fov) || c.fov < 5 || c.fov > 120) say('camera: fov must be from 5 to 120');
      if (!Array.isArray(c.shots) || !c.shots.length) say('camera: needs at least one shot');
      else c.shots.forEach((h, i) => {
        if (!whole(h.frame) || !point(h.pos) || !point(h.look) || (h.glide !== undefined && !whole(h.glide))) say(`camera: shot ${i + 1} needs a whole frame, pos and look`);
        if (h.fov !== undefined && !(real(h.fov) && h.fov >= 5 && h.fov <= 120)) say(`camera: shot ${i + 1}: fov must be from 5 to 120`);
        if (i && h.frame <= c.shots[i - 1].frame) say(`camera: shot ${i + 1} must come after the one before it`);
      });
    } else if (c?.type !== 'v4') say('camera must be "shots" or "v4"');
    const v = s.view;
    if (v !== undefined) {
      if (!has(VIEWS, v?.view)) say(`there is no view called "${v?.view}"`);
      if (v?.move !== undefined && !has(MOVES, v.move)) say(`there is no movement called "${v.move}"`);
      if (v?.focus !== undefined && ![...s.actors ?? [], ...s.props ?? []].some(x => x.id === v.focus)) say(`view: there is nothing called "${v.focus}" to look at`);
      if (v?.shift !== undefined && !point(v.shift)) say('view: shift must be three numbers');
      for (const [name, [least, most]] of Object.entries(LIMITS)) {
        const n = v?.[name as keyof typeof LIMITS];
        if (n !== undefined && !(real(n) && n >= least && n <= most)) say(`view: ${name} must be from ${least} to ${most}`);
      }
    }
    const within = (kind: string, values: Record<string, unknown> | undefined, limits: Record<string, readonly [number, number]>) => {
      for (const [name, [least, most]] of Object.entries(limits)) {
        const n = values?.[name];
        if (n !== undefined && !(real(n) && n >= least && n <= most)) say(`${kind}: ${name} must be from ${least} to ${most}`);
      }
    };
    const {look, render} = s, {distance, intensity, ...flat} = LOOK;
    within('look', look, flat); within('render', render, RENDER);
    if (look?.haze !== undefined) {
      if (!real(look.haze?.distance) || !real(look.haze?.intensity)) say('look: haze needs a distance and an intensity');
      within('look: haze', look.haze, {distance, intensity});
    }
    if (look?.curve !== undefined && !(point(look.curve) && look.curve.every(n => Math.abs(n) <= 1))) say('look: curve must be three numbers from -1 to 1');
    if (look?.grade !== undefined && !has(Object.keys(GRADES), look.grade)) say(`there is no colour grade called "${look.grade}"`);
    if (render?.floor !== undefined && !has(Object.keys(FLOORS), render.floor)) say(`there is no floor called "${render.floor}"`);
    if (render?.pattern !== undefined && !has(PATTERNS, render.pattern)) say(`there is no floor pattern called "${render.pattern}"`);
    const ids = new Set<string>();
    const thing = (kind: string, x: Actor | Prop) => {
      const name = `${kind} "${x.id}"`;
      if (typeof x.id !== 'string' || !x.id) say(`a ${kind} needs an id`);
      if (ids.has(x.id)) say(`two things are called "${x.id}"`);
      ids.add(x.id);
      if (!point(x.at)) say(`${name}: at must be three numbers`);
      if (x.turn !== undefined && !real(x.turn)) say(`${name}: turn must be a number`);
      if (x.size !== undefined && !(real(x.size) && x.size > 0)) say(`${name}: size must be more than 0`);
      return name;
    };
    if (!Array.isArray(s.actors) || !Array.isArray(s.props)) {say('needs lists of actors and props'); continue;}
    for (const a of s.actors) {
      const name = thing('actor', a);
      if (!has(CAST_3D, a.who) && !has(CAST_FLAT, a.who) && !has(V4_CAST, a.who)) say(`${name}: there is no character called "${a.who}"`);
      if (a.to && (!point(a.to) || !whole(a.arrive) || !a.arrive)) say(`${name}: to needs three numbers and a frame to arrive`);
      if (a.leave !== undefined && !(Number.isInteger(a.leave) && a.leave < (a.arrive ?? 0))) say(`${name}: leave must be a whole frame before arrive`);
      for (const k of a.keys ?? []) {
        if (!whole(k.frame)) say(`${name}: a key needs a whole frame`);
        if (k.face !== undefined && !has(FACES, k.face)) say(`${name}: there is no face called "${k.face}"`);
        if (k.arms !== undefined && !(k.arms in ARMS)) say(`${name}: there is no arm pose called "${k.arms}"`);
      }
    }
    for (const p of s.props) {
      const name = thing('prop', p);
      if (!has(PROPS, p.asset) && !has(V4_PROPS, p.asset)) say(`${name}: there is no prop called "${p.asset}"`);
    }
  }
  if (d.durationInFrames !== expected) out.push(`durationInFrames is ${d.durationInFrames}, but the last scene ends at ${expected}`);
  return out;
}

/** The scene that is on at a frame, and how far into it we are. */
export function sceneAt(d: Doc, frame: number): {scene: Scene; index: number; local: number} {
  const found = d.scenes.findIndex(s => frame < s.endFrame), index = found < 0 ? d.scenes.length - 1 : found, scene = d.scenes[index];
  return {scene, index, local: Math.max(0, Math.min(scene.endFrame - scene.startFrame - 1, frame - scene.startFrame))};
}
/** The size pictures are composed at. Every resolution is this same picture, drawn with more dots. */
export const sizeOf = (d: Doc): readonly [number, number] => FRAMES[d.frame];
export const shapeOf = (d: Doc): number => sizeOf(d)[0] / sizeOf(d)[1];
export const scaleOf = (r: Resolution): number => r / 540;
