import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Hero} from './hero.tsx';
import {Video} from './video.tsx';
import {buildTimeline} from './timeline.ts';
import type {Speech} from './timeline.ts';
import {estimateSpeech} from './timeline.ts';

// Only used when no timing is passed in; make.mjs always passes the real one.
const STAND_IN = estimateSpeech('Bakit brown sugar ang ginagamit sa banana cue, at hindi puting asukal? Bago pa dumating ang mga Espanyol, nagtatanim na ng tubo ang mga Pilipino. Sa panahon ng mga Espanyol, lumaganap ang paggawa ng muscovado. Maging noong panahon ng mga Amerikano, tinatangkilik pa rin ito dahil mas mura. Ang brown sugar ay may molasses na nagbibigay ng mas malalim na kulay, lasa, at aroma. Hindi man tiyak kung sino ang unang gumawa ng banana cue, bawat kagat nito ay may dalang kasaysayan ng Pilipinas.');

registerRoot(() => <>
  <Composition id="BananaCue-Video" component={Video} width={540} height={960} fps={30} durationInFrames={30} defaultProps={{speech: STAND_IN as Speech}}
    calculateMetadata={({props}) => ({durationInFrames: Math.round(buildTimeline(props.speech).seconds * 30)})} />
  <Composition id="BananaCue-3D" component={Hero} width={540} height={960} fps={30} durationInFrames={120} />
</>);
