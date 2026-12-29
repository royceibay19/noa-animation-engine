// Draws the parts of a scene that belong to the V4 engine, with V4's own components ('@v4' is noa-engine/src, which is only read).
// This follows Episode.tsx and CharacterSystem.tsx there.
import React, {useMemo} from 'react';
import {Audio, Sequence} from 'remotion';
import {Environment} from '@v4/Environment';
import {LightingSystem} from '@v4/LightingSystem';
import {SceneDressing} from '@v4/environments/procedural/SceneDressing';
import {MindDetails} from '@v4/environments/procedural/MindDetails';
import {SceneEffects} from '@v4/SceneEffects';
import type {SceneEffect} from '@v4/SceneEffects';
import {NoaHybrid} from '@v4/characters/noa/NoaHybrid';
import {SubtitleEngine} from '@v4/SubtitleEngine';
import {SceneTransition} from '@v4/SceneTransition';
import {getCinematicCamera} from '@v4/CinematicCamera';
import {StoryProp} from '@v4/Props';
import type {PropType} from '@v4/Props';
import {SceneObject} from '@v4/environments/procedural/ObjectLibrary';
import type {ObjectType} from '@v4/environments/procedural/ObjectLibrary';
import {DetailedAsset} from '@v4/environments/procedural/DetailedAssets';
import type {DetailedAssetType} from '@v4/environments/procedural/DetailedAssets';
import {Bed, Bookshelf, Nightstand, Plant, TableLamp} from '@v4/environments/furniture/Furniture';
import {StudentChair, StudentDesk} from '@v4/environments/sets/ClassroomSet';
import type {Word} from '../lib/word.ts';
import {placeOf} from './v4import.ts';
import {wetAt, stormBreaks, flashOf} from './weather.ts';
import type {Actor, Camera, Doc, Scene, V3} from './format.ts';
import type {V4Prop} from './names.ts';

const bare = (name: string) => name.slice(3);

/** Where V4's own camera stands: [position, look-at]. */
export function v4Camera(c: Extract<Camera, {type: 'v4'}>, frame: number, fps: number, length: number): [V3, V3] {
  const v = getCinematicCamera(frame, fps, length, c.angle, c.emotion, c.transition);
  return [[v.x, v.y, v.z], [v.lookX, v.lookY, v.lookZ]];
}
export function V4Light({doc, s, frame, local, fps}: {doc: Doc; s: Scene; frame: number; local: number; fps: number}) {
  const storms = useMemo(() => stormBreaks(doc), [doc]);
  const {main = 1, ambient = 1, shadows = 1} = s.light;
  const how = {lighting: bare(s.light.preset), emotion: s.light.mood ?? 'neutral', environment: bare(s.place), rainIntensity: s.weather?.rain ? s.weather.strength : 0, flash: flashOf(storms, frame, fps), frame: local, fps};
  if (main === 1 && ambient === 1 && shadows === 1) return <LightingSystem {...how} />;
  // V4 has no strength settings, so its lights are taken as it makes them and only their strength is changed
  let fills = 0;
  return <>{React.Children.map(LightingSystem(how).props.children, (light: React.ReactElement) => {
    if (light.type === 'ambientLight') return React.cloneElement(light, {intensity: light.props.intensity * ambient});
    if (light.type !== 'directionalLight') return light;
    if (light.props.castShadow) return React.cloneElement(light, {intensity: light.props.intensity * main, 'shadow-intensity': shadows} as object);
    return React.cloneElement(light, {intensity: light.props.intensity * (fills++ ? main : ambient)});
  })}</>;
}
export function V4Place({s, index, frame, local, fps}: {s: Scene; index: number; frame: number; local: number; fps: number}) {
  const name = bare(s.place);
  return <>
    <Environment name={name} frame={frame} fps={fps} rain={s.weather?.rain ?? false} rainIntensity={s.weather?.strength ?? 1} />
    {name !== 'flood' && <SceneDressing environment={name} seed={12345 + index} />}
    {name === 'mind' && <MindDetails caption={s.caption ?? ''} frame={local} fps={fps} />}
  </>;
}
export const V4Effects = ({s, local, fps}: {s: Scene; local: number; fps: number}) => <SceneEffects effects={s.effects as SceneEffect[]} frame={local} fps={fps} />;

/** `words` is left out when the scene uses V4's own recording, so the mouth is drawn exactly as V4 draws it. */
export function V4Cast({a, frame, local, before = 0, fps, words}: {a: Actor; frame: number; local: number; before?: number; fps: number; words?: Word[]}) {
  const {at, moving} = placeOf(a, local), motion = a.to && !moving ? 'idle' : a.motion;
  return <group position={at} rotation={[0, a.turn ?? 0, 0]} scale={a.size ?? 1}>
    <NoaHybrid frame={local + before} globalFrame={a.speaks ? frame : undefined} fps={fps} emotion={a.emotion} motion={motion} speakingEnabled={a.speaks ?? false}
      characterId={a.who === 'v4:sam' ? undefined : bare(a.who)} prop={(a.prop ?? 'none') as PropType} syncWords={words} />
  </group>;
}
const FURNITURE = {Bed, Nightstand, TableLamp, Bookshelf, Plant, StudentDesk, StudentChair};
type Named<K extends string> = V4Prop extends infer N ? N extends `v4:${K}/${infer X}` ? X : never : never;
/** One of V4's own objects. The types make sure V4 still has every one that is named. */
export function V4Object({name}: {name: V4Prop}) {
  const [kind, what] = bare(name).split('/');
  if (kind === 'object') return <SceneObject type={what as Named<'object'> satisfies ObjectType} />;
  if (kind === 'detail') return <DetailedAsset type={what as Named<'detail'> satisfies DetailedAssetType} />;
  if (kind === 'hold') return <StoryProp type={what as Named<'hold'> satisfies PropType} />;
  const Piece = FURNITURE[what as Named<'furniture'>];
  return <Piece />;
}
/** V4's captions are sized for a picture whose short side is 1080. */
export const V4Captions = ({s, words, frame, fps, width, height}: {s: Scene; words: Word[]; frame: number; fps: number; width: number; height: number}) => {
  const k = Math.min(width, height) / 1080;
  // in a wide picture people reach lower, so the words go under them; upright they stay above the buttons of a phone app
  return <div style={{position: 'absolute', left: 0, top: width > height ? '13%' : 0, width: width / k, height: height / k, transform: `scale(${k})`, transformOrigin: '0 0'}}>
    <SubtitleEngine frame={frame} fps={fps} words={words} ready={words.length > 0} fallback={s.caption} />
  </div>;
};
export const Change = ({s, local, fps}: {s: Scene; local: number; fps: number}) =>
  <SceneTransition frame={local} fps={fps} durationInFrames={s.endFrame - s.startFrame} type={s.transition} ending={s.ending} />;

/** The rain and thunder V4 plays under a flood scene. */
export function V4Weather({doc, rain, thunder}: {doc: Doc; rain: string; thunder: string}) {
  const storms = useMemo(() => stormBreaks(doc), [doc]);
  return <>
    <Audio src={rain} loop loopVolumeCurveBehavior="extend" volume={f => .55 * wetAt(doc, f)} />
    {storms.map(at => <Sequence key={at} from={at} durationInFrames={Math.min(4 * doc.fps, doc.durationInFrames - at)} layout="none"><Audio src={thunder} volume={.4} /></Sequence>)}
  </>;
}
