import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Video} from './video.tsx';
import {buildTimeline} from './timeline.ts';
import type {Speech} from '../lib/word.ts';
import {story} from '@video/story.ts';

registerRoot(() => <Composition id="Video" component={Video} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{speech: {duration: 1, words: []} as Speech}}
  calculateMetadata={({props}) => ({durationInFrames: Math.round(buildTimeline(story, props.speech).seconds * 30)})} />);
