import React from 'react';
import {Composition} from 'remotion';
import {IdentityTest} from './IdentityTest';
import {ClipPlayer3, Clip3} from './ClipPlayer3';
import vote from '../data/vote-selling.clip.json';
import flood from '../data/flood-story.clip.json';

const clips = [vote, flood] as unknown as Clip3[];

export const Root = () => <>
  {clips.map(c => <Composition key={c.id} id={`M3-${c.id}`} component={ClipPlayer3} durationInFrames={c.durationInFrames} fps={c.fps} width={1080} height={1920} defaultProps={{clip: c}} />)}
  {['noa', 'sam', 'mia', 'alex'].map(c => <Composition key={c} id={`M3-identity-${c}`} component={IdentityTest} durationInFrames={1} fps={30} width={1600} height={1200} defaultProps={{character: c}} />)}
</>;
