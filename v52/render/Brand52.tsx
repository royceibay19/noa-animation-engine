// TheQuietWhy brand: logo mark, wordmark and the branded end card. Original design (a calm question mark whose
// dot is a warm light), no platform logos. On-screen only: no new voice lines.
import React from 'react';
import {AbsoluteFill, interpolate, spring} from 'remotion';
import {BRAND, ZONES6} from '../../m6/rig/hook6.ts';
import {STRINGS} from '../lang/strings.ts';
import type {Lang} from '../lang/strings.ts';
// V5.2 fork of m6/render/Brand.tsx: the brand line and button text come from the language strings (English identical).

export const INK = '#111827', NAVY = '#131c31', CREAM = '#f4ecdc', AMBER = '#ffb547';
const H = 1920;
const clampOpt = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export function LogoMark({size = 220, glow = 1}: {size?: number; glow?: number}) {
  return <svg width={size} height={size} viewBox="0 0 220 220">
    <defs><radialGradient id="tqwDot"><stop offset="0" stopColor="#fff3cf" /><stop offset=".45" stopColor={AMBER} /><stop offset="1" stopColor={AMBER} stopOpacity="0" /></radialGradient></defs>
    <circle cx="110" cy="110" r="100" fill={NAVY} stroke={CREAM} strokeWidth="6" />
    <circle cx="110" cy="110" r="86" fill="none" stroke={CREAM} strokeOpacity=".18" strokeWidth="2" />
    <path d="M78 84 Q78 52 110 52 Q142 52 142 82 Q142 102 122 112 Q110 118 110 134 V140" fill="none" stroke={CREAM} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="110" cy="166" r={26 * glow} fill="url(#tqwDot)" />
    <circle cx="110" cy="166" r="9" fill={AMBER} />
  </svg>;
}

export function Wordmark({size = 96}: {size?: number}) {
  const [a, b, c] = BRAND.parts;
  return <div style={{display: 'flex', alignItems: 'baseline', fontSize: size, lineHeight: 1, textShadow: '0 4px 14px #0009'}}>
    <span style={{fontFamily: 'Arial, sans-serif', fontWeight: 400, color: CREAM, opacity: .75, letterSpacing: 1}}>{a}</span>
    <span style={{fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 400, color: CREAM}}>{b}</span>
    <span style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, color: AMBER}}>{c}</span>
  </div>;
}

/** Branded end card over the frozen, darkened last story frame. */
export function BrandOutro({f, plan, lang = 'en'}: {f: number; plan: {from: number; to: number; logo: number; word: number; button: number; press: number}; lang?: Lang}) {
  const S = STRINGS[lang];
  if (f < plan.from) return null;
  const local = f - plan.from, pressed = f >= plan.press;
  const logo = spring({frame: f - plan.logo, fps: 30, config: {damping: 12, stiffness: 140}});
  const word = interpolate(f, [plan.word, plan.word + 8], [0, 1], clampOpt);
  const btn = spring({frame: f - plan.button, fps: 30, config: {damping: 10, stiffness: 150}});
  const glow = 1 + .25 * Math.sin(local / 30 * Math.PI * 2);
  const cx = interpolate(f, [plan.button + 4, plan.press - 2], [980, 660], clampOpt);
  const cy = interpolate(f, [plan.button + 4, plan.press - 2], [1700, ZONES6.subscribe[0] * H + 70], clampOpt);
  const squish = f >= plan.press && f < plan.press + 4 ? .92 : 1;
  const ring = pressed ? Math.sin((f - plan.press) / 30 * Math.PI * 10) * 22 * Math.max(0, 1 - (f - plan.press) / 18) : 0;
  return <AbsoluteFill>
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${NAVY}ee 0%, ${NAVY}c8 55%, ${NAVY}f2 100%)`, opacity: interpolate(local, [0, 8], [0, 1], clampOpt)}} />
    <div style={{position: 'absolute', top: ZONES6.brand[0] * H, height: (ZONES6.brand[1] - ZONES6.brand[0]) * H, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26}}>
      <div style={{transform: `scale(${logo})`}}><LogoMark size={250} glow={glow} /></div>
      <div style={{opacity: word, transform: `translateY(${(1 - word) * 30}px)`}}><Wordmark size={104} /></div>
      <div style={{opacity: word, fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: 40, letterSpacing: 6, color: CREAM}}>{S.brandLine}</div>
    </div>
    <div style={{position: 'absolute', top: ZONES6.subscribe[0] * H, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28, transform: `scale(${btn * squish})`}}>
      <div style={{background: pressed ? '#7d8597' : AMBER, color: INK, fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 66, padding: '24px 58px', borderRadius: 60, border: `6px solid ${INK}`, boxShadow: `0 10px 0 ${INK}`}}>{pressed ? `${S.subscribed} ✓` : S.subscribe}</div>
      <svg width="104" height="104" viewBox="0 0 110 110" style={{transform: `rotate(${ring}deg)`, transformOrigin: '55px 12px'}}><path d="M55 10 Q30 10 28 40 V62 L16 80 H94 L82 62 V40 Q80 10 55 10 Z" fill={pressed ? AMBER : CREAM} stroke={INK} strokeWidth="7" strokeLinejoin="round" /><circle cx="55" cy="90" r="10" fill={INK} /></svg>
    </div>
    {f >= plan.button && <svg width="90" height="110" viewBox="0 0 90 110" style={{position: 'absolute', left: cx, top: cy}}><path d="M8 6 L8 86 L30 66 L46 102 L60 96 L44 60 L74 60 Z" fill="#fff" stroke={INK} strokeWidth="6" strokeLinejoin="round" /></svg>}
  </AbsoluteFill>;
}
