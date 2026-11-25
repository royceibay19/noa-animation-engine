
import React from 'react';

import {
  AbsoluteFill,
  interpolate,
} from 'remotion';

// NOA SCENE TRANSITION SYSTEM V1.4

export type TransitionType =
  | 'cut'
  | 'fade'
  | 'flash'
  | 'flashback'
  | 'fade-black';

type TransitionProps = {
  frame: number;
  fps: number;
  durationInFrames: number;
  type?: TransitionType;
  strength?: number;
  ending?: boolean;
};

export function SceneTransition({
  frame,
  fps,
  durationInFrames,
  type = 'cut',
  strength = 1,
  ending = false,
}: TransitionProps) {

  const transitionFrames = Math.max(
    1,
    Math.min(
      Math.round(fps * 0.45),
      Math.floor(durationInFrames / 2)
    )
  );

  const options = {
    extrapolateLeft: 'clamp' as const,
    extrapolateRight: 'clamp' as const,
  };

  const fadeIn = interpolate(
    frame,
    [0, transitionFrames],
    [1, 0],
    options
  );

  const fadeOut = interpolate(
    frame,
    [
      durationInFrames - transitionFrames - 1,
      durationInFrames - 1
    ],
    [0, 1],
    options
  );

  let opacity = 0;
  let color = '#000000';

  // INSTANT CUT

  if (type === 'cut') {
    opacity = 0;
  }

  // CINEMATIC FADE

  if (type === 'fade') {
    opacity = fadeIn;
  }

  // WHITE FLASH

  if (type === 'flash') {

    color = '#ffffff';

    opacity = interpolate(
      frame,
      [0, Math.max(1, fps * 0.2)],
      [0.75, 0],
      options
    );
  }

  // CHILDHOOD MEMORY TRANSITION

  if (type === 'flashback') {

    color = '#fff1d6';

    opacity = interpolate(
      frame,
      [0, transitionFrames],
      [0.9, 0],
      options
    );
  }

  // FADE TO BLACK

  if (type === 'fade-black') {

    color = '#000000';

    opacity = fadeOut;
  }

  // EMOTIONAL VIDEO ENDING

  if (ending) {

    const endingFrames = Math.max(
      1,
      Math.min(
        durationInFrames - 1,
        Math.round(fps * 0.8)
      )
    );

    const endingOpacity = interpolate(
      frame,
      [
        durationInFrames - 1 - endingFrames,
        durationInFrames - 1
      ],
      [0, 1],
      options
    );

    if (endingOpacity > opacity) {
      color = '#000000';
      opacity = endingOpacity;
    }
  }

  opacity = Math.max(
    0,
    Math.min(1, opacity * strength)
  );

  if (opacity === 0) {
    return null;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: color,
        opacity,
        pointerEvents: 'none',
        zIndex: 100,
      }}
    />
  );
}
