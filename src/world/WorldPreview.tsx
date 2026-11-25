import { SupportingCast } from './story/SupportingCast';
import {getPhysicalInteraction} from './interactions/PhysicalInteraction';
import {SceneObject} from '../environments/procedural/ObjectLibrary';

import React, { useRef } from 'react';

import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';

import { ThreeCanvas } from '@remotion/three';

import { Group } from 'three';

import {
  ApartmentWorld
} from './locations/ApartmentWorld';

import {
  getContinuousCamera
} from './cinematics/ContinuousCamera';

import {
  ProtectedCamera
} from './cinematics/camera/ProtectedCamera';

import {
  CharacterOrientation
} from './cinematics/camera/CharacterOrientation';

import {
  getCharacterPath
} from './navigation/CharacterPath';

import {
  getScenario
} from './story/ScenarioDirector';

import {
  NoaHybrid
} from '../characters/noa/NoaHybrid';

import {
  LightingSystem
} from '../LightingSystem';

import {
  AudioEngine
} from '../AudioEngine';

import {
  storyAudio
} from '../StoryDirector';

import speech from '../speech.json';

// NOA ENGINE V2.7.8
// NARRATIVE-DRIVEN CINEMATIC WORLD

const DEBUG_CAMERA = true;

export function WorldPreview() {

  const frame = useCurrentFrame();

  const environmentRef =
    useRef<Group>(null);

  const {
    fps,
    width,
    height,
    durationInFrames
  } = useVideoConfig();

  const scenario = getScenario(
    frame,
    durationInFrames
  );

  const path = getCharacterPath(
    frame,
    durationInFrames
  );
  const beforePath = getCharacterPath(Math.max(0, frame-3), durationInFrames);
  const afterPath = getCharacterPath(Math.min(durationInFrames-1, frame+3), durationInFrames);
  const travelX = afterPath.x-beforePath.x;
  const travelZ = afterPath.z-beforePath.z;
  const travelLength = Math.hypot(travelX,travelZ);
  const cameraForTravel = getContinuousCamera(frame, durationInFrames);
  const cameraAngle = Math.atan2(cameraForTravel.x-path.x,cameraForTravel.z-path.z);
  const screenTravel = travelX*Math.cos(cameraAngle)-travelZ*Math.sin(cameraAngle);
  const travelYaw = path.motion === 'walk' || path.motion === 'run' ? (travelLength > .0001 ? Math.max(-1,Math.min(1,screenTravel/travelLength))*Math.min(1,travelLength/.08) : 0) : undefined;

const interaction = getPhysicalInteraction(frame,durationInFrames,path);


  const settings = getContinuousCamera(
    frame,
    durationInFrames
  );

  // REAL NARRATION CAPTIONS

  const time = frame / fps;

  const words = speech.words as {
    text: string;
    start: number;
    end: number;
  }[];

  const activeWord = words.findIndex(
    word =>
      time >= word.start &&
      time < word.end
  );

  const groupStart =
    Math.floor(activeWord / 3) * 3;

  const caption = activeWord >= 0
    ? words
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

      {/* REAL NARRATION */}

      <AudioEngine {...storyAudio} />

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{
          fov: 43,
          near: .1,
          far: 100
        }}
      >

        {/* SCENARIO LIGHTING */}

        <LightingSystem
          lighting={scenario.lighting}
          emotion={scenario.emotion}
          frame={frame}
          fps={fps}
        />

        {/* PERSISTENT WORLD */}

        <group ref={environmentRef}>

          <ApartmentWorld seed={2026} />

        </group>
<SceneObject type="shoppingBag" position={interaction.bagPosition} rotation={interaction.bagRotation}/>


        {/* PROTECTED DYNAMIC CAMERA */}

        <ProtectedCamera
          settings={settings}
          environmentRef={environmentRef}
          enabled={true}
        />

        {/* SCENARIO-DRIVEN CHARACTER */}

        <CharacterOrientation travelYaw={travelYaw}
          position={{
            x: path.x,
            y: path.y,
            z: path.z
          }}
          cameraPosition={{
            x: settings.x,
            y: settings.y,
            z: settings.z
          }}
          strength={interaction.active ? 0 : 1}
        >

          <NoaHybrid handPose={interaction.handPose}
            frame={frame}
            globalFrame={frame}
            fps={fps}
            emotion={scenario.emotion}
            motion={path.motion}
            prop={scenario.prop}
            speakingEnabled={true}
          />

        </CharacterOrientation>

      
    <SupportingCast
      frame={frame}
      fps={fps}
      duration={durationInFrames}
      cameraPosition={{
        x: settings.x,
        y: settings.y,
        z: settings.z
      }}
    />

    </ThreeCanvas>
    

      {/* SYNCHRONIZED SUBTITLES */}

      <div
        style={{
          position: 'absolute',
          top: '72%',
          left: 70,
          right: 70,
          textAlign: 'center',
          fontFamily: 'Arial, sans-serif',
          fontWeight: 900,
          fontSize: 76,
          color: '#ffe45b',
          WebkitTextStroke: '2px #111',
          textShadow: '0 4px 8px #000',
          zIndex: 10,
        }}
      >

        {caption}

      </div>

      {/* DIRECTOR DEBUG DISPLAY */}

      {DEBUG_CAMERA && (

        <div
          style={{
            position: 'absolute',
            top: 50,
            left: 35,
            right: 35,
            padding: 20,
            background: 'rgba(0,0,0,.72)',
            color: '#ffffff',
            fontFamily: 'monospace',
            fontSize: 25,
            lineHeight: 1.5,
            borderRadius: 12,
          }}
        >

          <div>NOA ENGINE V2.7.6</div>

          <div>FRAME: {frame}</div>

          <div>
            ACTION: {scenario.action}
          </div>

          <div>
            EMOTION: {scenario.emotion}
          </div>

          <div>
            MOTION: {path.motion}
          </div>

          <div>
            CAMERA: {settings.shot}
          </div>

          <div>
            FOCUS: {settings.focus}
          </div>

          <div>
            PROP: {scenario.prop}
          </div>

          <div>
            PURPOSE: {settings.reason}
          </div>

        </div>

      )}

    </AbsoluteFill>

  );

}
