
import React from 'react';

import {
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
  interpolate,
} from 'remotion';

import speech from './speech.json';

// NOA AUDIO ENGINE V1.4

export type SoundEffect = {
  loop?: boolean;
  fadeOutFrames?: number;
  file: string;
  startFrame: number;
  durationInFrames?: number;
  volume?: number;
};

type AudioEngineProps = {
  narration?: string;
  narrationVolume?: number;
  music?: string;
  musicVolume?: number;
  duckingVolume?: number;
  fadeInSeconds?: number;
  fadeOutSeconds?: number;
  soundEffects?: SoundEffect[];
};

// SAFE VOLUME CONTROL

function clampVolume(value: number) {
  return Math.max(0, Math.min(1, value));
}

// MAIN AUDIO ENGINE

export function AudioEngine({
  narration = 'narration.mp3',
  narrationVolume = 1,
  music = '',
  musicVolume = 0.18,
  duckingVolume = 0.08,
  fadeInSeconds = 1,
  fadeOutSeconds = 2,
  soundEffects = [],
}: AudioEngineProps) {

  const {fps, durationInFrames} =
    useVideoConfig();

  const speechWords = speech.words as {
    text: string;
    start: number;
    end: number;
  }[];

  const fadeInFrames = Math.max(
    1,
    Math.round(fadeInSeconds * fps)
  );

  const fadeOutFrames = Math.max(
    1,
    Math.round(fadeOutSeconds * fps)
  );

  // AUTOMATIC MUSIC DUCKING

  function getMusicVolume(frame: number) {

    const time = frame / fps;

    const fadeIn = interpolate(
      frame,
      [0, fadeInFrames],
      [0, 1],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }
    );

    const fadeOut = interpolate(
      frame,
      [
        durationInFrames - fadeOutFrames,
        durationInFrames
      ],
      [1, 0],
      {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }
    );

    // Smoothly lower music around spoken words.

    const ramp = 0.18;

    let speechActivity = 0;

    if (speech.ready) {
      for (const word of speechWords) {

        const attack = Math.max(
          0,
          Math.min(
            1,
            (time - word.start + ramp) / ramp
          )
        );

        const release = Math.max(
          0,
          Math.min(
            1,
            (word.end + ramp - time) / ramp
          )
        );

        speechActivity = Math.max(
          speechActivity,
          Math.min(attack, release)
        );
      }
    }

    const baseVolume =
      musicVolume +
      (duckingVolume - musicVolume)
      * speechActivity;

    return clampVolume(
      baseVolume * fadeIn * fadeOut
    );
  }

  return (
    <>

      {/* ORIGINAL AI VOICE NARRATION */}

      {speech.ready && (
        <Audio
          src={staticFile(narration)}
          volume={clampVolume(narrationVolume)}
        />
      )}

      {/* OPTIONAL BACKGROUND MUSIC */}

      {music !== '' && (
        <Audio
          src={staticFile(music)}
          volume={getMusicVolume}
          loop
        />
      )}

      {/* OPTIONAL CINEMATIC SOUND EFFECTS */}

      {soundEffects.map((effect, index) => (
        <Sequence
          key={index}
          from={effect.startFrame}
          durationInFrames={
            effect.durationInFrames
          }
        >
          <Audio
            src={staticFile(effect.file)}
            loop={effect.loop ?? false}
            volume={f => clampVolume((effect.volume ?? 0.4) * (effect.fadeOutFrames && effect.durationInFrames ? Math.max(0, Math.min(1, (effect.durationInFrames - f) / effect.fadeOutFrames)) : 1))}
          />
        </Sequence>
      ))}

    </>
  );
}
