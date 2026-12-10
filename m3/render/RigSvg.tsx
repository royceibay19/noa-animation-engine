import React from 'react';
import {WardrobeSystem, noaDesign, getCharacter} from './v4';
import type {Pose} from '../rig/performer.ts';
import type {Limb} from '../rig/skeleton.ts';

// Port of V4 Noa2D / CastCharacter drawing, driven by a rig Pose. At the reference pose it draws exactly like V4.
const INK = '#1C1818';
const f = (n: number) => +n.toFixed(2);
const curve = (l: {root: {x: number; y: number}; ctrl: {x: number; y: number}; end: {x: number; y: number}}) => `M${f(l.root.x)} ${f(l.root.y)} Q${f(l.ctrl.x)} ${f(l.ctrl.y)} ${f(l.end.x)} ${f(l.end.y)}`;

function Limbs({pose, cast = false}: {pose: Pose; cast?: boolean}) {
  const {legs, arms} = pose;
  // V4 cast legs curve 1 unit wider than Noa's (ctrl x 168/232 vs 169/231).
  const legCurve = (s: 'L' | 'R') => cast ? curve({...legs[s], ctrl: {x: legs[s].ctrl.x + (s === 'L' ? -1 : 1), y: legs[s].ctrl.y}}) : curve(legs[s]);
  return <>
    {(['L', 'R'] as const).map(s => <g key={'leg' + s}>
      <path d={legCurve(s)} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <ellipse cx={f(legs[s].end.x + (s === 'L' ? -7 : 7))} cy={f(legs[s].end.y + 2)} rx={15} ry={6} fill={INK} />
    </g>)}
    {(['L', 'R'] as const).map(s => <g key={'arm' + s}>
      <path d={curve(arms[s])} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <circle cx={f(arms[s].end.x)} cy={f(arms[s].end.y)} r={14} fill={INK} />
    </g>)}
  </>;
}
/** Forearm + hand redrawn over the shirt when the hand is in front of the torso (V4 always drew arms behind). */
function FrontHands({pose}: {pose: Pose}) {
  return <>{(['L', 'R'] as const).filter(s => pose.handFront[s]).map(s => {
    const a: Limb = pose.arms[s];
    return <g key={s}><path d={`M${f(a.joint.x)} ${f(a.joint.y)} L${f(a.end.x)} ${f(a.end.y)}`} stroke={INK} strokeWidth={6} strokeLinecap="round" /><circle cx={f(a.end.x)} cy={f(a.end.y)} r={14} fill={INK} /></g>;
  })}</>;
}

const bodyXf = (pose: Pose) => `translate(${f(pose.xf.dx)},${f(pose.xf.dy)}) rotate(${f(pose.xf.lean)},200,550)`;
const squash = (pose: Pose) => `translate(200,0) scale(${f(pose.xf.bs)},1) translate(-200,0)`;
const faceXf = (yaw: number, k = 24) => `translate(${f(200 + yaw * k)},0) scale(${f(1 - Math.abs(yaw) * .24)},1) translate(-200,0)`;

function NoaShirt() {
  const shirt = noaDesign.wardrobe.shirtColor, trim = noaDesign.wardrobe.trimColor, star = noaDesign.wardrobe.starColor;
  return <>
    <path d="M160 215 Q200 202 240 215 L278 259 L252 283 L244 268 L260 355 Q262 385 200 387 Q138 385 140 355 L156 268 L148 283 L122 259 Z" fill={shirt} stroke={INK} strokeWidth="7" strokeLinejoin="round" />
    <path d="M245 305 L255 356 Q252 379 200 382 Z" fill="#000000" opacity="0.13" />
    <path d="M170 215 Q200 260 230 215" fill="none" stroke={INK} strokeWidth="13" />
    <path d="M170 215 Q200 260 230 215" fill="none" stroke={trim} strokeWidth="8" />
    <path d="M128 253 L150 270 M250 270 L272 253" fill="none" stroke={trim} strokeWidth="8" />
    <path d="M211 270 H245 L244 301 L228 311 L211 301 Z" fill={shirt} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M228 275 L232 284 L242 285 L235 292 L237 302 L228 297 L219 302 L221 292 L214 285 L224 284 Z" fill={star} stroke={INK} strokeWidth="2" strokeLinejoin="round" />
    <path d="M149 362 Q200 382 251 362" fill="none" stroke={INK} strokeWidth="2.5" strokeDasharray="7 5" strokeLinecap="round" />
  </>;
}

