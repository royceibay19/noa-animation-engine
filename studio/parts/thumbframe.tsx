// The locked thumbnail recipe: huge title (first line white, the rest yellow), a yellow arrow to the object, a red label.
// Sizes are on a 540x960 canvas. Words and label stay inside the middle 3:4 that profile grids keep.
import React from 'react';
import {AbsoluteFill} from 'remotion';

const words = (color: string, size: number): React.CSSProperties => ({color, fontSize: size, lineHeight: 1.04, whiteSpace: 'nowrap',
  WebkitTextStroke: `${size * .17}px #1a0c02`, paintOrder: 'stroke fill', textShadow: `0 ${size * .08}px 0 rgba(0,0,0,.35)`});

export function ThumbFrame({title, label, arrow, children}: {title: [text: string, size: number][]; label: string; arrow: {path: string; x: number; y: number; angle: number}; children: React.ReactNode}) {
  const head = 'M-6 -31 L48 0 L-6 31 Z', at = `translate(${arrow.x},${arrow.y}) rotate(${arrow.angle})`;
  return <AbsoluteFill style={{fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900}}>
    {children}
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, transparent 50%, rgba(40,15,0,.4) 100%)'}} />
    <div style={{position: 'absolute', left: 0, width: 540, top: 135, textAlign: 'center'}}>{title.map(([text, size], i) => <div key={text} style={words(i ? '#FFE14D' : '#fff', size)}>{text}</div>)}</div>
    <svg width="540" height="960" style={{position: 'absolute', filter: 'drop-shadow(0 5px 5px rgba(0,0,0,.45))'}} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={arrow.path} stroke="#1a0c02" strokeWidth={34} /><path d={head} transform={at} stroke="#1a0c02" strokeWidth={13} fill="#1a0c02" />
      <path d={arrow.path} stroke="#FFE14D" strokeWidth={21} /><path d={head} transform={at} fill="#FFE14D" />
    </svg>
    <div style={{position: 'absolute', left: 0, width: 540, top: 806, textAlign: 'center'}}>
      <span style={{display: 'inline-block', background: '#D7261E', color: '#fff', border: '4px solid #fff', borderRadius: 30, padding: '7px 22px', fontSize: 28, whiteSpace: 'nowrap', boxShadow: '0 5px 12px rgba(0,0,0,.4)'}}>{label}</span>
    </div>
  </AbsoluteFill>;
}
