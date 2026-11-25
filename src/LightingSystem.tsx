
import React from 'react';

// NOA CINEMATIC LIGHTING SYSTEM V1.4

const presets = {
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
}: {
  lighting: string;
  emotion?: string;
  frame?: number;
  fps?: number;
}) {

  const preset = getLightingPreset(
    lighting,
    emotion
  );

  const t = frame / fps;

  const variation =
    1 + Math.sin(t * 0.7) * 0.015;

  return (
    <>

      {/* SCENE BACKGROUND */}

      <color
        attach="background"
        args={[preset.background]}
      />

      {/* ATMOSPHERIC DEPTH */}

      <fog
        attach="fog"
        args={[preset.background, 9, 25]}
      />

      {/* AMBIENT LIGHT */}

      <ambientLight
        intensity={preset.ambient}
      />

      {/* MAIN KEY LIGHT */}

      <directionalLight
        position={[-3, 5, 4]}
        color={preset.key}
        intensity={
          preset.keyIntensity * variation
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
        shadow-radius={3}
      />

      {/* SOFT FILL LIGHT */}

      <directionalLight
        position={[4, 2.5, 3]}
        color={preset.fill}
        intensity={preset.fillIntensity}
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
