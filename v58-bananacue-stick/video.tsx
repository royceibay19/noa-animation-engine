// The whole video: picks the scene for this moment, adds the transition, the words on top and the subtitles.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {Captions} from '../v58-phase7/stick/Overlays';
import {captionChunks, captionAt} from '../v58-phase7/stick/captions.ts';
import {buildTimeline} from '../v58-bananacue/timeline.ts';
import type {Speech, SceneId} from '../v58-bananacue/timeline.ts';
import type {P} from './scenes.ts';
import {HookWorld, HookTop, SugarsWorld, SugarsTop} from './scene-kitchen.tsx';
import {FieldWorld, FieldTop, MuscovadoWorld, MuscovadoTop, AmericanWorld, AmericanTop} from './scene-history.tsx';
import {StreetWorld, StreetTop} from './scene-street.tsx';

const SCENES: Record<SceneId, {World: React.FC<P>; Top: React.FC<P>; grade: string; film?: string}> = {
  hook: {World: HookWorld, Top: HookTop, grade: 'day'},
  field: {World: FieldWorld, Top: FieldTop, grade: 'sunny'},
  muscovado: {World: MuscovadoWorld, Top: MuscovadoTop, grade: 'day'},
  american: {World: AmericanWorld, Top: AmericanTop, grade: 'day', film: 'sepia(.6) contrast(1.05)'},
  sugars: {World: SugarsWorld, Top: SugarsTop, grade: 'sunny'},
  street: {World: StreetWorld, Top: StreetTop, grade: 'evening'},
};

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), frame = useCurrentFrame(), now = frame / fps;
  const tl = useMemo(() => buildTimeline(speech), [speech]);
  const chunks = useMemo(() => captionChunks(speech.words), [speech]);
  const n = Math.max(0, tl.scenes.findIndex(s => now < s.to)), s = tl.scenes[n], look = SCENES[s.id];
  const speaking = tl.words.some(w => now >= w.start && now < w.end);
  const p: P = {t: now - s.from, d: s.to - s.from, c: cue => tl.cue[cue] - s.from, talk: speaking ? .2 + .65 * Math.abs(Math.sin(now * 17)) : 0};
  // a quick blurred swirl of sugar-gold carries us from one time to the next
  const into = n ? Math.max(0, 1 - p.t / .3) : 0, leaving = n < tl.scenes.length - 1 ? Math.max(0, 1 - (s.to - now) / .22) : 0, move = Math.max(into, leaving);
  const caption = captionAt(chunks, frame);
  return <AbsoluteFill style={{background: '#000'}}>
    <div style={{filter: look.film, transform: `scale(${1 + move * .12}) rotate(${(leaving - into) * 2.5}deg)`}}>
      <Stage key={s.id} time={look.grade} blur={move * 26} width={width} height={height}><look.World {...p} /></Stage>
    </div>
    {move > 0 && <AbsoluteFill style={{opacity: move * .85, background: `conic-gradient(from ${now * 900}deg at 50% 45%, #7a3a06, #ffd36a, #a85a0c, #fff0c4, #7a3a06)`, mixBlendMode: 'screen'}} />}
    <div style={{position: 'absolute', left: 0, top: 0, width: 540, height: 960, transform: `scale(${width / 540})`, transformOrigin: '0 0'}}><look.Top {...p} /></div>
    {caption && <Captions caption={{...caption, size: caption.size * .88}} split={false} />}
  </AbsoluteFill>;
}
