// V5.8 Phase 4B 2D effect layer (drawn over the 3D canvas): scarcity tunnel vision, name tag, call-to-action labels.
// All text comes from the story (localised by the compiler); nothing here is language specific.
import React from 'react';
import {AbsoluteFill, interpolate} from 'remotion';
export type Fx = {type: 'vignette'; from: number; to: number} | {type: 'name'; text: string; at: number} | {type: 'cta'; labels: string[]; at: number};
const clamp = {extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const};
export function Fx4B({items, local, len}: {items: Fx[]; local: number; len: number}) {
  const u = local / Math.max(1, len - 1);
  return <AbsoluteFill style={{pointerEvents: 'none'}}>{items.map((x, i) => {
    if (x.type === 'vignette') {const r = x.from + (x.to - x.from) * u; return <AbsoluteFill key={i} style={{background: `radial-gradient(ellipse 62% 48% at 50% 45%, rgba(0,0,0,0) ${r * 45}%, rgba(8,8,18,.7) ${r * 100}%)`}} />;}
    if (x.type === 'name') {const k = interpolate(local, [x.at, x.at + 8], [0, 1], clamp); return <div key={i} style={{position: 'absolute', left: 24, bottom: 90, opacity: k, transform: `translateX(${(1 - k) * -40}px)`, background: '#111d', color: '#ffe45b', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 26, padding: '6px 14px', borderLeft: '6px solid #ffe45b'}}>{x.text}</div>;}
    const k = interpolate(local, [x.at, x.at + 9], [0, 1], clamp);
    return <div key={i} style={{position: 'absolute', left: 0, right: 0, bottom: 70, display: 'flex', justifyContent: 'center', gap: 10, opacity: k, transform: `translateY(${(1 - k) * 40}px)`}}>
      {x.labels.map((l, j) => <div key={j} style={{display: 'flex', alignItems: 'center', gap: 12, background: j ? '#d62d2d' : '#ffffffee', color: j ? '#fff' : '#222', fontFamily: 'Arial Black, Arial, sans-serif', fontSize: 19, padding: '7px 14px', borderRadius: 30, whiteSpace: 'nowrap', boxShadow: '0 6px 18px #0006'}}>
        {j ? <div style={{width: 0, height: 0, borderTop: '11px solid transparent', borderBottom: '11px solid transparent', borderLeft: '18px solid #fff'}} /> : <div style={{width: 26, height: 20, borderRadius: 6, background: '#3a7bd5', position: 'relative'}}><div style={{position: 'absolute', left: 4, bottom: -7, width: 0, height: 0, borderLeft: '4px solid transparent', borderRight: '8px solid transparent', borderTop: '8px solid #3a7bd5'}} /></div>}{l}</div>)}</div>;
  })}</AbsoluteFill>;
}
