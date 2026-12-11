import React from 'react';
import {registerRoot, Composition, AbsoluteFill, useCurrentFrame} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {StallScene, StallArms, WrapScene, WrapArms, PlateScene} from './scenes.tsx';
import {Video} from './video.tsx';
import {buildTimeline} from './timeline.ts';
import type {Speech} from './timeline.ts';
import speech from './speech.json';

type Part = (p: {t: number}) => React.ReactNode;
const view = (Scene: Part, Arms?: Part) => () => {
  const t = useCurrentFrame() / 30;
  return <AbsoluteFill>
    <Stage time="sunny" blur={0} width={540} height={960}><Scene t={t} /></Stage>
    {Arms && <svg width={540} height={960} viewBox="0 0 540 960" style={{position: 'absolute', left: 0, top: 0}}><Arms t={t} /></svg>}
  </AbsoluteFill>;
};

registerRoot(() => <>
  <Composition id="Turon-Video" component={Video} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{speech: speech as Speech}}
    calculateMetadata={({props}) => ({durationInFrames: Math.round(buildTimeline(props.speech).seconds * 30)})} />
  <Composition id="Stall" component={view(StallScene, StallArms)} width={540} height={960} fps={30} durationInFrames={150} />
  <Composition id="Wrap" component={view(WrapScene, WrapArms)} width={540} height={960} fps={30} durationInFrames={150} />
  <Composition id="Plate" component={view(PlateScene)} width={540} height={960} fps={30} durationInFrames={150} />
</>);
