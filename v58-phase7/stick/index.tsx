import React from 'react';
import {registerRoot, Composition, AbsoluteFill, Audio, staticFile, useCurrentFrame} from 'remotion';
import {StickScene} from './StickScene';
import {BarangayTour} from './BarangayTour';
import {Acted, SHOW} from './ActedView';
import {Narrated, STORY} from './NarratedView';
import {Thumbnail} from './Thumbnail';
import {ChoiceSahod, ChoiceKulang, ChoicePindot} from './ThumbnailChoices';
import {ThumbnailScene} from './ThumbnailScene';
import {TOUR_SECONDS} from './barangay.ts';
import type {Video} from './state.ts';

type Props = {video: Video; audio: string | null};
function Story({video, audio}: Props) {
  const frame = useCurrentFrame();
  return <AbsoluteFill><StickScene video={video} frame={frame} />{audio && <Audio src={staticFile(audio)} />}</AbsoluteFill>;
}
const EMPTY: Props = {audio: null, video: {frames: 30, scenes: [{say: '', place: 'home', time: 'day', action: 'idle', view: 'front', face: 'neutral', prop: null, camera: 'push-in', transition: 'cut', effects: [], card: null, split: null, from: 0, to: 30, words: []}]}};
registerRoot(() => <><Composition id="NOA-Stick" component={Story} width={540} height={960} fps={30} durationInFrames={30} defaultProps={EMPTY}
  calculateMetadata={({props}) => ({durationInFrames: props.video.frames})} />
  <Composition id="NOA-Barangay" component={BarangayTour} width={540} height={960} fps={30} durationInFrames={Math.round(TOUR_SECONDS * 30)} />
  <Composition id="NOA-Acted" component={Acted} width={540} height={960} fps={30} durationInFrames={Math.round(SHOW.seconds * 30)} />
  <Composition id="NOA-Kuwento" component={Narrated} width={540} height={960} fps={30} durationInFrames={Math.round(STORY.seconds * 30)} />
  <Composition id="NOA-Thumbnail-Scene" component={ThumbnailScene} width={540} height={960} fps={30} durationInFrames={1} />
  <Composition id="NOA-Thumbnail" component={Thumbnail} width={540} height={960} fps={30} durationInFrames={1} />
  <Composition id="NOA-Thumbnail-1" component={ChoiceSahod} width={540} height={960} fps={30} durationInFrames={1} />
  <Composition id="NOA-Thumbnail-2" component={ChoiceKulang} width={540} height={960} fps={30} durationInFrames={1} />
  <Composition id="NOA-Thumbnail-3" component={ChoicePindot} width={540} height={960} fps={30} durationInFrames={1} />
</>);
