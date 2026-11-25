
import React, {
  useEffect,
  useMemo,
} from 'react';

import { renderToStaticMarkup } from 'react-dom/server';

import {
  CanvasTexture,
  SRGBColorSpace,
  LinearFilter,
  DoubleSide,
} from 'three';

import {
  delayRender,
  continueRender,
  cancelRender,
} from 'remotion';

import { Noa2D } from './Noa2D';
import type { PropType } from '../../Props';
import { getCharacter } from '../core/CharacterRegistry';

import { getLipSync } from '../../LipSync';

import speech from '../../speech.json';

// NOA V1.7.2 - HYBRID CHARACTER BRIDGE

export const CharacterViewContext = React.createContext(0);

type NoaHybridProps = {
  handPose?: {x: number; y: number};
  prop?: PropType;
  frame: number;
  globalFrame?: number;
  syncWords?: typeof speech.words;
  fps?: number;
  emotion?: string;
  motion?: string;
  speakingEnabled?: boolean;
  color?: string;
  characterId?: string;
};

export function NoaHybrid({
  handPose,
  prop = 'none',
  frame,
  globalFrame = frame,
  syncWords,
  fps = 30,
  emotion = 'neutral',
  motion = 'idle',
  speakingEnabled = true,
  characterId,
  color,
}: NoaHybridProps) {

  const viewYaw = React.useContext(CharacterViewContext);

  // REAL NARRATION LIP-SYNC

  const lip = getLipSync(
    globalFrame,
    fps,
    syncWords ?? (speech.ready ? speech.words : [])
  );

  // HIGH RESOLUTION CHARACTER CANVAS

  const canvas = useMemo(() => {

    const element =
      document.createElement('canvas');

    element.width = 800;
    element.height = 1200;

    return element;

  }, []);

  // THREE.JS CHARACTER TEXTURE

  const texture = useMemo(() => {

    const result = new CanvasTexture(canvas);

    result.colorSpace = SRGBColorSpace;

    result.minFilter = LinearFilter;
    result.magFilter = LinearFilter;

    result.generateMipmaps = false;

    return result;

  }, [canvas]);

  // GENERATE THE ANIMATED SVG

  const svg = useMemo(() => {

    let markup = renderToStaticMarkup(

   <Noa2D viewYaw={viewYaw} handPose={handPose}
  character={characterId ? getCharacter(characterId) : undefined}
  frame={frame}
  fps={fps}
  emotion={emotion}
  motion={motion}
  speaking={speakingEnabled && lip.speaking}
  mouthOpen={lip.height}
  mouthWidth={syncWords ? lip.width : undefined}
  prop={prop}
/>

    );

    markup = markup.replace(
      'width="100%"',
      'width="800"'
    );

    markup = markup.replace(
      'height="100%"',
      'height="1200"'
    );

    // OPTIONAL SUPPORTING CHARACTER COLOR

    if (color) {

      markup = markup.replace(
        /#4B6587/gi,
        color
      );

    }

    return markup;

       }, [
    frame,
    fps,
    emotion,
    motion,
    speakingEnabled,
    lip.speaking,
    lip.height,
    lip.width, syncWords,
    color,
    characterId, prop, handPose, viewYaw]);

  // CONVERT SVG INTO THREE.JS TEXTURE

  useEffect(() => {

    const handle = delayRender(
      'Drawing Noa hybrid character'
    );

    let finished = false;

    const finish = () => {

      if (!finished) {

        finished = true;
        continueRender(handle);

      }

    };

    const context = canvas.getContext('2d');

    if (!context) {

      finish();
      return;

    }

    const image = new Image();

    image.onload = () => {

      if (finished) return;

      context.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      context.drawImage(
        image,
        0,
        0,
        canvas.width,
        canvas.height
      );

      texture.needsUpdate = true;

      finish();

    };

    image.onerror = () => {

      if (finished) return;

      finish();

      cancelRender(
        new Error('Unable to draw Noa SVG')
      );

    };

    image.src =
      'data:image/svg+xml;charset=utf-8,'
      + encodeURIComponent(svg);

    return () => {

      image.onload = null;
      image.onerror = null;

      finish();

    };

  }, [svg, canvas, texture]);

  // CLEAN UP TEXTURE

  useEffect(() => {

    return () => {

      texture.dispose();

    };

  }, [texture]);

  return (

    <group>

      {/* SOFT GROUND CONTACT SHADOW */}

      <mesh
        position={[0, 0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1, 0.5, 1]}
      >

        <circleGeometry args={[0.38, 48]} />

        <meshBasicMaterial
          color="#151515"
          transparent
          opacity={0.18}
          depthWrite={false}
        />

      </mesh>

      {/* ANIMATED 2D CHARACTER IN 3D WORLD */}

      <mesh
        position={[0, 0.98, 0]} castShadow
      >

        <planeGeometry args={[1.6, 2.4]} />

        <meshStandardMaterial
          roughness={0.8}
          metalness={0}
          emissive="#ffffff"
          emissiveMap={texture}
          emissiveIntensity={0.48}
          map={texture}
          transparent
          alphaTest={0.02}
          side={DoubleSide}
          toneMapped={false}
        />

      </mesh>

    </group>

  );

}
