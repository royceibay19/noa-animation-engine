// The whole balut video: which scene is on, the soft change between scenes, and the captions.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {buildTimeline} from './timeline.ts';
import type {Speech, SceneId, Timeline, Scene} from './timeline.ts';
import {captions} from './captions.ts';
import {Hook, Pateros, Pick, Nest, Watch, Problem, How, Dark, Reveal, Ending} from './scenes.tsx';
import type {P} from './scenes.tsx';

const SCENES: Record<SceneId, {World: (p: P) => React.ReactNode; grade: string}> = {
  hook: {World: Hook, grade: 'day'}, pateros: {World: Pateros, grade: 'day'}, pick: {World: Pick, grade: 'day'}, basket: {World: Nest, grade: 'evening'},
  watch: {World: Watch, grade: 'day'}, problem: {World: Problem, grade: 'night'}, how: {World: How, grade: 'evening'}, dark: {World: Dark, grade: 'night'},
  reveal: {World: Reveal, grade: 'night'}, ending: {World: Ending, grade: 'night'},
};
const FADE = .3;

function Shot({tl, s, now, width, height}: {tl: Timeline; s: Scene; now: number; width: number; height: number}) {
  const {World, grade} = SCENES[s.id];
  const p: P = {t: now - s.from, d: s.to - s.from, c: name => tl.cues[s.id][name] - s.from};
  return <Stage time={grade} blur={0} width={width} height={height}><World {...p} /></Stage>;
}

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), now = useCurrentFrame() / fps, k = width / 540;
  const tl = useMemo(() => buildTimeline(speech), [speech]);
  const list = useMemo(() => captions(speech.words), [speech]);
  const found = tl.scenes.findIndex(s => now < s.to), n = found < 0 ? tl.scenes.length - 1 : found, s = tl.scenes[n];
  const into = n ? Math.min(1, (now - s.from) / FADE) : 1;
  const said = list.find(c => now >= c.from && now < c.to);
  // each caption pops in
  const pop = said ? 1 + .18 * Math.max(0, 1 - (now - said.from) / .12) : 1;
  const layer = {position: 'absolute', left: 0, top: 0, width, height} as const;
  return <AbsoluteFill style={{background: '#000'}}>
    {/* the scene before stays underneath while the new one dissolves in over it */}
    {into < 1 && <div key={tl.scenes[n - 1].id} style={layer}><Shot tl={tl} s={tl.scenes[n - 1]} now={now} width={width} height={height} /></div>}
    <div key={s.id} style={{...layer, opacity: into, transform: `scale(${1 + (1 - into) * .08})`}}><Shot tl={tl} s={s} now={now} width={width} height={height} /></div>
    {said && <div style={{position: 'absolute', left: 14 * k, right: 14 * k, top: '72%', textAlign: 'center', transform: `scale(${pop})`, fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
      fontWeight: 900, fontSize: 42 * k, color: '#fff', WebkitTextStroke: `${9 * k}px #000`, paintOrder: 'stroke fill'}}>{said.text}</div>}
  </AbsoluteFill>;
}
