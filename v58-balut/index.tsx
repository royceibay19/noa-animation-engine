import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Candle, Faces} from './sample.tsx';

registerRoot(() => <>
  <Composition id="Candle" component={Candle} width={540} height={960} fps={30} durationInFrames={30} />
  <Composition id="Faces" component={Faces} width={540} height={960} fps={30} durationInFrames={30} />
</>);
