import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Cinema} from './cinema.tsx';
import {sizeOf} from './format.ts';
import type {Doc} from './format.ts';
import type {Word} from '../lib/word.ts';

registerRoot(() => <Composition id="Video" component={Cinema} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{doc: null as unknown as Doc, words: [] as Word[]}}
  calculateMetadata={({props}) => {const [width, height] = sizeOf(props.doc); return {durationInFrames: props.doc.durationInFrames, width, height};}} />);
