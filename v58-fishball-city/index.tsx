import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Video} from './video.tsx';
import {buildTimeline} from '../v58-fishball/timeline.ts';
import type {Speech} from '../v58-fishball/timeline.ts';
import speech from '../v58-fishball/speech.json';

registerRoot(() => <Composition id="Fishball-City" component={Video} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{speech: speech as Speech}}
  calculateMetadata={({props}) => ({durationInFrames: Math.round(buildTimeline(props.speech).seconds * 30)})} />);
