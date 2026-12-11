import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Candle, Faces} from './sample.tsx';
import {Video} from './video.tsx';
import {buildTimeline} from './timeline.ts';
import type {Speech} from './timeline.ts';
import speech from './speech.json';

registerRoot(() => <>
  <Composition id="Balut-Video" component={Video} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{speech: speech as Speech}}
    calculateMetadata={({props}) => ({durationInFrames: Math.round(buildTimeline(props.speech).seconds * 30)})} />
  <Composition id="Candle" component={Candle} width={540} height={960} fps={30} durationInFrames={30} />
  <Composition id="Faces" component={Faces} width={540} height={960} fps={30} durationInFrames={30} />
</>);
