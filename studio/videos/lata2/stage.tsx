// Part 2's stage: a 3D plate, the people where the camera says they stand, what they hold, and arms that reach in front of things.
import React from 'react';
import {AbsoluteFill, Img, useVideoConfig} from 'remotion';
import {draw} from '../lata/cast.tsx';
import type {Name, Mood} from '../lata/cast.tsx';
import {pose} from '../../lib/rig.ts';
import type {Key, Point} from '../../lib/rig.ts';

export type Box = {left: number; top: number; width: number; height: number; blur?: number};
/** A thing in a hand, sized in the character's drawing units (400 x 600), centred on the hand then moved by dx, dy. */
export type Prop = {src: string; w: number; h: number; dx?: number; dy?: number; rot?: number; grip?: boolean};
export type Person = {
  who: Name; box: Box; face: NonNullable<Key['face']>; arms?: Key['arms']; sit?: boolean; flip?: boolean; turn?: number; walk?: number;
  talk?: number; dx?: number; dy?: number; tilt?: number; dim?: number; tear?: number; blur?: number;
  lh?: Point; rh?: Point; le?: Point; re?: Point; hold?: {l?: Prop; r?: Prop};
  /** An arm drawn over what stands in front of him: where the hand is, in his drawing units, and what it holds. */
  over?: {l?: {to: Point; prop?: Prop}; r?: {to: Point; prop?: Prop}};
};
export type Shot = {
  bg: string; fg?: string; people: Person[]; mood?: Mood; tone?: string; dim?: number;
  zoom?: number; fx?: number; fy?: number; filter?: string; roll?: number;
  /** Drawn in the room behind the people, between them and the foreground, or in front of everything (1080 x 1920). */
  behind?: React.ReactNode; middle?: React.ReactNode; front?: React.ReactNode; screen?: React.ReactNode;
};

export const uri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const INK = '#1B1526';

