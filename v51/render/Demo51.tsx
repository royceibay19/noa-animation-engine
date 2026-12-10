// V5.1 labeled camera demo: one segment per camera family, each a whole shot of an existing approved, staged story
// rendered with the V5.1 camera engine (same StoryScene / camera math as production). Label + live camera readout.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {StoryScene} from './Scene51';
import type {Story} from './Scene51';
import type {CamMove, Correction} from '../rig/camera51.ts';

export type DemoSegment = {n: number; family: string; title: string; note: string; shot: string; srcFrom: number; srcTo: number; move: CamMove; corr: Correction; qc: string};
export type DemoItem = {id: string; story: Story; segments: DemoSegment[]; total: number; music: string | null};
export const SEG_GAP = 0;

export function Demo51({story, segments, music}: DemoItem) {
  const f = useCurrentFrame();
  let start = 0, seg = segments[0];
  for (const s of segments) {const len = s.srcTo - s.srcFrom; if (f < start + len) {seg = s; break;} start += len; seg = s;}
  const local = f - start, src = Math.min(seg.srcTo - 1, seg.srcFrom + local);
  const st = {...story, camera51: {...(story.camera51 ?? {}), [seg.shot]: seg.move}};
  const inK = interpolate(local, [0, 6], [0, 1], {extrapolateRight: 'clamp'});
  return <AbsoluteFill style={{background: '#000'}}>
    <StoryScene story={st as Story} frame={src} overlays={false} corr={seg.corr} />
    <div style={{position: 'absolute', top: 70, left: 50, right: 50, opacity: inK}}>
      <div style={{display: 'inline-block', background: '#111d', color: '#ffe45b', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 74, padding: '14px 30px', borderLeft: '14px solid #ffe45b'}}>{seg.n}/8 {seg.title}</div>
      <div style={{marginTop: 14, color: '#fff', fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: 36, textShadow: '0 2px 8px #000', maxWidth: 940}}>{seg.note}</div>
    </div>
    <div style={{position: 'absolute', bottom: 90, left: 50, right: 50, color: '#fff', fontFamily: 'Consolas, monospace', fontSize: 30, textShadow: '0 2px 6px #000', background: '#0008', padding: '10px 18px', borderRadius: 10}}>
      {seg.family} @ {seg.move.intensity} · dir {seg.move.dir} · shot {seg.shot} · {((seg.srcTo - seg.srcFrom) / 30).toFixed(1)} s · QC: {seg.qc}
    </div>
    {music && <Sequence from={0}><Audio src={staticFile(music)} loop volume={.25} /></Sequence>}
  </AbsoluteFill>;
}
