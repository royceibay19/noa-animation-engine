// The three ingredients of the turon thumbnails: the turon on its banana leaf (on nothing),
// the older Aling Nena from the video, and her store.
import React from 'react';
import {registerRoot, Composition, AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Stage, Camera} from '../v58-phase7/stick/StickScene';
import {Shine} from '../v58-bananacue/banana.tsx';
import {poseFor} from '../v58-phase7/stick/acting.ts';
import {TuronPlate} from '../v58-turon/turon.tsx';
import {Day} from '../v58-turon/scenes.tsx';
import {nenaSvg} from '../v58-turon/nena.tsx';

const Plate = () => <AbsoluteFill>
  <ThreeCanvas width={1200} height={1200} camera={{position: [0, 3.6, 3.9], fov: 30}} onCreated={({camera}) => camera.lookAt(0, .1, 0)}>
    <Shine />
    <hemisphereLight args={['#fff6e6', '#8a5a2a', .55]} />
    <directionalLight position={[-2.5, 4.5, 2]} intensity={1} color="#fff1d6" />
    <TuronPlate at={[0, 0, 0]} turn={-.28} scale={1.05} />
  </ThreeCanvas>
</AbsoluteFill>;

const Nena = () => <div dangerouslySetInnerHTML={{__html: nenaSvg(poseFor('show', 'front', 1, .22)).replace('<svg ', '<svg width="800" height="1200" ')}} />;

const Store = ({wide}: {wide: boolean}) => <Stage time="sunny" blur={0} width={wide ? 640 : 540} height={wide ? 360 : 960}>
  <Camera pos={wide ? [0, 2.3, 4.4] : [0, 2.5, 5.2]} look={wide ? [0, 1.9, 0] : [0, 1.5, 0]} fov={38} />
  <Day t={1} />
</Stage>;

registerRoot(() => <>
  <Composition id="Turon" component={Plate} width={1200} height={1200} fps={30} durationInFrames={1} />
  <Composition id="Nena" component={Nena} width={800} height={1200} fps={30} durationInFrames={1} />
  <Composition id="StoreTall" component={Store} width={540} height={960} fps={30} durationInFrames={1} defaultProps={{wide: false}} />
  <Composition id="StoreWide" component={Store} width={640} height={360} fps={30} durationInFrames={1} defaultProps={{wide: true}} />
</>);
