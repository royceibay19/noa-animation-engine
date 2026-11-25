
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
  'classroom',
];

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

  return (
    <AbsoluteFill>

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
            environment === 'bedroom'
              ? 'cool'
              : 'warm'
          }
          frame={localFrame}
          fps={fps}
        />

        <Environment name={environment} />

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
