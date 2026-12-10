// Words and graphics on top of the 3D picture. Sizes are for the 540 x 960 frame.
import React from 'react';
import {clamp, ramp} from './kit.tsx';

const FONT = "Montserrat, 'Arial Black', Arial, sans-serif";
/** Pops in at `at`, stays, and fades at `until`. */
export function Pop({t, at, until = 1e9, top, children}: {t: number; at: number; until?: number; top: number; children: React.ReactNode}) {
  if (t < at || t > until) return null;
  const k = ramp(t, at, .22), out = 1 - ramp(t, until - .2, .2);
  return <div style={{position: 'absolute', left: 0, right: 0, top, display: 'flex', justifyContent: 'center', opacity: k * out, transform: `scale(${1.35 - .35 * k})`}}>{children}</div>;
}
export const Title = ({children, size = 52, color = '#FFE14D'}: {children: React.ReactNode; size?: number; color?: string}) =>
  <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: 1.08, color, textAlign: 'center', whiteSpace: 'pre-line', WebkitTextStroke: '11px #1a0c02', paintOrder: 'stroke fill', textShadow: '0 6px 14px rgba(0,0,0,.4)', padding: '0 18px'}}>{children}</div>;
export const Tag = ({children, back = '#fff8e8', color = '#3a1c05', size = 24}: {children: React.ReactNode; back?: string; color?: string; size?: number}) =>
  <div style={{fontFamily: FONT, fontWeight: 900, fontSize: size, color, background: back, border: '4px solid #1a0c02', borderRadius: 14, padding: '8px 18px', textAlign: 'center', maxWidth: 450, whiteSpace: 'pre-line', boxShadow: '0 6px 0 rgba(0,0,0,.25)'}}>{children}</div>;
export const Illustration = () => <div style={{position: 'absolute', right: 14, bottom: 14, fontFamily: 'Arial', fontWeight: 700, fontSize: 15, color: '#fff', background: 'rgba(0,0,0,.45)', borderRadius: 8, padding: '4px 10px'}}>Paglalarawan lamang</div>;

/** A magnifying glass over brown sugar: crystals, each with its coat of molasses. */
export function Magnifier({t, at, until}: {t: number; at: number; until: number}) {
  if (t < at || t > until) return null;
  const k = ramp(t, at, .35);
  const crystals = [[95, 100, 20], [175, 78, -15], [130, 165, 40], [205, 150, 8], [75, 190, -30], [180, 225, 25]];
  return <svg width="300" height="360" viewBox="0 0 300 360" style={{position: 'absolute', left: 120, top: 215, transform: `scale(${k})`, opacity: k}}>
    <path d="M225 240 L285 335" stroke="#5b3413" strokeWidth="30" strokeLinecap="round" />
    <circle cx="140" cy="140" r="132" fill="#FFF3D6" stroke="#2b1704" strokeWidth="14" />
    {crystals.map(([x, y, a], i) => <g key={i} transform={`translate(${x},${y + Math.sin(t * 3 + i) * 3}) rotate(${a})`}>
      <rect x="-33" y="-29" width="66" height="58" rx="14" fill="#7A3606" opacity={.45 + .55 * clamp((t - at - .25) * 2)} />
      <rect x="-23" y="-20" width="46" height="40" rx="7" fill="#F3B85C" /><path d="M-15 -12 L4 -12" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </g>)}
    <circle cx="140" cy="140" r="132" fill="none" stroke="#fff" strokeWidth="4" opacity=".5" />
  </svg>;
}
/** Old-film speckles and scratches, different on every frame but the same on every render. */
export function Grain({frame}: {frame: number}) {
  const r = (n: number) => {const s = Math.sin(n * 91.7 + frame * 13.37) * 43758.5; return s - Math.floor(s);};
  return <svg width="540" height="960" style={{position: 'absolute', left: 0, top: 0, opacity: .45}}>
    {Array.from({length: 70}, (_, i) => <circle key={i} cx={r(i) * 540} cy={r(i + 99) * 960} r={.6 + r(i + 7) * 1.8} fill={i % 2 ? '#2a1a08' : '#fff3d0'} />)}
    {[0, 1].map(i => <rect key={i} x={r(i + 400) * 540} y="0" width="1.2" height="960" fill="#fff3d0" opacity={r(i + 5)} />)}
  </svg>;
}
