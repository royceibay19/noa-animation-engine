import React from 'react';
import {registerRoot, Composition} from 'remotion';
import Thumb from '@video/thumb.tsx';

registerRoot(() => <Composition id="Video" component={Thumb} width={540} height={960} fps={30} durationInFrames={1} defaultProps={{platform: 'facebook'}} />);
