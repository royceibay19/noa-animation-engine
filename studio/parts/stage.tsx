// The 3D canvas with the colour grade on top.
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ThreeCanvas} from '@remotion/three';

/** Colour grade per time of day: warm tint, slightly lifted blacks, dark corners. */
const GRADE: Record<string, {tint: string; amount: number; lift: string; vignette: number; filter?: string; glow?: string}> = {
  day: {tint: '#ffb54a', amount: .22, lift: '#140d04', vignette: .38},
  gold: {tint: '#ffa958', amount: .2, lift: '#0c0618', vignette: .42, filter: 'saturate(1.24) contrast(1.13)', glow: 'radial-gradient(ellipse 75% 45% at 8% 4%, rgba(255,180,90,.3), transparent 70%)'},
  moon: {tint: '#3550c8', amount: .26, lift: '#060818', vignette: .55, filter: 'saturate(1.18) contrast(1.14)'},
  sunny: {tint: '#ffd27a', amount: .06, lift: '#050505', vignette: .16},
  evening: {tint: '#ff7a1e', amount: .34, lift: '#160a06', vignette: .48},
  night: {tint: '#3550c8', amount: .3, lift: '#080a18', vignette: .58},
};
/** The 3D canvas with the colour grade on top. */
export function Stage({time, blur = 0, width, height, dpr, colour = 1, children}: {time: string; blur?: number; width: number; height: number; /** Picture dots for each dot of the screen; left out, the screen decides. */ dpr?: number; /** How much of the tint is left: 0 for black and white. */ colour?: number; children: React.ReactNode}) {
  const g = GRADE[time] ?? GRADE.day, left = colour < 1 ? {opacity: colour} : {};
  return <div style={{position: 'relative', width, height, overflow: 'hidden', background: '#000'}}>
    <svg width="0" height="0" style={{position: 'absolute'}}><filter id="whip-blur" x="-10%" y="0" width="120%" height="100%"><feGaussianBlur stdDeviation={`${blur.toFixed(1)} 0`} edgeMode="duplicate" /></filter></svg>
    <div style={{width, height, filter: `${blur > .5 ? 'url(#whip-blur) ' : ''}${g.filter ?? 'saturate(1.12) contrast(1.04)'}`}}>
      <ThreeCanvas width={width} height={height} shadows camera={{fov: 38, near: .1, far: 80, position: [0, 1.35, 4.5]}} {...(dpr && {dpr})}>
        {children}
      </ThreeCanvas>
    </div>
    {g.glow && <AbsoluteFill style={{background: g.glow, mixBlendMode: 'screen', ...left}} />}
    <AbsoluteFill style={{background: g.tint, opacity: g.amount * colour, mixBlendMode: 'soft-light'}} />
    <AbsoluteFill style={{background: g.lift, mixBlendMode: 'screen', ...left}} />
    <AbsoluteFill style={{background: `radial-gradient(ellipse 85% 70% at 50% 46%, transparent 55%, rgba(18,8,2,${g.vignette}) 100%)`}} />
  </div>;
}