export function Stage({s, t}: {s: Shot; t: number}) {
  const {width, height} = useVideoConfig(), k = width / 1080;
  const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width, height};
  const at = (x: number, y: number, w: number, h: number): React.CSSProperties => ({position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k});
  const layer = (n: React.ReactNode) => n ? <svg style={full} viewBox="0 0 1080 1920">{n}</svg> : null;
  const posed = s.people.map(p => {
    const seed = p.who.length, unit = p.box.width / 400, left = p.box.left + (p.dx ?? 0);
    const q = pose([{at: 0, face: p.face, arms: p.arms ?? 'rest'}], t, {sit: p.sit, seed, walk: p.walk});
    const drawn = {...q, tilt: q.tilt + (p.tilt ?? 0), bob: q.bob + (p.dy ?? 0), blink: (t + seed * .7) % 3.1 < .11,
      ...(p.lh && {lh: p.lh}), ...(p.rh && {rh: p.rh}), ...(p.le && {le: p.le}), ...(p.re && {re: p.re})};
    // an arm that is drawn later, over the table, is folded away on the card
    if (p.over?.l) Object.assign(drawn, {le: [146, 322], lh: [150, 326]});
    if (p.over?.r) Object.assign(drawn, {re: [254, 322], rh: [250, 326]});
    const px = (x: number, y: number): Point => [left + x * unit, p.box.top + y * unit];
    return {p, q: drawn, unit, left, px};
  });
  const thing = (pr: Prop, [x, y]: Point, unit: number, key: string, filter?: string) => {
    const cx = x + (pr.dx ?? 0) * unit, cy = y + (pr.dy ?? 0) * unit;
    return <React.Fragment key={key}>
      <Img src={pr.src} style={{...at(cx - pr.w * unit / 2, cy - pr.h * unit / 2, pr.w * unit, pr.h * unit), transform: `rotate(${pr.rot ?? 0}deg)`, filter}} />
      {pr.grip !== false && <div style={{...at(x - 13 * unit, y - 13 * unit, 26 * unit, 26 * unit), borderRadius: '50%', background: INK}} />}
    </React.Fragment>;
  };
  const z = s.zoom ?? 1;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <div style={{...full, filter: s.filter, transform: `scale(${z}) rotate(${s.roll ?? 0}deg)`, transformOrigin: `${(s.fx ?? 540) * k}px ${(s.fy ?? 960) * k}px`}}>
      <Img src={s.bg} style={full} />
      {layer(s.behind)}
      {posed.map(({p, q, unit, left, px}, i) => {
        const dim = (s.dim ?? .92) * (p.dim ?? 1), blur = p.blur ?? 0;
        return <React.Fragment key={p.who + i}>
          {!p.sit && q.feet.map((f, n) => { const [fx, fy] = px(f[0] + (n ? 9 : -9), f[1]); return <div key={n} style={{...at(fx - 62 * unit, fy - 13 * unit, 124 * unit, 30 * unit), background: 'radial-gradient(closest-side, rgba(8,3,0,.7), rgba(8,3,0,.3) 55%, transparent)'}} />; })}
          <Img src={uri(draw(p.who, q, s.mood ?? 'warm', 'left', p.talk))} style={{...at(left, p.box.top, p.box.width, p.box.height),
            transform: `rotate(${p.turn ?? 0}deg)${p.flip ? ' scaleX(-1)' : ''}`, transformOrigin: p.flip ? '50% 50%' : '50% 94%',
            filter: `brightness(${dim})${blur ? ` blur(${blur * k}px)` : ''} drop-shadow(${-7 * k}px ${9 * k}px ${14 * k}px rgba(12,5,0,.45))`}} />
          {p.hold?.l && thing(p.hold.l, px(q.lh[0], q.lh[1] + q.bob), unit, 'l', `brightness(${dim})`)}
          {p.hold?.r && thing(p.hold.r, px(q.rh[0], q.rh[1] + q.bob), unit, 'r', `brightness(${dim})`)}
          {p.tear !== undefined ? <svg style={at(px(128, 0)[0], p.box.top + (198 + q.bob + 46 * p.tear) * unit, 44 * unit, 60 * unit)} viewBox="0 0 44 60">
            <path d="M22 4 q-19 28 0 40 q21 -8 0 -40 Z" fill="#8FD6FA" stroke="#17121F" strokeWidth="4" /><circle cx="18" cy="32" r="4" fill="#fff" /></svg> : null}
        </React.Fragment>;
      })}
      {layer(s.middle)}
      {s.fg && <Img src={s.fg} style={full} />}
      {posed.flatMap(({p, q, unit, px}, i) => (['l', 'r'] as const).map(side => {
        const a = p.over?.[side];
        if (!a) return null;
        const [sx, sy] = px(200 + (side === 'l' ? -56 : 56), 322 + q.bob), [hx, hy] = px(...a.to);
        const ex = (sx + hx) / 2 + (side === 'l' ? -34 : 34) * unit, ey = Math.max(sy, hy) + 26 * unit;
        return <React.Fragment key={p.who + i + side}>
          <svg style={full} viewBox="0 0 1080 1920"><path d={`M${sx} ${sy} Q${ex} ${ey} ${hx} ${hy}`} fill="none" stroke={INK} strokeWidth={14 * unit} strokeLinecap="round" /><circle cx={hx} cy={hy} r={17 * unit} fill={INK} /></svg>
          {a.prop && thing(a.prop, [hx, hy], unit, 'p')}
        </React.Fragment>;
      }))}
      {layer(s.front)}
    </div>
    <AbsoluteFill style={{background: s.tone ?? '#ffb060', mixBlendMode: 'soft-light', opacity: .24}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 72% at 50% 44%, transparent 58%, rgba(10,4,0,.46) 100%)'}} />
    {layer(s.screen)}
  </AbsoluteFill>;
}
