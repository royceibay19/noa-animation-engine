import { Audio, Sequence, staticFile } from 'remotion';
// FLOOD_ENV_AUDIO

import React from 'react';

import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';

import { Environment } from '../Environment';
import { LightingSystem } from '../LightingSystem';
import { NoaHybrid } from '../characters/noa/NoaHybrid';

const environments = [
  'bedroom',
  'livingroom',
  'classroom', 'flood'];

function PreviewCamera({
  progress,
}: {
  progress: number;
}) {

  const { camera } = useThree();

  const angle = Math.sin(progress * Math.PI * 2) * .14;

  camera.position.set(
    Math.sin(angle) * 7,
    2.05,
    Math.cos(angle) * 7
  );

  camera.lookAt(0, 1.25, -.5);
  camera.updateMatrixWorld();

  return null;
}

export function EnvironmentPreview() {

  const frame = useCurrentFrame();

  const { fps, width, height } = useVideoConfig();

  const sceneLength = fps * 6;

  const index = Math.min(
    environments.length - 1,
    Math.floor(frame / sceneLength)
  );

  const localFrame = frame % sceneLength;

  const environment = environments[index];
  const floodRain = localFrame < sceneLength * 0.5;

  return (
    <AbsoluteFill>
      {environment === 'flood' && <Sequence from={index * sceneLength} durationInFrames={sceneLength}><Audio src={staticFile('rain.mp3')} loop volume={f => f < sceneLength / 2 ? 0.55 : 0}/></Sequence>}
      {environment === 'flood' && <Sequence from={index * sceneLength + Math.round(fps * 0.5)} durationInFrames={Math.round(fps * 2)}><Audio src={staticFile('thunder.mp3')} volume={0.4}/></Sequence>}

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{
          fov: 43,
          near: .1,
          far: 100,
        }}
      >

        <PreviewCamera
          progress={localFrame / sceneLength}
        />

        <LightingSystem
          lighting={
            environment === 'flood' ? (floodRain ? 'storm' : 'hopeful') : environment === 'bedroom' ? 'cool' : 'warm'
          }
          frame={localFrame}
          fps={fps}
        />

        <Environment name={environment} frame={frame} fps={fps} rain={floodRain} rainIntensity={floodRain ? 1 : 0} />

        <NoaHybrid
          frame={localFrame}
          fps={fps}
          emotion="happy"
          motion="idle"
          speakingEnabled={true}
        />

      </ThreeCanvas>

      <div style={{
        position: 'absolute',
        top: 100,
        left: 0,
        right: 0,
        textAlign: 'center',
        fontFamily: 'Arial',
        fontWeight: 900,
        fontSize: 65,
        color: '#FFFFFF',
        textShadow: '0 3px 8px #000',
      }}>
        {environment.toUpperCase()}
      </div>

    </AbsoluteFill>
  );
}
