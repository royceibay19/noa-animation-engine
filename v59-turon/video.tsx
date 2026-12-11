// The whole turon video: which scene is on, the changes between scenes, flashes and captions.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {captions} from '../v58-balut/captions.ts';
import {isKey, keyTimes} from './keywords.ts';
import {buildTimeline} from './timeline.ts';
import type {Speech, SceneId, Timeline, Scene} from './timeline.ts';
import {Hook, Meet, SliceIt, Sugar, Wrap, Fry, Name, Lumpiang, Names, Today, Mystery, Ask} from './scenes.tsx';
import type {P} from '../v59-heist/kit.tsx';

const SCENES: Record<SceneId, {World: (p: P) => React.ReactNode; grade: string}> = {
  hook: {World: Hook, grade: 'sunny'}, meet: {World: Meet, grade: 'sunny'}, slice: {World: SliceIt, grade: 'day'}, sugar: {World: Sugar, grade: 'day'},
  wrap: {World: Wrap, grade: 'day'}, fry: {World: Fry, grade: 'evening'}, name: {World: Name, grade: 'evening'}, lumpia: {World: Lumpiang, grade: 'evening'},
  names: {World: Names, grade: 'sunny'}, today: {World: Today, grade: 'sunny'}, mystery: {World: Mystery, grade: 'night'}, ask: {World: Ask, grade: 'evening'},
};
const FADE = .33;
const HARD: SceneId[] = ['mystery'];   // the one hard cut: the lights go out

function Shot({tl, s, now, say, width, height}: {tl: Timeline; s: Scene; now: number; say: number; width: number; height: number}) {
  const {World, grade} = SCENES[s.id];
  const p: P = {t: now - s.from, d: s.to - s.from, c: name => tl.cues[s.id][name] - s.from, say};
  return <Stage time={grade} blur={0} width={width} height={height}><World {...p} /></Stage>;
}

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), now = useCurrentFrame() / fps, k = width / 540;
  const tl = useMemo(() => buildTimeline(speech), [speech]);
  const list = useMemo(() => captions(speech.words), [speech]);
  const accents = useMemo(() => keyTimes(speech.words), [speech]);
  const hit = accents.find(at => now >= at && now < at + .35);
  // a small punch-in on each key word
  const punch = hit === undefined ? 1 : 1 + .045 * Math.sin(Math.min(1, (now - hit) / .08) * Math.PI / 2) * (1 - (now - hit) / .35);
  const found = tl.scenes.findIndex(s => now < s.to), n = found < 0 ? tl.scenes.length - 1 : found, s = tl.scenes[n];
  const into = n && !HARD.includes(s.id) ? Math.min(1, (now - s.from) / FADE) : 1;
  const word = speech.words.find(w => now >= w.start && now < w.end);
  const say = word ? .25 + .75 * Math.abs(Math.sin((now - word.start) * 17)) : 0;
  const said = list.find(c => now >= c.from && now < c.to);
  const pop = said ? 1 + .16 * Math.max(0, 1 - (now - said.from) / .12) : 1;
  // a quick flash of colour on the three biggest hits
  const hits: [number, string][] = [[tl.cues.hook.spanish, '#fff'], [tl.cues.fry.ingat, '#ff6a0a'], [tl.cues.mystery.walang, '#fff']];
  const flash = hits.find(([at]) => now >= at && now < at + .22);
  const layer = {position: 'absolute', left: 0, top: 0, width, height} as const;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <AbsoluteFill style={{transform: `scale(${punch})`}}>
    {/* the scene before stays underneath while the new one dissolves in over it */}
    {into < 1 && <div key={tl.scenes[n - 1].id} style={layer}><Shot tl={tl} s={tl.scenes[n - 1]} now={now} say={say} width={width} height={height} /></div>}
    <div key={s.id} style={{...layer, opacity: into, transform: `scale(${1 + (1 - into) * .08})`}}><Shot tl={tl} s={s} now={now} say={say} width={width} height={height} /></div>
    </AbsoluteFill>
    {flash && <AbsoluteFill style={{background: flash[1], opacity: .7 * (1 - (now - flash[0]) / .22)}} />}
    {said && <div style={{position: 'absolute', left: 14 * k, right: 14 * k, top: '71%', textAlign: 'center', transform: `scale(${pop})`, fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
      fontWeight: 900, fontSize: 40 * k, color: '#fff', WebkitTextStroke: `${9 * k}px #000`, paintOrder: 'stroke fill'}}>{said.text.replace(/"/g, '').split(' ').map((w, i) => <span key={i} style={{color: isKey(w) ? '#FFD92E' : '#fff'}}>{i ? ' ' : ''}{w}</span>)}</div>}
  </AbsoluteFill>;
}
