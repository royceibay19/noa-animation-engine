// Everything drawn flat on top of the 3D picture.
import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import type {Caption} from './captions.ts';

/** Heavy white words with a black edge, low in the frame (on the divider when the screen is split). */
export function Captions({caption, split}: {caption: Caption; split: boolean}) {
  const {width} = useVideoConfig(), k = width / 540;
  return <AbsoluteFill style={{pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: split ? '50%' : '73%', transform: `translateY(-50%) scale(${caption.scale})`, opacity: caption.opacity,
      textAlign: 'center', fontFamily: "Montserrat, 'Arial Black', Arial, sans-serif", fontWeight: 900, fontSize: caption.size * k, lineHeight: 1.15, color: '#fff',
      WebkitTextStroke: `${10 * k}px #000`, paintOrder: 'stroke fill', textShadow: `0 ${4 * k}px ${10 * k}px rgba(0,0,0,.45)`, padding: `0 ${14 * k}px`, whiteSpace: 'pre-line'}}>
      {caption.text}
    </div>
  </AbsoluteFill>;
}
