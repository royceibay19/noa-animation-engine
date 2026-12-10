// The two ingredients of the thumbnails: the 3D banana cue on nothing, and Aling Nena's store from the barangay.
import React from 'react';
import {registerRoot, Composition, AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {BananaCue, Shine} from '../v58-bananacue/banana.tsx';
import {Stage, Camera, Light, Sky} from '../v58-phase7/stick/StickScene';
import {Barangay} from '../v58-phase7/stick/BarangaySet';
import {SPOTS, PEOPLE_IN} from '../v58-phase7/stick/barangay.ts';

const HIDE = Object.values(PEOPLE_IN).flat().map(r => r.who);
/** The camera is placed so the store's name sits near the top, clear of the big words. */
const Store = ({wide}: {wide: boolean}) => <Stage time="sunny" blur={0} width={wide ? 640 : 540} height={wide ? 360 : 960}>
  <Camera pos={wide ? [0, 1.7, 3.9] : [0, 1.8, 6.3]} look={wide ? [0, 1.05, -1.7] : [0, .75, -1.7]} fov={38} />
  <Sky color="#8FD3FF" /><Light time="sunny" x={0} z={0} />
  <group position={[-SPOTS.store.x, 0, 0]}><Barangay t={1} camX={SPOTS.store.x} hide={HIDE} /></group>
</Stage>;

const Cutout = () => <AbsoluteFill>
  <ThreeCanvas width={1200} height={1200} camera={{position: [0, 0, 5], fov: 30}}>
    <Shine />
    <hemisphereLight args={['#fff2d8', '#7a4a1c', .75]} />
    <directionalLight position={[-3, 4, 4]} intensity={1.35} color="#fff0cf" />
    <group rotation={[.25, 0, .95]}><BananaCue scale={1.12} seed={5} /></group>
  </ThreeCanvas>
</AbsoluteFill>;

registerRoot(() => <>
  <Composition id="Banana" component={Cutout} width={1200} height={1200} fps={30} durationInFrames={1} />
  <Composition id="StoreTall" component={Store} width={540} height={960} fps={30} durationInFrames={1} defaultProps={{wide: false}} />
  <Composition id="StoreWide" component={Store} width={640} height={360} fps={30} durationInFrames={1} defaultProps={{wide: true}} />
</>);
