// Comment sticker (inside the first 5 s) and subscribe end card. On-screen only: no new voice lines.
// Generic red button + bell (not any platform's logo).
import React from 'react';
import {AbsoluteFill, interpolate, spring} from 'remotion';
import {ZONES} from '../rig/hook.ts';

const H = 1920;
export function CommentSticker({f, from, to, line1, line2}: {f: number; from: number; to: number; line1: string; line2: string}) {
  if (f < from || f >= to) return null;
  const local = f - from;
  const s = spring({frame: local, fps: 30, config: {damping: 11, stiffness: 160}});
  const out = interpolate(f, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wiggle = Math.sin(local / 30 * Math.PI * 4) * 2 * (local > 12 ? 1 : 0);
  return <div style={{position: 'absolute', top: ZONES.comment[0] * H, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: out}}>
    <div style={{transform: `scale(${s}) rotate(${-2 + wiggle}deg)`, background: '#ffffff', borderRadius: 34, padding: '22px 40px 22px 30px', display: 'flex', alignItems: 'center', gap: 26, boxShadow: '0 10px 0 #111, 0 18px 30px #0008', border: '6px solid #111'}}>
      <svg width="92" height="84" viewBox="0 0 92 84"><path d="M10 8 H82 Q88 8 88 14 V52 Q88 58 82 58 H40 L22 76 V58 H10 Q4 58 4 52 V14 Q4 8 10 8 Z" fill="#ffe45b" stroke="#111" strokeWidth="6" strokeLinejoin="round" />{[28, 46, 64].map(x => <circle key={x} cx={x} cy="33" r="5" fill="#111" />)}</svg>
      <div style={{fontFamily: 'Arial Black, Arial, sans-serif', color: '#111', lineHeight: 1.05}}>
        <div style={{fontSize: 58, fontWeight: 900}}>{line1}</div>
        <div style={{fontSize: 36, fontWeight: 900, color: '#444'}}>{line2} ↓</div>
      </div>
    </div>
  </div>;
}

export function SubscribeCard({f, from, press}: {f: number; from: number; press: number}) {
  if (f < from) return null;
  const local = f - from, pressed = f >= press;
  const s = spring({frame: local, fps: 30, config: {damping: 10, stiffness: 150}});
  const cx = interpolate(f, [from + 6, press - 2], [980, 640], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cy = interpolate(f, [from + 6, press - 2], [1620, ZONES.subscribe[0] * H + 250], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const squish = f >= press && f < press + 4 ? .92 : 1;
  const ring = pressed ? Math.sin((f - press) / 30 * Math.PI * 10) * 22 * Math.max(0, 1 - (f - press) / 18) : 0;
  return <AbsoluteFill>
    <AbsoluteFill style={{background: '#000', opacity: interpolate(local, [0, 8], [0, .55], {extrapolateRight: 'clamp'})}} />
    <div style={{position: 'absolute', top: ZONES.subscribe[0] * H, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, transform: `scale(${s})`}}>
      <div style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 62, color: '#ffe45b', WebkitTextStroke: '3px #111', paintOrder: 'stroke fill', textShadow: '0 6px 0 #111'}}>MORE STORIES LIKE THIS</div>
      <div style={{display: 'flex', alignItems: 'center', gap: 28, transform: `scale(${squish})`}}>
        <div style={{background: pressed ? '#8a8a8a' : '#e62117', color: '#fff', fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 70, padding: '26px 60px', borderRadius: 60, border: '6px solid #111', boxShadow: '0 10px 0 #111'}}>{pressed ? 'SUBSCRIBED ✓' : 'SUBSCRIBE'}</div>
        <svg width="110" height="110" viewBox="0 0 110 110" style={{transform: `rotate(${ring}deg)`, transformOrigin: '55px 12px'}}><path d="M55 10 Q30 10 28 40 V62 L16 80 H94 L82 62 V40 Q80 10 55 10 Z" fill={pressed ? '#ffe45b' : '#fff'} stroke="#111" strokeWidth="7" strokeLinejoin="round" /><circle cx="55" cy="90" r="10" fill="#111" /></svg>
      </div>
    </div>
    <svg width="90" height="110" viewBox="0 0 90 110" style={{position: 'absolute', left: cx, top: cy}}><path d="M8 6 L8 86 L30 66 L46 102 L60 96 L44 60 L74 60 Z" fill="#fff" stroke="#111" strokeWidth="6" strokeLinejoin="round" /></svg>
  </AbsoluteFill>;
}
