// The "close-up" thumbnail: one enormous food, one face reacting to it, at most four huge words on a strong colour.
// On a 540x960 canvas. Words stay inside the middle 3:4 that profile grids keep.
import React from 'react';
import {AbsoluteFill} from 'remotion';

const huge = (size: number): React.CSSProperties => ({fontSize: size, lineHeight: 1, whiteSpace: 'nowrap', letterSpacing: -2,
  WebkitTextStroke: `${size * .13}px #120804`, paintOrder: 'stroke fill', textShadow: `0 ${size * .1}px ${size * .12}px rgba(0,0,0,.55)`});

export function CloseThumb({small, big, accent, children}: {small: string; big: string; accent: string; children: React.ReactNode}) {
  return <AbsoluteFill style={{fontFamily: "Impact, 'Arial Black', Arial, sans-serif"}}>
    {children}
    <AbsoluteFill style={{background: 'linear-gradient(rgba(8,4,12,.55), transparent 36%, transparent 78%, rgba(8,4,12,.5))'}} />
    <div style={{position: 'absolute', left: 0, width: 540, top: 150, textAlign: 'center', transform: 'rotate(-4deg)'}}>
      <div style={{...huge(86), color: '#fff'}}>{small}</div>
      <div style={{display: 'inline-block', marginTop: 14, padding: '4px 20px 10px', background: accent, borderRadius: 14, boxShadow: '0 10px 22px rgba(0,0,0,.5)'}}>
        <div style={{...huge(108), color: '#fff'}}>{big}</div>
      </div>
    </div>
  </AbsoluteFill>;
}
