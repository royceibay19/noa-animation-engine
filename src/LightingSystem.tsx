import {Color} from 'three';

import React from 'react';

// NOA CINEMATIC LIGHTING SYSTEM V1.4

const presets = {
  storm: {background:'#263449',ambient:0.32,key:'#8caee0',keyIntensity:1.25,fill:'#627da5',fillIntensity:0.25,rim:'#a5c4ef',rimIntensity:0.55},

  warm: {
    background: '#d8b58b',
    ambient: 0.85,
    key: '#ffe1b1',
    keyIntensity: 2.4,
    fill: '#c4d7ef',
    fillIntensity: 0.45,
    rim: '#ffd18c',
    rimIntensity: 0.8,
  },

  cool: {
    background: '#26344b',
    ambient: 0.45,
    key: '#a8c8ff',
    keyIntensity: 1.9,
    fill: '#8299c4',
    fillIntensity: 0.30,
    rim: '#c0d9ff',
    rimIntensity: 0.65,
  },

  memory: {
    background: '#998775',
    ambient: 0.65,
    key: '#eac69c',
    keyIntensity: 1.8,
    fill: '#c2ad99',
    fillIntensity: 0.40,
    rim: '#ffe3bc',
    rimIntensity: 0.65,
  },

  neutral: {
    background: '#a2a9ad',
    ambient: 0.80,
    key: '#ffffff',
    keyIntensity: 2.1,
    fill: '#d5e1ef',
    fillIntensity: 0.45,
    rim: '#ffffff',
    rimIntensity: 0.55,
  },

  dramatic: {
    background: '#202332',
    ambient: 0.25,
    key: '#efab85',
    keyIntensity: 2.8,
    fill: '#687fa6',
    fillIntensity: 0.20,
    rim: '#ffb67d',
    rimIntensity: 1.1,
  },

  hopeful: {
    background: '#b6a58b',
    ambient: 0.90,
    key: '#ffda94',
    keyIntensity: 2.5,
    fill: '#d4e4ff',
    fillIntensity: 0.50,
    rim: '#ffe6b5',
    rimIntensity: 1.2,
  },
};

export type LightingPreset = keyof typeof presets;

// AUTOMATIC LIGHTING SELECTION

export function getLightingPreset(
  lighting: string,
  emotion = 'neutral'
) {
  if (
    Object.prototype.hasOwnProperty.call(
      presets,
      lighting
    )
  ) {
    return presets[lighting as LightingPreset];
  }

  if (
    ['sad', 'worried', 'guilty'].includes(emotion)
  ) {
    return presets.cool;
  }

  if (
    ['happy', 'hopeful', 'relieved'].includes(emotion)
  ) {
    return presets.hopeful;
  }

  if (
    ['angry', 'shocked', 'afraid'].includes(emotion)
  ) {
    return presets.dramatic;
  }

  return presets.neutral;
}

// THREE-POINT CINEMATIC LIGHTING

export function LightingSystem({
  lighting,
  emotion = 'neutral',
  frame = 0,
  fps = 30,
  environment = '',
  rainIntensity = 0,
  flash = 0,
}: {
  lighting: string;
  emotion?: string;
  frame?: number;
  fps?: number;
  environment?: string;
  rainIntensity?: number;
  flash?: number;
}) {

  const preset = getLightingPreset(
    lighting,
    emotion
  );

  const outdoor = ['park','riverbank','flood'].includes(environment);
  const wet = outdoor ? Math.max(0,Math.min(1,rainIntensity)) : 0;
  const sky = new Color(preset.background).lerp(new Color('#40546d'),wet*.35);
  const t = frame / fps;

  const variation =
    1 + Math.sin(t * 0.7) * 0.015;

  return (
    <>

      {/* SCENE BACKGROUND */}

      <color
        attach="background"
        args={[sky]}
      />

      {/* ATMOSPHERIC DEPTH */}

      <fog
        attach="fog"
        args={[sky, 9-wet*2, 25-wet*6]}
      />

      {/* AMBIENT LIGHT */}

      <ambientLight
        intensity={preset.ambient + wet*.18}
      />

      {/* MAIN KEY LIGHT */}

      <directionalLight
        position={[-3, 5, 4]}
        color={preset.key}
        intensity={
          preset.keyIntensity * variation * (1-wet*.15) + flash
        }
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-bias={-0.0001}
        shadow-normalBias={0.02}
        shadow-radius={3+wet*2}
      />

      {/* SOFT FILL LIGHT */}

      <directionalLight
        position={[4, 2.5, 3]}
        color={preset.fill}
        intensity={preset.fillIntensity + wet*.25}
      />

      {/* CINEMATIC RIM LIGHT */}

      <directionalLight
        position={[0, 4, -4]}
        color={preset.rim}
        intensity={preset.rimIntensity}
      />

    </>
  );
}
