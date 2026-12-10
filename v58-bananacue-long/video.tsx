// The long Banana Cue video: the cooking lesson plus the best scenes of the short one.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {Captions} from '../v58-phase7/stick/Overlays';
import {captionChunks, captionAt} from '../v58-phase7/stick/captions.ts';
import {buildTimeline} from './timeline.ts';
import type {Speech, SceneId} from './timeline.ts';
import type {P} from '../v58-bananacue-stick/scenes.ts';
import {HookWorld, HookTop, SugarsWorld, SugarsTop} from '../v58-bananacue-stick/scene-kitchen.tsx';
import {FieldWorld, FieldTop, MuscovadoWorld, MuscovadoTop} from '../v58-bananacue-stick/scene-history.tsx';
import {StreetWorld} from '../v58-bananacue-stick/scene-street.tsx';
import {CookWorld, CookTop} from './scene-cook.tsx';
import {TodayTop, MysteryWorld, MysteryTop, AskWorld, AskTop} from './scene-end.tsx';

const SCENES: Record<SceneId, {World: React.FC<P>; Top: React.FC<P>; grade: string}> = {
  hook: {World: HookWorld, Top: HookTop, grade: 'day'},
  cook: {World: CookWorld, Top: CookTop, grade: 'sunny'},
  sugars: {World: SugarsWorld, Top: SugarsTop, grade: 'sunny'},
  field: {World: FieldWorld, Top: FieldTop, grade: 'sunny'},
  muscovado: {World: MuscovadoWorld, Top: MuscovadoTop, grade: 'day'},
  today: {World: StreetWorld, Top: TodayTop, grade: 'evening'},
  mystery: {World: MysteryWorld, Top: MysteryTop, grade: 'evening'},
  ask: {World: AskWorld, Top: AskTop, grade: 'sunny'},
};

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), frame = useCurrentFrame(), now = frame / fps;
  const tl = useMemo(() => buildTimeline(speech), [speech]);
  const chunks = useMemo(() => captionChunks(speech.words), [speech]);
  const found = tl.scenes.findIndex(s => now < s.to), n = found < 0 ? tl.scenes.length - 1 : found, s = tl.scenes[n], look = SCENES[s.id];
  const speaking = tl.words.some(w => now >= w.start && now < w.end);
  const p = {t: now - s.from, d: s.to - s.from, c: (cue: string) => tl.cues[s.id][cue] - s.from, talk: speaking ? .2 + .65 * Math.abs(Math.sin(now * 17)) : 0} as P;
  const into = n ? Math.max(0, 1 - p.t / .3) : 0, leaving = n < tl.scenes.length - 1 ? Math.max(0, 1 - (s.to - now) / .22) : 0, move = Math.max(into, leaving);
  const caption = captionAt(chunks, frame);
  return <AbsoluteFill style={{background: '#000'}}>
    <div style={{transform: `scale(${1 + move * .12}) rotate(${(leaving - into) * 2.5}deg)`}}>
      <Stage key={s.id} time={look.grade} blur={move * 26} width={width} height={height}><look.World {...p} /></Stage>
    </div>
    {move > 0 && <AbsoluteFill style={{opacity: move * .85, background: `conic-gradient(from ${now * 900}deg at 50% 45%, #7a3a06, #ffd36a, #a85a0c, #fff0c4, #7a3a06)`, mixBlendMode: 'screen'}} />}
    <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 960, transform: `scale(${width / 540})`, transformOrigin: '0 0'}}><look.Top {...p} /></div>
    {caption && <Captions caption={{...caption, size: caption.size * .88}} split={false} />}
  </AbsoluteFill>;
}
