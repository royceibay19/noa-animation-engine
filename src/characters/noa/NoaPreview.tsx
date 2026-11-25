
import React from 'react';

import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

import { Noa2D } from './Noa2D';

// NOA V1.7 CHARACTER PREVIEW

export function NoaPreview() {

  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const time = frame / fps;

  let emotion = 'neutral';
  let motion = 'idle';
  let speaking = false;
  let label = 'DEFAULT CHARACTER';

  // 0–3 SECONDS: DEFAULT

  if (time < 3) {
    emotion = 'neutral';
    label = 'CONFIDENT NOA';
  }

  // 3–6 SECONDS: TALKING

  else if (time < 6) {
    emotion = 'happy';
    speaking = true;
    label = 'TALKING & HAND GESTURES';
  }

  // 6–9 SECONDS: SAD

  else if (time < 9) {
    emotion = 'sad';
    label = 'SAD EXPRESSION';
  }

  // 9–12 SECONDS: SURPRISED

  else if (time < 12) {
    emotion = 'surprised';
    label = 'SURPRISED EXPRESSION';
  }

  // 12–15 SECONDS: WALKING

  else if (time < 15) {
    emotion = 'happy';
    motion = 'walk';
    label = 'WALKING ANIMATION';
  }

  // 15–18 SECONDS: RUNNING

  else if (time < 18) {
    emotion = 'happy';
    motion = 'run';
    label = 'RUNNING ANIMATION';
  }

  // 18–21 SECONDS: HAPPY

  else {
    emotion = 'happy';
    label = 'HAPPY NOA';
  }

  const mouthOpen =
    0.2 + Math.abs(
      Math.sin(time * 12)
    ) * 0.8;

  return (

    <AbsoluteFill
      style={{
        backgroundColor: '#E8E1D7',
        fontFamily: 'Arial, sans-serif',
        overflow: 'hidden',
      }}
    >

      {/* PREVIEW TITLE */}

      <div
        style={{
          position: 'absolute',
          top: 100,
          width: '100%',
          textAlign: 'center',
          color: '#1C1818',
          fontSize: 64,
          fontWeight: 900,
        }}
      >
        NOA V1.7
      </div>

      <div
        style={{
          position: 'absolute',
          top: 185,
          width: '100%',
          textAlign: 'center',
          fontSize: 30,
          color: '#756B60',
          letterSpacing: 4,
        }}
      >
        CHARACTER PREVIEW
      </div>

      {/* GROUND SHADOW */}

      <div
        style={{
          position: 'absolute',
          left: '29%',
          bottom: '17%',
          width: '42%',
          height: 45,
          borderRadius: '50%',
          backgroundColor:
            'rgba(0,0,0,0.12)',
        }}
      />

      {/* NEW NOA CHARACTER */}

      <div
        style={{
          position: 'absolute',
          left: '5%',
          top: '15%',
          width: '90%',
          height: '70%',
        }}
      >

        <Noa2D
          frame={frame}
          fps={fps}
          emotion={emotion}
          motion={motion}
          speaking={speaking}
          mouthOpen={mouthOpen}
        />

      </div>

      {/* CURRENT ANIMATION TEST */}

      <div
        style={{
          position: 'absolute',
          bottom: 155,
          left: 70,
          right: 70,
          padding: 30,
          borderRadius: 20,
          backgroundColor: '#1C1818',
          color: '#FFFFFF',
          textAlign: 'center',
          fontSize: 36,
          fontWeight: 700,
        }}
      >
        {label}
      </div>

      {/* FRAME COUNTER */}

      <div
        style={{
          position: 'absolute',
          bottom: 70,
          width: '100%',
          textAlign: 'center',
          fontSize: 26,
          color: '#756B60',
        }}
      >
        FRAME {frame} | {time.toFixed(2)}s
      </div>

    </AbsoluteFill>

  );
}
