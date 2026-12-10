// V5.6 fallback narrator inset: the APPROVED Noa drawing (unchanged M3 RigSvg), head and shoulders in a small round
// frame, only during the shots whose narrator plan says "inset" (story.narrator56.inset.segments). Same performer as
// every other actor: lip sync from the narration word timestamps, blinks, breathing, expressions. Eases in / out over
// 6 frames at a segment edge that is not shared with the next / previous inset segment.
import React from 'react';
import {interpolate} from 'remotion';
import {RigSvg} from '../../m3/render/RigSvg';
import {bake, poseAt} from '../../v55/rig/performer55.ts';
import type {Baked} from '../../v55/rig/performer55.ts';
import {INSET, INSET_R} from '../narrator/narrator56.ts';
import type {Narrator56} from '../narrator/narrator56.ts';

const W = 1080, H = 1920;
const cache = new Map<string, Baked>();
export function NarratorInset56({story, frame}: {story: {id: string; durationInFrames: number; narrator56?: Narrator56}; frame: number}) {
  const N = story.narrator56;
  if (!N?.inset?.actor) return null;
  const i = N.inset.segments.findIndex(s => frame >= s.from && frame < s.to);
  if (i < 0) return null;
  const seg = N.inset.segments[i], prev = N.inset.segments[i - 1], next = N.inset.segments[i + 1];
  const key = story.id + '|' + JSON.stringify(N.inset.segments);
  let b = cache.get(key);
  if (!b) {b = bake({fps: 30, frames: story.durationInFrames, actors: [N.inset.actor], props: []} as never); cache.set(key, b);}
  const pose = poseAt(b, 'narr-inset', frame);
  const joinedIn = prev && prev.to === seg.from && prev.corner === seg.corner, joinedOut = next && next.from === seg.to && next.corner === seg.corner;
  const k = Math.min(joinedIn ? 1 : interpolate(frame, [seg.from, seg.from + 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
    joinedOut ? 1 : interpolate(frame, [seg.to - 6, seg.to], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const c = INSET[seg.corner], d = INSET_R * 2 * H;
  return <div style={{position: 'absolute', left: c.x * W - d / 2, top: c.y * H - d / 2, width: d, height: d, borderRadius: '50%', overflow: 'hidden',
    background: 'radial-gradient(circle at 50% 40%, #fdf6e3 0%, #e9dcc0 70%, #d7c7a6 100%)', border: '7px solid #fff', boxShadow: '0 8px 0 #1118, 0 0 0 4px #111',
    opacity: k, transform: `scale(${.85 + .15 * k})`}}>
    {/* drawing space 400 x 600: head (centre y 130, r 94) + shoulders; crop x 60..340, y 10..290 */}
    <div style={{position: 'absolute', left: -60 * d / 280, top: -10 * d / 280, width: 400 * d / 280, height: 600 * d / 280}}>
      <div style={{transform: `scale(${(400 * d / 280) / 800})`, transformOrigin: '0 0', width: 800, height: 1200}}><RigSvg pose={pose as never} character="noa" /></div>
    </div>
  </div>;
}
