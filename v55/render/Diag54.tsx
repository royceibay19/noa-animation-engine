// V5.5 DIAGNOSTIC (reproduces the V5.4 walk, unchanged code): orthographic picture-plane view of the baked M4/V5.4
// performer pose drawn by the unchanged V5.3 character renderer, with markers on the rig's 'L' / 'R' hands and feet,
// ground grid, velocity / yaw / gait phase readout. Used to diagnose - not a production renderer.
import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {bake, poseAt} from '../../m4/rig/performer.ts';
import {RigSvg53} from '../../v53/render/Character53';
import {entryAt} from '../../v53/render/cast53';

export type DiagPath = {f: number; x: number; z: number}[];
const PX = 260;                 // pixels per metre (picture plane)
const W = 1080, GROUND = 1500, FIG_H = 2.4 * PX * .8, FIG_W = 1.6 * PX * .8;   // billboard 1.6 x 2.4 m at scale .8

export function Diag54({character, path, frames, label}: {character: string; path: DiagPath; frames: number; label: string}) {
  const f = useCurrentFrame();
  const b = useMemo(() => bake({fps: 30, frames, props: [], actors: [{id: 'a', character, scale: .8, height: 1, seed: 7, path, emotions: [], actions: [], surface: 'ground'}]} as never), [character, path, frames]);
  const pose = poseAt(b, 'a', Math.min(f, frames)) as never as {root: number[]; arms: Record<string, {end: {x: number; y: number}}>; legs: Record<string, {end: {x: number; y: number}}>; yaw: number; xf: {dx: number; dy: number}};
  const vx = b.vx.a[Math.min(f, frames)] ?? 0, ph = (b.phase.a[Math.min(f, frames)] ?? 0) % 1;
  const cx = W / 2 + pose.root[0] * PX, top = GROUND - FIG_H * (556 / 600) - pose.root[1] * PX;   // svg feet line y=556 of 600
  const toScreen = (q: {x: number; y: number}) => ({x: cx - FIG_W / 2 + (q.x + pose.xf.dx) / 400 * FIG_W, y: top + (q.y + pose.xf.dy) / 600 * FIG_H});
  const dot = (q: {x: number; y: number}, c: string, t: string) => {const s = toScreen(q); return <g key={t}><circle cx={s.x} cy={s.y} r={16} fill={c} stroke="#000" strokeWidth={3} /><text x={s.x} y={s.y + 7} fontSize={20} fontWeight={900} textAnchor="middle" fill="#fff">{t}</text></g>;};
  return <AbsoluteFill style={{background: '#e9e6dc'}}>
    <svg width={W} height={1920} style={{position: 'absolute'}}>
      <rect x={0} y={GROUND} width={W} height={1920 - GROUND} fill="#b9b3a3" />
      {Array.from({length: 21}, (_, i) => <line key={i} x1={W / 2 + (i - 10) * PX / 2} y1={GROUND} x2={W / 2 + (i - 10) * PX / 2} y2={GROUND + 40} stroke="#6b665c" strokeWidth={i % 2 ? 2 : 4} />)}
    </svg>
    <div style={{position: 'absolute', left: cx - FIG_W / 2, top, width: FIG_W, height: FIG_H}}><RigSvg53 pose={pose as never} entry={entryAt({}, 'a', character, f)} /></div>
    <svg width={W} height={1920} style={{position: 'absolute'}}>
      {dot(pose.arms.L.end, '#1f63d6', 'hL')}{dot(pose.arms.R.end, '#e0701a', 'hR')}
      {dot(pose.legs.L.end, '#1f63d6', 'fL')}{dot(pose.legs.R.end, '#e0701a', 'fR')}
    </svg>
    <div style={{position: 'absolute', top: 60, left: 50, right: 50, font: 'bold 44px Arial', color: '#222'}}>{label}</div>
    <div style={{position: 'absolute', top: 130, left: 50, font: '32px monospace', color: '#222', whiteSpace: 'pre'}}>{`frame ${f}   vx ${vx.toFixed(2)} m/s   yaw ${pose.yaw.toFixed(2)}   phase ${ph.toFixed(2)}\nblue = rig 'L' (viewer's left)   orange = rig 'R'`}</div>
  </AbsoluteFill>;
}
