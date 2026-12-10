import React from 'react';
import {registerRoot, Composition, AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {StickScene} from './StickScene';
import type {Video} from './state.ts';

type Props = {video: Video; audio: string | null};
function Story({video, audio}: Props) {
  const frame = useCurrentFrame();
  return <AbsoluteFill><StickScene video={video} frame={frame} />{audio && <Audio src={staticFile(audio)} />}</AbsoluteFill>;
}
const EMPTY: Props = {audio: null, video: {frames: 30, scenes: [{say: '', place: 'home', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, from: 0, to: 30, words: []}]}};
registerRoot(() => <Composition id="NOA-Stick" component={Story} width={540} height={960} fps={30} durationInFrames={30} defaultProps={EMPTY}
  calculateMetadata={({props}) => ({durationInFrames: props.video.frames})} />);
