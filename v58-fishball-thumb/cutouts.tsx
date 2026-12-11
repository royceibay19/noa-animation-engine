// The ingredients of the fish ball thumbnails: three big sticks of fish balls on a banana leaf (on nothing),
// the older Aling Nena, her son Boyet, and her store.
import React from 'react';
import {registerRoot, Composition, AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Stage, Camera} from '../v58-phase7/stick/StickScene';
import {Shine} from '../v58-bananacue/banana.tsx';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {Day} from '../v58-turon/scenes.tsx';
import {nenaSvg} from '../v58-turon/nena.tsx';
import {boyetSvg} from '../v58-fishball/boyet.tsx';
import {BallStick, BananaLeaf} from '../v58-fishball/fishball.tsx';

const Food = () => <AbsoluteFill>
  <ThreeCanvas width={1200} height={1200} camera={{position: [0, 3.5, 3.3], fov: 31}} onCreated={({camera}) => camera.lookAt(0, .05, 0)}>
    <Shine />
    <hemisphereLight args={['#fff6e6', '#6a4a2a', .25]} />
    <directionalLight position={[-2.5, 4.5, 2]} intensity={.7} color="#fff1d6" />
    <BananaLeaf at={[0, -.08, .05]} turn={-.8} width={2.7} depth={1.65} />
    {[0, 1, 2].map(i => <BallStick key={i} at={[-.3 + i * .22, .17 + i * .01, -.38 + i * .38]} turn={.75} scale={2.9} seed={i} glow={0} />)}
  </ThreeCanvas>
</AbsoluteFill>;

const Drawing = ({svg}: {svg: string}) => <div dangerouslySetInnerHTML={{__html: svg.replace('<svg ', '<svg width="800" height="1200" ')}} />;
const Nena = () => <Drawing svg={nenaSvg(poseFor('show', 'front', 1, .22))} />;
const Boyet = () => <Drawing svg={boyetSvg(poseFor('wave', 'front', 1, .22))} />;

const Store = ({wide}: {wide: boolean}) => <Stage time="sunny" blur={0} width={wide ? 640 : 540} height={wide ? 360 : 960}>
  <Camera pos={wide ? [0, 2.3, 4.4] : [0, 2.5, 5.2]} look={wide ? [0, 1.9, 0] : [0, 1.5, 0]} fov={38} />
  <Day t={1} />
</Stage>;

registerRoot(() => <>
  <Composition id="Food" component={Food} width={1200} height={1200} fps={30} durationInFrames={1} />
  <Composition id="Nena" component={Nena} width={800} height={1200} fps={30} durationInFrames={1} />
  <Composition id="Boyet" component={Boyet} width={800} height={1200} fps={30} durationInFrames={1} />
  <Composition id="StoreTall" component={Store} width={540} height={960} fps={30} durationInFrames={1} defaultProps={{wide: false}} />
  <Composition id="StoreWide" component={Store} width={640} height={360} fps={30} durationInFrames={1} defaultProps={{wide: true}} />
</>);
