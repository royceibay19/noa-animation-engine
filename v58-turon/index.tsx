import React from 'react';
import {registerRoot, Composition, useCurrentFrame} from 'remotion';
import {Stage} from '../v58-phase7/stick/StickScene';
import {StallScene, WrapScene, PlateScene} from './scenes.tsx';

const view = (Scene: (p: {t: number}) => React.ReactNode) => () => {
  const t = useCurrentFrame() / 30;
  return <Stage time="sunny" blur={0} width={540} height={960}><Scene t={t} /></Stage>;
};

registerRoot(() => <>
  <Composition id="Stall" component={view(StallScene)} width={540} height={960} fps={30} durationInFrames={150} />
  <Composition id="Wrap" component={view(WrapScene)} width={540} height={960} fps={30} durationInFrames={150} />
  <Composition id="Plate" component={view(PlateScene)} width={540} height={960} fps={30} durationInFrames={150} />
</>);
