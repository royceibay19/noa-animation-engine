import React from 'react';
import {registerRoot, Composition} from 'remotion';
import Clip, {seconds} from '@video/clip.tsx';

registerRoot(() => <Composition id="Video" component={Clip} width={540} height={960} fps={30} durationInFrames={Math.round(seconds * 30)} defaultProps={{}} />);