function NoaHead({pose}: {pose: Pose}) {
  const fc = pose.face, eyeH = pose.blink;
  const brow = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${f(y0)} Q${(x0 + x1) / 2} ${f(Math.min(y0, y1) - 7)} ${x1} ${f(y1)}`;
  const open = pose.mouth.speaking ? pose.mouth.open : fc.openMouth ? .12 : 0; // matches V4's mouth size for shocked/fear
  return <g transform={`rotate(${f(pose.headTilt)},200,210)`}>
    <defs><radialGradient id="noaFaceGloss" cx="35%" cy="28%" r="78%"><stop offset="0" stopColor="#FFFFFF" /><stop offset=".55" stopColor="#FFFDFB" /><stop offset=".82" stopColor="#F1EDF3" /><stop offset="1" stopColor="#C9C2D2" /></radialGradient><linearGradient id="noaHairGloss" x1="0%" y1="0%" x2="70%" y2="100%"><stop offset="0" stopColor="#66616D" /><stop offset=".45" stopColor="#302D36" /><stop offset="1" stopColor="#17161B" /></linearGradient><radialGradient id="noaEyeGloss" cx="30%" cy="20%" r="85%"><stop offset="0" stopColor="#555963" /><stop offset=".48" stopColor={INK} /><stop offset="1" stopColor="#08090c" /></radialGradient></defs>
    <path d="M155 64 Q145 44 117 35 Q151 13 184 46 Q182 22 166 9 Q207 3 221 43 Q246 14 279 34 Q250 46 243 67 Z" fill="url(#noaHairGloss)" stroke={INK} strokeWidth="7" strokeLinejoin="round" />
    <circle cx="200" cy="130" r="94" fill="url(#noaFaceGloss)" stroke={INK} strokeWidth="9" />
    <path d="M126 94 Q139 59 177 49" fill="none" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" opacity=".82" />
    <path d="M111 139 Q135 204 217 219 Q126 225 111 139" fill="#B8AFC7" opacity="0.16" />
    <g transform={faceXf(pose.yaw)}>
      <path d={brow(150, fc.b0, 180, fc.b1)} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      <path d={brow(220, fc.b2, 250, fc.b3)} fill="none" stroke={INK} strokeWidth="6" strokeLinecap="round" />
      {[-1, 1].map(side => <g key={side} transform={`translate(${f(200 + side * 32 + pose.gaze.x * 4)},${f(120 + pose.gaze.y * 2)}) scale(1,${f(eyeH)})`}>
        <ellipse cx="0" cy="7" rx="12" ry={f(fc.eye)} fill="url(#noaEyeGloss)" /><ellipse cx="-4" cy="0" rx="3.4" ry="4.2" fill="#ffffff" opacity=".88" /><circle cx="4" cy="13" r="1.6" fill="#c9d6e8" opacity=".55" />
        <path d={`M-23 -4 Q0 ${f(fc.lid)} 23 -4`} fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
      </g>)}
      {open > 0 ? <g>
        <ellipse cx="200" cy="168" rx={f(pose.mouth.speaking ? Math.max(5, Math.min(28, fc.width * pose.mouth.width)) : fc.width)} ry={f(4 + open * 12)} fill={noaDesign.mouth.innerColor} stroke={INK} strokeWidth="4" />
        <ellipse cx="200" cy={f(168 + open * 5)} rx="10" ry={f(open * 4)} fill={noaDesign.mouth.tongueColor} />
      </g> : <path d={`M184 168 Q200 ${f(fc.mouth)} 216 168`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />}
    </g>
  </g>;
}

function CastHead({pose, c}: {pose: Pose; c: ReturnType<typeof getCharacter>}) {
  const fc = pose.face;
  const d = (v: number, base: number) => v - base;
  const eyeRy = (c.eyes === 'sleepy' ? 7 : 17) * Math.max(.4, fc.eye / 16) * pose.blink;
  const k = Math.max(0, Math.min(1, (fc.mouth - 158) / 13)), happy = Math.max(0, fc.mouth - 171);
  const ends = 180 - 10 * k, ctrl = Math.min(205, 164 + 26 * k + happy * .6);
  const open = pose.mouth.speaking ? pose.mouth.open : fc.openMouth ? .6 : 0;
  return <g transform={`rotate(${f(pose.headTilt)},200,210)`}>
    {c.hair === 'long' && <path d="M110 115 Q90 20 200 22 Q310 20 290 115 L300 245 L100 245 Z" fill={c.hairColor} strokeWidth="7" />}
    {c.head === 'square' ? <rect x="112" y="36" width="176" height="188" rx="40" fill={c.skin} strokeWidth="9" /> : <ellipse cx="200" cy="130" rx={c.head === 'oval' ? 78 : 94} ry="94" fill={c.skin} strokeWidth="9" />}
    {c.hair === 'short' && <path d="M122 105 Q100 25 190 24 Q285 18 278 103 L235 62 L195 85 L155 60 Z" fill={c.hairColor} strokeWidth="7" />}
    {c.hair === 'curly' && [-60, -30, 0, 30, 60].map(x => <circle key={x} cx={200 + x} cy={43 + Math.abs(x) * .25} r="26" fill={c.hairColor} strokeWidth="5" />)}
    {c.hair === 'long' && <path d="M108 110 Q90 22 200 22 Q310 22 292 110 Q235 86 200 50 Q165 90 108 110Z" fill={c.hairColor} strokeWidth="7" />}
    <g transform={faceXf(pose.yaw, 18)}>
      <path d={`M151 ${f(93 + d(fc.b0, 89))} Q168 ${f(Math.min(93 + d(fc.b0, 89), 93 + d(fc.b1, 89)) - 7)} 185 ${f(93 + d(fc.b1, 89))}`} fill="none" strokeWidth="5" />
      <path d={`M215 ${f(93 + d(fc.b2, 89))} Q232 ${f(Math.min(93 + d(fc.b2, 89), 93 + d(fc.b3, 92)) - 7)} 249 ${f(93 + d(fc.b3, 92))}`} fill="none" strokeWidth="5" />
      {[-1, 1].map(s => <g key={s} transform={`translate(${f(200 + s * 32 + pose.gaze.x * 3)},${f(120 + pose.gaze.y * 2)})`}>
        <ellipse cy="7" rx="11" ry={f(eyeRy)} fill={INK} />
        {c.glasses && <rect x="-26" y="-17" width="52" height="48" rx="10" fill="none" strokeWidth="4" />}
      </g>)}
      {c.glasses && <path d="M194 120 H206" strokeWidth="4" />}
      {open > 0 ? <ellipse cx="200" cy="174" rx="17" ry={f(4 + 12 * open)} fill="#702626" strokeWidth="4" />
        : <path d={`M${f(184 - 2 * k)} ${f(ends)} Q200 ${f(ctrl)} ${f(216 + 2 * k)} ${f(ends)}`} fill="none" strokeWidth="4" />}
    </g>
  </g>;
}

export function RigSvg({pose, character}: {pose: Pose; character: string}) {
  if (character === 'noa') {
    return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">
      <g transform={bodyXf(pose)}>
        <g transform={squash(pose)}><Limbs pose={pose} /><NoaShirt /><FrontHands pose={pose} /></g>
        <NoaHead pose={pose} />
      </g>
    </svg>;
  }
  const c = getCharacter(character);
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" width="800" height="1200">
    <g transform={`translate(200,556) scale(${c.height}) translate(-200,-556)`} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      <g transform={bodyXf(pose)}>
        <g transform={squash(pose)}><Limbs pose={pose} cast />
          <WardrobeSystem outfit={c.outfit ?? 'tshirt'} color={c.shirt} trimColor={c.trimColor ?? ((!c.outfit || c.outfit === 'tshirt') ? '#E9DFCA' : undefined)} jerseyNumber={c.jerseyNumber} />
          <FrontHands pose={pose} /></g>
        <CastHead pose={pose} c={c} />
      </g>
    </g>
  </svg>;
}
