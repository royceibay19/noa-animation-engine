import {SceneEffects} from './SceneEffects';
import { Audio, Sequence, staticFile } from 'remotion';
import {weatherAt,thunderFrames,flashAt} from './WeatherDirector';
// FLOOD_ENV_AUDIO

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
import { SubtitleEngine } from './SubtitleEngine';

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
    height, durationInFrames
  } = useVideoConfig();

  const direction = getStoryDirection(
    frame,
    fps
  );


  const events = React.useMemo(()=>thunderFrames(fps,durationInFrames),[fps,durationInFrames]);
  return (

    <AbsoluteFill
      style={{
        backgroundColor: '#202332'
      }}
    >

      <AudioEngine {...storyAudio} music={direction.environment === 'flood' ? '' : storyAudio.music} soundEffects={storyAudio.soundEffects.filter(effect => effect.file !== 'rain.mp3' && effect.file !== 'thunder.mp3')} />
      <Audio src={staticFile('rain.mp3')} loop volume={f=>.55*weatherAt(f,fps).wet}/>
      {events.map(e=><Sequence key={e} from={e} durationInFrames={Math.min(Math.round(4*fps),durationInFrames-e)}><Audio src={staticFile('thunder.mp3')} volume={.4}/></Sequence>)}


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
          flash={flashAt(frame,fps,events)}
          environment={direction.environment}
          rainIntensity={direction.rain ? (direction.rainIntensity ?? 1) : 0}
          emotion={direction.emotion}
          frame={direction.localFrame}
          fps={fps}
        />

        {/* MAIN 3D ENVIRONMENT */}

        <Environment
          name={direction.environment}
          frame={frame}
          fps={fps}
          rain={direction.rain}
          rainIntensity={direction.rainIntensity}
        />

        {/* DETAILED ENVIRONMENT DECORATION */}

        {direction.environment !== 'flood' && (<SceneDressing environment={direction.environment} seed={12345 + direction.sceneIndex} />)}

        {/* CONTEXT-AWARE MIND ENVIRONMENT */}

        {direction.environment === 'mind' && (
          <MindDetails
            caption={direction.caption}
            frame={direction.localFrame}
            fps={fps}
          />
        )}

        <SceneEffects effects={direction.effects} frame={direction.localFrame} fps={fps}/>
        {/* ORIGINAL 2D CHARACTER SYSTEM */}

        <CharacterSystem
          frame={direction.localFrame}
          globalFrame={frame}
          actorFrom={direction.scene.actorFrom}
          actorTo={direction.scene.actorTo}
          sceneDuration={direction.duration}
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
      <SubtitleEngine frame={frame} fps={fps} words={speech.words} ready={speech.ready} fallback={direction.caption} />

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
