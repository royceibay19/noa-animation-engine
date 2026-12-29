// The picture of a scene file at the current frame. The live preview and the final render both draw this, so they cannot differ.
import React, {useContext, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Internals, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import type {Camera as Lens, Scene as World} from 'three';
import {Stage} from '../parts/stage.tsx';
import {Camera as Eye} from '../parts/base3d.tsx';
import {flyAt} from '../parts/cards.tsx';
import {calm} from '../lib/swoop.ts';
import {captions} from '../lib/captions.ts';
import type {Word} from '../lib/word.ts';
import {isKey} from '../engine/keywords.ts';
import {sceneAt} from './format.ts';
import type {Camera, Doc, Scene, Shot, V3} from './format.ts';
import type {StudioLight, StudioPlace} from './names.ts';
import {Cast, LIGHT, Place, SetLight, Thing} from './world.tsx';
import {applyView} from './view.ts';
import {colourLeft} from './look.ts';
import {Filter, ShadowQuality, StudioFloor, dotsFor} from './look.tsx';
import type {Eye as Sight} from './view.ts';
import {Change, V4Captions, V4Cast, V4Effects, V4Light, V4Place, V4Weather, v4Camera} from './v4.tsx';

/** Addresses of the recordings. `mix` is the finished sound; the others are only played until it is there. Without any the picture is silent. */
export type Media = {mix?: string; voice?: string; rain?: string; thunder?: string};
const old = (name: string) => name.startsWith('v4:');

/** Shots with lenses of their own, or one that begins while the camera still travels to the one before: it takes over from wherever the camera is. */
function passing(shots: Shot[], frame: number, fov: number): Sight {
  const n = Math.max(0, shots.filter(s => s.frame <= frame).length - 1), s = shots[n], there = {pos: s.pos, look: s.look, fov: s.fov ?? fov}, done = s.glide ? (frame - s.frame) / s.glide : 1;
  if (!n || done >= 1) return there;
  const from = passing(shots.slice(0, n), s.frame, fov), k = done * done * (3 - 2 * done), mix = (a: V3, b: V3) => a.map((v, i) => v + (b[i] - v) * k) as V3;
  return {pos: mix(from.pos, there.pos), look: mix(from.look, there.look), fov: from.fov + (there.fov - from.fov) * k};
}
/** The camera written in the scene. Still views with clean cuts; it only travels when a shot has `glide`. */
function written(c: Camera, frame: number, fps: number, length: number): Sight {
  if (c.type === 'v4') {const [pos, look] = v4Camera(c, frame, fps, length); return {pos, look, fov: 43};}
  const stops = calm(c.shots.map(s => ({at: s.frame / fps, view: [s.pos, s.look], move: s.glide ? s.glide / fps : undefined})));
  if (c.shots.some((s, i) => s.fov !== undefined || (i && s.frame < c.shots[i - 1].frame + (c.shots[i - 1].glide ?? 0)))) return passing(c.shots, frame, c.fov);
  return {...flyAt(frame / fps, stops, 0), fov: c.fov};
}
/** Where the camera is and what it looks at, `frame` frames into a scene, with the camera controls. */
export const viewAt = (s: Scene, frame: number, fps: number, shape?: number): Sight => {
  // V4's camera moves through the whole scene, also when the scene has been cut in two
  const length = s.part?.of ?? s.endFrame - s.startFrame, since = frame + (s.part?.from ?? 0);
  return applyView({...written(s.camera, s.camera.type === 'v4' ? since : frame, fps, length), ...(shape && {shape})}, s, frame, fps, length, since);
};

function Captions({doc, words, now, k, wide}: {doc: Doc; words: Word[]; now: number; k: number; wide: boolean}) {
  const list = useMemo(() => captions(words), [words]), said = list.find(c => now >= c.from && now < c.to);
  if (!said) return null;
  const pop = 1 + .16 * Math.max(0, 1 - (now - said.from) / .12), story = {keywords: doc.keywords ?? [], scenes: []};
  return <div style={{position: 'absolute', left: 14 * k, right: 14 * k, top: wide ? '81%' : '71%', textAlign: 'center', transform: `scale(${pop})`, fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
    fontWeight: 900, fontSize: 40 * k, color: '#fff', WebkitTextStroke: `${9 * k}px #000`, paintOrder: 'stroke fill'}}>
    {said.text.replace(/"/g, '').split(' ').map((w, i) => <span key={i} style={{color: isKey(story, w) ? '#FFD92E' : '#fff'}}>{i ? ' ' : ''}{w}</span>)}</div>;
}

/** Tells the live page when a scene has been drawn once. After that, a scene that waits is not drawn until its turn. */
function Standby({live, drawn}: {live: boolean; drawn: () => void}) {
  const gl = useThree(s => s.gl), root = useThree(s => s.scene), told = useRef(false), on = useRef(live);
  useLayoutEffect(() => {on.current = live;}, [live]);
  useLayoutEffect(() => {
    // only the scene itself is held back: reflections are also made with gl.render, and are needed the moment a scene comes on
    const draw = gl.render;
    gl.render = (what, eye) => {if (on.current || what !== root || !told.current) draw.call(gl, what, eye);};
    return () => {gl.render = draw;};
  }, [gl, root]);
  useFrame(() => {if (!told.current) requestAnimationFrame(() => {if (!told.current) {told.current = true; drawn();}});});
  return null;
}

/** What the studio page needs to find the thing under the mouse. */
export type Reach = Map<number, {world: World; lens: Lens}>;
function Within({reach, index}: {reach: Reach; index: number}) {
  const world = useThree(s => s.scene), lens = useThree(s => s.camera);
  useLayoutEffect(() => {reach.set(index, {world, lens}); return () => {reach.delete(index);};}, [reach, index, world, lens]);
  return null;
}
// what has not changed is not worked out again: while one thing is dragged, the rest of a large place stands still
const StillPlace = React.memo(Place), StillThing = React.memo(Thing), StillCast = React.memo(Cast);

/** One scene, in its own canvas. `hold` keeps the camera where it is while something is dragged. */
function Picture({doc, index, words, standby, hold}: {doc: Doc; index: number; words: Word[]; standby?: React.ReactNode; hold?: Sight}) {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), now = frame / fps;
  const s = doc.scenes[index], length = s.endFrame - s.startFrame, local = Math.max(0, Math.min(length - 1, frame - s.startFrame)), before = s.part?.from ?? 0, since = local + before;
  const word = words.find(w => now >= w.start && now < w.end), say = word && .25 + .75 * Math.abs(Math.sin((now - word.start) * 17));
  const inside = <>
    <Eye {...hold ?? viewAt(s, local, fps, width / height)} />
    {old(s.light.preset) ? <V4Light doc={doc} s={s} frame={frame} local={since} fps={fps} /> : <SetLight l={s.light} />}
    {old(s.place) ? <V4Place s={s} index={index} frame={frame} local={since} fps={fps} />
      : <StillPlace name={s.place as StudioPlace} t={since / fps} light={old(s.light.preset) ? 'day' : s.light.preset as StudioLight} />}
    {s.effects && <V4Effects s={s} local={since} fps={fps} />}
    {s.actors.map(a => <group key={a.id} userData={{id: a.id}}>{old(a.who) ? <V4Cast a={a} frame={frame} local={local} before={before} fps={fps} words={doc.speech === 'v4:speech.json' ? undefined : words} />
      : <StillCast a={a} light={s.light.preset} frame={local} before={before} fps={fps} say={a.speaks ? say : undefined} />}</group>)}
    {s.props.map(p => <group key={p.id} userData={{id: p.id}}><StillThing p={p} t={since / fps} /></group>)}
    {s.render?.floor && <StudioFloor name={s.render.floor} pattern={s.render.pattern} />}
    {doc.quality && <ShadowQuality q={doc.quality} />}
    {(s.look || s.render) && <Filter look={s.look} render={s.render} />}
    {standby}
  </>, dpr = dotsFor(doc.quality);
  return old(s.light.preset)
    ? <ThreeCanvas width={width} height={height} shadows camera={{fov: 43, near: .1, far: 100}} {...(dpr && {dpr})}>{inside}</ThreeCanvas>
    : <Stage time={LIGHT[s.light.preset as StudioLight].grade} width={width} height={height} dpr={dpr} colour={colourLeft(s.look)}>{inside}</Stage>;
}

/** Stops the clock for what is inside while `still`. (Remotion's own Freeze passes a new clock on every frame, which makes React go through every part of a waiting scene.) */
function Hold({still, frame, children}: {still: boolean; frame: number; children: React.ReactNode}) {
  const Clock = Internals.Timeline.TimelineContext, now = useContext(Clock), {id} = useVideoConfig(), last = useRef(now);
  last.current = now;
  const stopped = useMemo(() => ({...last.current, playing: false, imperativePlaying: {current: false}, frame: {[id]: frame}}), [still, id, frame]);
  return <Clock.Provider value={still ? stopped : now}>{children}</Clock.Provider>;
}
type Live = {ready: number[]; /** Told the id of a scene once it is drawn: places in the list change when scenes are cut. */ drawn: (id: string) => void; reach: Reach; hold?: Sight};
/** A scene, shown or waiting. Memo: while it waits nothing changes for it, so it is not drawn again. */
const Layer = React.memo(function Layer({doc, index, words, on, live, hold}: {doc: Doc; index: number; words: Word[]; on: boolean; live?: Live; hold?: Sight}) {
  return <AbsoluteFill style={{visibility: on ? 'visible' : 'hidden'}}>
    <Picture doc={doc} index={index} words={words} hold={hold} standby={live && <><Standby live={on} drawn={() => live.drawn(doc.scenes[index].id)} /><Within reach={live.reach} index={index} /></>} />
  </AbsoluteFill>;
  // while one scene is being changed, the waiting ones are left alone; each takes the newest file when its turn comes
}, (a, b) => a.on === b.on && a.index === b.index && a.words === b.words && a.hold === b.hold && a.live?.drawn === b.live?.drawn && a.live?.reach === b.live?.reach && a.doc.quality === b.doc.quality && (a.doc === b.doc || (!b.on && a.doc.scenes[a.index] === b.doc.scenes[b.index])));

/** A browser allows about 16 canvases at once, so a long video keeps only the scenes around the current one. */
const MOST = 8;
export const readyScenes = (d: Doc, index: number): number[] => {
  const n = d.scenes.length, from = n <= MOST ? 0 : Math.max(0, Math.min(n - MOST, index - 1));
  return Array.from({length: Math.min(n, MOST)}, (_, i) => from + i);
};

/** `live`, only on the studio page: building a place takes seconds, so the scenes named in `ready` are built ahead and wait, unseen, for their turn. */
export function Cinema({doc, words, media = {}, live}: {doc: Doc; words: Word[]; media?: Media; live?: Live}) {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), {scene: s, index, local} = sceneAt(doc, frame);
  const shown = live ? [...new Set([index, ...live.ready])].sort((a, b) => a - b) : [index];
  return <AbsoluteFill style={{background: old(s.light.preset) ? '#202332' : '#000', overflow: 'hidden'}}>
    {shown.map(i => <Hold key={doc.scenes[i].id} still={i !== index} frame={doc.scenes[i].startFrame}>
      <Layer doc={doc} index={i} words={words} on={i === index} live={live} hold={i === index ? live?.hold : undefined} />
    </Hold>)}
    {doc.captions === 'v4' && <V4Captions s={s} words={words} frame={frame} fps={fps} width={width} height={height} />}
    {doc.captions === 'studio' && <Captions doc={doc} words={words} now={frame / fps} k={Math.min(width, height) / 540} wide={width > height} />}
    <Change s={s} local={local} fps={fps} />
    {media.mix ? <Audio src={media.mix} /> : media.voice && <Audio src={media.voice} />}
    {!media.mix && media.rain && media.thunder && <V4Weather doc={doc} rain={media.rain} thunder={media.thunder} />}
  </AbsoluteFill>;
}
