
import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';

import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';

import { Environment } from './Environment';
import { CharacterSystem } from './CharacterSystem';
import { LightingSystem } from './LightingSystem';
import { AudioEngine } from './AudioEngine';
import { SceneTransition } from './SceneTransition';

import {
  getStoryDirection,
  storyAudio
} from './StoryDirector';

import { SceneDressing } from './environments/procedural/SceneDressing';
import { MindDetails } from './environments/procedural/MindDetails';

import speech from './speech.json';

type CameraSettings = {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
};

function Camera({
  settings
}: {
  settings: CameraSettings;
}) {

  const { camera } = useThree();

  camera.position.set(
    settings.x,
    settings.y,
    settings.z
  );

  camera.lookAt(
    settings.lookX,
    settings.lookY,
    settings.lookZ
  );

  camera.updateMatrixWorld();

  return null;
}

export function Episode() {

  const frame = useCurrentFrame();

  const {
    fps,
    width,
    height
  } = useVideoConfig();

  const direction = getStoryDirection(
    frame,
    fps
  );

  const time = frame / fps;

  const speechWords = speech.words as {
    text: string;
    start: number;
    end: number;
  }[];

  const activeWord = speechWords.findIndex(
    word =>
      time >= word.start &&
      time < word.end
  );

  const groupStart =
    Math.floor(activeWord / 3) * 3;

  const caption =
    activeWord >= 0
      ? speechWords
          .slice(groupStart, groupStart + 3)
          .map(word => word.text)
          .join(' ')
          .toUpperCase()
      : '';

  return (

    <AbsoluteFill
      style={{
        backgroundColor: '#202332'
      }}
    >

      <AudioEngine {...storyAudio} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{
          fov: 43,
          near: 0.1,
          far: 100
        }}
      >

        <Camera
          settings={direction.camera}
        />

        <LightingSystem
          lighting={direction.lighting}
          emotion={direction.emotion}
          frame={direction.localFrame}
          fps={fps}
        />

        {/* MAIN 3D ENVIRONMENT */}

        <Environment
          name={direction.environment}
        />

        {/* DETAILED ENVIRONMENT DECORATION */}

        <SceneDressing
          environment={direction.environment}
          seed={12345 + direction.sceneIndex}
        />

        {/* CONTEXT-AWARE MIND ENVIRONMENT */}

        {direction.environment === 'mind' && (
          <MindDetails
            caption={direction.caption}
            frame={direction.localFrame}
            fps={fps}
          />
        )}

        {/* ORIGINAL 2D CHARACTER SYSTEM */}

        <CharacterSystem
          frame={direction.localFrame}
          globalFrame={frame}
          fps={fps}
          emotion={direction.emotion}
          motion={direction.motion}
          prop={direction.prop}
          companion={direction.companion}
          companionId={direction.companionId}
          companionColor={direction.companionColor}
          supportingCharacters={
            direction.supportingCharacters
          }
        />

      </ThreeCanvas>

      {/* SYNCHRONIZED SUBTITLES */}

      <div
        style={{
          position: 'absolute',
          top: '65%',
          left: 70,
          right: 70,
          textAlign: 'center',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 900,
          fontSize: 76,
          color: '#ffe45b',
          WebkitTextStroke: '2px #111',
          textShadow: '0 4px 8px #000',
          zIndex: 10
        }}
      >
        {caption}
      </div>

      {/* CINEMATIC SCENE TRANSITIONS */}

      <SceneTransition
        frame={direction.localFrame}
        fps={fps}
        durationInFrames={direction.duration}
        type={direction.transition}
        ending={direction.ending}
      />

    </AbsoluteFill>

  );
}
