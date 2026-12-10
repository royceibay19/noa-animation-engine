// Just the 3D banana cue on nothing, so it can be placed on any picture.
import React from 'react';
import {registerRoot, Composition, AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {BananaCue, Shine} from '../v58-bananacue/banana.tsx';

const Cutout = () => <AbsoluteFill>
  <ThreeCanvas width={1200} height={1200} camera={{position: [0, 0, 5], fov: 30}}>
    <Shine />
    <hemisphereLight args={['#fff2d8', '#7a4a1c', .75]} />
    <directionalLight position={[-3, 4, 4]} intensity={1.35} color="#fff0cf" />
    <group rotation={[.25, 0, .95]}><BananaCue scale={1.12} seed={5} /></group>
  </ThreeCanvas>
</AbsoluteFill>;

registerRoot(() => <Composition id="Banana" component={Cutout} width={1200} height={1200} fps={30} durationInFrames={1} />);
