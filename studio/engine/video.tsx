// A whole video: which scene is on, the changes between scenes, flashes and captions.
import React, {useMemo} from 'react';
import {AbsoluteFill, getInputProps, useCurrentFrame, useVideoConfig} from 'remotion';
import {Stage} from '../parts/stage.tsx';
import {captions} from '../lib/captions.ts';
import {isKey, keyTimes} from './keywords.ts';
import {buildTimeline} from './timeline.ts';
import type {Speech} from '../lib/word.ts';
import type {Scene, Timeline} from './types.ts';
import type {P} from '../parts/kit.tsx';
import {story} from '@video/story.ts';
import * as made from '@video/scenes.tsx';

const FADE = .33;
function Shot({tl, s, now, say, width, height}: {tl: Timeline; s: Scene; now: number; say: number; width: number; height: number}) {
  const World = made.WORLDS[s.id], {grade} = story.scenes.find(d => d.id === s.id)!;
  const p: P = {t: now - s.from, d: s.to - s.from, c: name => tl.cues[s.id][name] - s.from, say};
  return <Stage time={grade} blur={0} width={width} height={height}><World {...p} /></Stage>;
}

export function Video({speech}: {speech: Speech}) {
  const {width, height, fps} = useVideoConfig(), now = useCurrentFrame() / fps, k = width / 540;
  // a video with pre-rendered 3D plates can show one of them bare (no captions or titles), for checking the picture
  const {plate} = getInputProps() as {plate?: string}, Plate = (made as {PlateShot?: React.ComponentType<{id: string; now?: number; words?: Speech['words']}>}).PlateShot;
  const tl = useMemo(() => buildTimeline(story, speech), [speech]);
  const list = useMemo(() => captions(speech.words), [speech]);
  const accents = useMemo(() => keyTimes(story, speech.words), [speech]);
  const hit = accents.find(at => now >= at && now < at + .35);
  // a small punch-in on each key word
  const punch = story.calm || hit === undefined ? 1 : 1 + .045 * Math.sin(Math.min(1, (now - hit) / .08) * Math.PI / 2) * (1 - (now - hit) / .35);
  const found = tl.scenes.findIndex(s => now < s.to), n = found < 0 ? tl.scenes.length - 1 : found, s = tl.scenes[n];
  const into = n && !story.scenes[n].hard ? Math.min(1, (now - s.from) / FADE) : 1;
  const word = speech.words.find(w => now >= w.start && now < w.end);
  const say = word ? .25 + .75 * Math.abs(Math.sin((now - word.start) * 17)) : 0;
  const said = list.find(c => now >= c.from && now < c.to);
  const pop = said ? 1 + .16 * Math.max(0, 1 - (now - said.from) / .12) : 1;
  // a quick flash of colour on the biggest hits
  const flash = story.scenes.filter(d => d.flash).map(d => [tl.cues[d.id][d.flash![0]], d.flash![1]] as [number, string]).find(([at]) => now >= at && now < at + .22);
  const layer = {position: 'absolute', left: 0, top: 0, width, height} as const;
  const caption = said && <div style={{position: 'absolute', left: 14 * k, right: 14 * k, top: '71%', textAlign: 'center', transform: `scale(${pop})`, fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif",
    fontWeight: 900, fontSize: 40 * k, color: '#fff', WebkitTextStroke: `${9 * k}px #000`, paintOrder: 'stroke fill'}}>{said.text.replace(/"/g, '').split(' ').map((w, i) => <span key={i} style={{color: isKey(story, w) ? '#FFD92E' : '#fff'}}>{i ? ' ' : ''}{w}</span>)}</div>;
  // 'clip' is the animated shots with captions; any other plate id is that one picture, bare
  if (plate && Plate) return plate === 'clip' ? <AbsoluteFill><Plate id="clip" now={now} words={speech.words} />{caption}</AbsoluteFill> : <Plate id={plate} />;
  // a video that films itself (pre-rendered 3D plates) replaces the engine's scenes; captions stay the same
  const Film = (made as {Film?: React.ComponentType<{now: number; words: Speech['words']}>}).Film;
  if (Film) return <AbsoluteFill><Film now={now} words={speech.words} />{caption}</AbsoluteFill>;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <AbsoluteFill style={{transform: `scale(${punch})`}}>
    {/* the scene before stays underneath while the new one dissolves in over it */}
    {into < 1 && <div key={tl.scenes[n - 1].id} style={layer}><Shot tl={tl} s={tl.scenes[n - 1]} now={now} say={say} width={width} height={height} /></div>}
    <div key={s.id} style={{...layer, opacity: into, transform: `scale(${story.calm ? 1 : 1 + (1 - into) * .08})`}}><Shot tl={tl} s={s} now={now} say={say} width={width} height={height} /></div>
    </AbsoluteFill>
    {flash && <AbsoluteFill style={{background: flash[1], opacity: .7 * (1 - (now - flash[0]) / .22)}} />}
    {caption}
  </AbsoluteFill>;
}
