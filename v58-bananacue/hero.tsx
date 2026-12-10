// The banana cue on its own, arranged like the reference photo, slowly turning.
import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {ACESFilmicToneMapping} from 'three';
import {Camera} from '../v58-phase7/stick/StickScene';
import {BananaCue, Board, Shine} from './banana.tsx';

export function Hero() {
  const {width, height, fps} = useVideoConfig(), t = useCurrentFrame() / fps;
  const a = Math.sin(t * Math.PI / 2) * .35;
  return <AbsoluteFill style={{background: 'linear-gradient(160deg, #FFD083 0%, #F9BE63 100%)'}}>
    <ThreeCanvas width={width} height={height} shadows camera={{fov: 30, near: .1, far: 60}} gl={{toneMapping: ACESFilmicToneMapping, toneMappingExposure: .95}}>
      <Camera pos={[Math.sin(a) * 6.5, 6.3, Math.cos(a) * 6.5]} look={[0, 0, 0]} fov={30} />
      <Shine />
      <ambientLight intensity={.08} />
      <directionalLight position={[-3, 6, 2]} intensity={1.7} color="#ffe6bd" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-bias={-.0005} />
      <directionalLight position={[4, 2.5, -2]} intensity={.5} color="#ff9a45" />
      <mesh position={[0, -.2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[30, 30]} /><shadowMaterial opacity={.22} /></mesh>
      <group rotation={[0, -.55, 0]}>
        <Board at={[0, -.1, 0]} width={2.8} depth={2.6} />
        {/* packed side by side, one resting on top, like the photo */}
        <BananaCue at={[-.12, .17, -.74]} turn={[0, .05, 0]} scale={.92} seed={1} />
        <BananaCue at={[.14, .17, -.26]} turn={[0, -.03, 0]} scale={.94} seed={3} />
        <BananaCue at={[-.1, .17, .24]} turn={[0, .04, 0]} scale={.93} seed={5} />
        <BananaCue at={[.1, .17, .73]} turn={[0, -.05, 0]} scale={.95} seed={2} />
        <BananaCue at={[-.02, .49, -.5]} turn={[.2, .12, 0]} scale={.9} seed={4} />
      </group>
    </ThreeCanvas>
  </AbsoluteFill>;
}
