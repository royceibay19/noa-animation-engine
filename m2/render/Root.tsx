import React from 'react';
import {Composition} from 'remotion';
import {ClipPlayer, Clip} from './ClipPlayer';
import vote from '../data/vote-selling.clip.json';
import flood from '../data/flood-story.clip.json';

const clips = [vote, flood] as unknown as Clip[];

export const Root = () => <>{clips.map(c => (
  <Composition key={c.id} id={`M2-${c.id}`} component={ClipPlayer} durationInFrames={c.durationInFrames} fps={c.fps} width={1080} height={1920} defaultProps={{clip: c}} />
))}</>;
