// A shot built from a path-traced 3D plate (see blender/sets.py): the room behind, the characters where the
// same camera says they stand, then whatever is in front of them.
import React from 'react';
import {AbsoluteFill, Img, useVideoConfig} from 'remotion';
import {draw} from './cast.tsx';
import type {Name, Mood} from './cast.tsx';
import {pose} from '../../lib/rig.ts';
import type {Key} from '../../lib/rig.ts';
import layout from './plates/layout.json';
import hookBg from './plates/hook-bg.png';
import careBg from './plates/care-bg.png';
import careFg from './plates/care-fg.png';
import letterBg from './plates/letter-bg.png';
import letterFg from './plates/letter-fg.png';
import struggleBg from './plates/struggle-bg.png';
import struggleFg from './plates/struggle-fg.png';
import yearBg from './plates/year-bg.png';
import hookFg from './plates/hook-fg.png';
import yearFg from './plates/year-fg.png';
import openBg from './plates/open-bg.png';
import openFg from './plates/open-fg.png';
import tinPng from './plates/tin.png';
import soloBg from './plates/solo-bg.png';
import wideBg from './plates/wide-bg.png';
import wideFg from './plates/wide-fg.png';
import cookBg from './plates/cook-bg.png';
import cookFg from './plates/cook-fg.png';
import nightBg from './plates/night-bg.png';
import nightFg from './plates/night-fg.png';
import condoBg from './plates/condo-bg.png';
import condoFg from './plates/condo-fg.png';
import shelfBg from './plates/shelf-bg.png';
import dishBg from './plates/dish-bg.png';
import pryBg from './plates/pry-bg.png';
import pryFg from './plates/pry-fg.png';
export const PLATES = {hook: [hookBg, hookFg], care: [careBg, careFg], letter: [letterBg, letterFg], struggle: [struggleBg, struggleFg], year: [yearBg, yearFg], open: [openBg, openFg],
  solo: [soloBg], wide: [wideBg, wideFg], cook: [cookBg, cookFg], night: [nightBg, nightFg], condo: [condoBg, condoFg], shelf: [shelfBg], dish: [dishBg], pry: [pryBg, pryFg]} as Record<string, string[]>;

type Spot = {x: number; y: number; size: number};
type Box = {left: number; top: number; width: number; height: number; blur: number};
type Shot = {people: Partial<Record<Name, Box>>; spots?: Record<string, Spot>};
export type Cast = {who: Name; face: Key['face']; arms: Key['arms']; sit?: boolean; turn?: number; holds?: 'tin' | 'letter' | 'spoon'; flip?: boolean};
export type Plan = {bg: string; fg?: string; mood: Mood; people: Cast[]; lit: 'left' | 'right'; dim: number; tone: string};

/** Who is in each shot and what they are doing. Listed back to front. */
export const PLANS: Record<string, Plan> = {
  hook: {bg: hookBg, fg: hookFg, lit: 'left', dim: .9, mood: 'warm', tone: '#ffb060', people: [
    {who: 'ben', face: 'laugh', arms: 'chin', turn: 4}, {who: 'riza', face: 'laugh', arms: 'chin', turn: -4}, {who: 'christian', face: 'sad', arms: 'hold', holds: 'tin'}]},
  care: {bg: careBg, lit: 'left', dim: .9, fg: careFg, mood: 'warm', tone: '#ffa850', people: [
    {who: 'pilar', face: 'laugh', arms: 'lap', sit: true, turn: 3}, {who: 'christian', face: 'happy', arms: 'lap', holds: 'spoon', flip: true}]},
  letter: {bg: letterBg, lit: 'left', dim: .9, fg: letterFg, mood: 'warm', tone: '#ffc080', people: [{who: 'kapitan', face: 'think', arms: 'hold', holds: 'letter'}]},
  struggle: {bg: struggleBg, lit: 'left', dim: .98, fg: struggleFg, mood: 'day', tone: '#ffb870', people: [{who: 'christian', face: 'think', arms: 'hold'}]},
  year: {bg: yearBg, fg: yearFg, lit: 'left', dim: .82, mood: 'night', tone: '#8090ff', people: [{who: 'christian', face: 'sad', arms: 'lap'}]},
  open: {bg: openBg, lit: 'left', dim: .85, fg: openFg, mood: 'night', tone: '#ffb050', people: [{who: 'christian', face: 'shocked', arms: 'cheer'}]},
};

const uri = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const LETTER = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400"><path d="M10 8 H290 V392 H10 Z" fill="#FBF3DC" stroke="#17121F" stroke-width="8"/><text x="150" y="62" text-anchor="middle" font-family="Arial Black, Arial" font-size="30" fill="#3A2418">SULAT NI LOLA</text>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<path d="M40 ${110 + i * 28} H${i % 3 === 2 ? 190 : 260}" stroke="#8A7A6A" stroke-width="7" stroke-linecap="round"/>`).join('')}</svg>`);
const SPOON = uri('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="80" viewBox="0 0 300 80"><path d="M96 34 L288 30 Q298 40 288 50 L96 46 Z" fill="#D8DCE4" stroke="#17121F" stroke-width="7" stroke-linejoin="round"/><ellipse cx="62" cy="40" rx="50" ry="28" fill="#E8ECF4" stroke="#17121F" stroke-width="7"/><ellipse cx="62" cy="36" rx="34" ry="16" fill="#F2D88A"/></svg>');
const PORTRAIT = uri(draw('pilar', pose([{at: 0, face: 'happy', arms: 'lap'}], .4), 'warm', 'left')
  .replace('width="800" height="1200" viewBox="0 0 400 600">', 'width="480" height="760" viewBox="80 0 240 380" preserveAspectRatio="xMidYMid slice"><rect x="0" y="0" width="400" height="600" fill="#D8C4A0"/>'));
const at = (x: number, y: number, w: number, h: number, k: number): React.CSSProperties => ({position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k});

export type Words = {text: string; start: number; end: number}[];
/** What moves at one moment of an animated shot. */
export type Act = {face?: Key['face']; dy?: number; tilt?: number; talk?: number; dim?: number; blur?: number; tear?: number; walk?: number};
export type Live = {t: number; zoom: number; fx: number; fy: number; act: Partial<Record<Name, Act>>; dx?: number; shake?: number; arm?: {who: Name; hand: [number, number]; tip: [number, number]}; photo?: [number, number, number, number]};
export const ease = (u: number) => {const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v);};
/** A short bump that dies away, for the hit of a big word. */
export const bump = (t: number, at: number) => t < at ? 0 : Math.exp(-(t - at) * 7) * Math.min(1, (t - at) * 20);

/** The test passage, "At kay Christian... ang lata. Tawa sila nang tawa. Ako, hindi makatingin.": timed from the narration. */
export function clipAt(t: number, words: Words): {shot: string; live: Live} {
  const find = (w: string, after = 0) => words.find(x => x.start >= after && x.text.toLowerCase().replace(/[^a-z]/g, '') === w)!;
  const lata = find('lata', 36), laugh = find('tawa', lata.start), me = find('ako', laugh.start), look = find('makatingin', me.start);
  const word = words.find(w => t >= w.start && t < w.end);
  if (t < laugh.start - .08) {
    const talk = word ? .2 + .8 * Math.abs(Math.sin((t - word.start) * 15)) : 0;
    return {shot: 'letter', live: {t, zoom: 1.02 + .1 * ease((t - 36.9) / 2.9) + .035 * bump(t, lata.start), fx: 540, fy: 720,
      act: {kapitan: {talk, face: t >= lata.start ? 'sad' : 'think', tilt: t >= lata.start ? 4 : 0}}}};
  }
  const laughing = (phase: number): Act => ({face: Math.floor((t + phase) * 6) % 4 ? 'laugh' : 'happy', dy: -Math.abs(Math.sin((t + phase) * 13)) * 16, tilt: Math.sin((t + phase) * 9) * 5});
  const close = ease((t - (me.start - .1)) / 2);
  return {shot: 'hook', live: {t, zoom: 1 + .04 * ease((t - laugh.start) / 2) + .34 * close, fx: 540, fy: 640,
    act: {ben: {...laughing(0), dim: 1 - .3 * close, blur: 6 * close}, riza: {...laughing(.23), dim: 1 - .3 * close, blur: 6 * close},
      christian: {face: t < laugh.start + .45 ? 'think' : 'sad', tilt: 9 * ease((t - me.start) / .7), dy: 8 * close, tear: ease((t - look.start) / .9)}}}};
}

export function PlateShot({id, now, words}: {id: string; now?: number; words?: Words}) {
  if (id === 'clip') {const {shot, live} = clipAt(now!, words!); return <Picture id={shot} live={live} />;}
  return <Picture id={id} />;
}

export function Picture({id, live, plan: own}: {id: string; live?: Live; plan?: Plan}) {
  const {width, height} = useVideoConfig(), k = width / 1080;
  const plan = own ?? PLANS[id], shot = (layout as Record<string, Shot>)[id];
  const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width, height};
  const tin = shot.spots?.tin, glow = shot.spots?.glow;
  // the camera pushes in: the room least, the people more, what is near the lens most
  const push = (amount: number): React.CSSProperties => {
    const z = 1 + ((live?.zoom ?? 1) - 1) * amount;
    return {position: 'absolute', left: 0, top: 0, width, height, transform: `scale(${z})`, transformOrigin: `${(live?.fx ?? 540) * k}px ${(live?.fy ?? 960) * k}px`};
  };
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <div style={push(.75)}><Img src={plan.bg} style={full} />
      {/* her picture, drawn properly when the camera is close to it */}
      {live?.photo && <Img src={PORTRAIT} style={{...at(...live.photo, k), filter: 'brightness(.82) sepia(.25)'}} />}</div>
    <div style={push(1)}><AbsoluteFill style={{transform: `translateX(${(live?.dx ?? 0) * k}px)`}}>
    {tin && <Img src={tinPng} style={{...at(tin.x - tin.size * .7, tin.y - tin.size * 1.15, tin.size * 1.4, tin.size * 1.4, k), transform: `rotate(${live?.shake ?? 0}deg)`, transformOrigin: '50% 80%'}} />}
    {plan.people.map(c => {
      const box = shot.people[c.who]!, unit = box.width / 400, act = live?.act[c.who] ?? {};
      const t = live?.t ?? .4, seed = c.who.length;
      const q = pose([{at: 0, face: act.face ?? c.face, arms: c.arms}], t, {sit: c.sit, seed, walk: act.walk});
      const p = {...q, tilt: q.tilt + (act.tilt ?? 0), bob: q.bob + (act.dy ?? 0), blink: live ? (t + seed * .7) % 3.1 < .11 : false};
      // a card pixel of the drawing, on the screen
      const px = (x: number, y: number) => [box.left + x * unit, box.top + y * unit];
      if (live?.arm?.who === c.who) Object.assign(p, p.lh[0] > p.rh[0] ? {lh: [256, 322]} : {rh: [256, 322]});
      const [hx, hy] = px(200, 414), [rx, ry] = px(p.rh[0], p.rh[1]);
      return <React.Fragment key={c.who}>
        {!c.sit && p.feet.map((f, i) => { const [fx, fy] = px(f[0] + (i ? 9 : -9), f[1]); return <div key={i} style={{...at(fx - 62 * unit, fy - 13 * unit, 124 * unit, 30 * unit, k), background: 'radial-gradient(closest-side, rgba(8,3,0,.75), rgba(8,3,0,.35) 55%, transparent)'}} />; })}
        <Img src={uri(draw(c.who, {...p, ...(c.holds === 'spoon' ? (p.lh[0] > p.rh[0] ? {lh: [256, 322] as [number, number]} : {rh: [256, 322] as [number, number]}) : {})}, plan.mood, plan.lit, act.talk))} style={{...at(box.left, box.top, box.width, box.height, k),
          transform: `rotate(${c.turn ?? 0}deg)${c.flip ? ' scaleX(-1)' : ''}`, transformOrigin: c.flip ? '50% 50%' : '50% 94%', filter: `brightness(${plan.dim * (act.dim ?? 1)}) ${box.blur + (act.blur ?? 0) > .6 ? `blur(${(box.blur + (act.blur ?? 0)) * k}px) ` : ''}drop-shadow(${-7 * k}px ${9 * k}px ${14 * k}px rgba(12,5,0,.45))`}} />
        {c.holds === 'tin' && <><Img src={tinPng} style={at(hx - 100 * unit, hy - 118 * unit, 200 * unit, 200 * unit, k)} />
          {/* his fingers, round the front of it */}
          {[hx - 68 * unit, hx + 68 * unit].map(x => <div key={x} style={{...at(x - 17 * unit, hy - 17 * unit, 34 * unit, 34 * unit, k), borderRadius: '50%', background: '#1B1526'}} />)}</>}
        {c.holds === 'letter' && <><Img src={LETTER} style={{...at(hx - 56 * unit, hy - 150 * unit, 112 * unit, 150 * unit, k), transform: 'rotate(-3deg)'}} />
          {[hx - 56 * unit, hx + 56 * unit].map(x => <div key={x} style={{...at(x - 16 * unit, hy - 72 * unit, 32 * unit, 32 * unit, k), borderRadius: '50%', background: '#1B1526'}} />)}</>}
        {act.tear ? <svg style={at(box.left + 128 * unit, box.top + (198 + p.bob + 46 * act.tear) * unit, 44 * unit, 60 * unit, k)} viewBox="0 0 44 60">
          <path d="M22 4 q-19 28 0 40 q21 -8 0 -40 Z" fill="#8FD6FA" stroke="#17121F" strokeWidth="4" /><circle cx="18" cy="32" r="4" fill="#fff" /></svg> : null}
      </React.Fragment>;
    })}
    </AbsoluteFill></div>
    <div style={push(1.35)}><AbsoluteFill style={{transform: `translateX(${(live?.dx ?? 0) * k}px)`}}>
    {glow && <div style={{...at(glow.x - 430, glow.y - 620, 860, 700, k), mixBlendMode: 'soft-light', background: 'radial-gradient(ellipse 50% 60% at 50% 88%, rgba(255,190,70,.95), transparent)'}} />}
    {plan.fg && <Img src={plan.fg} style={full} />}
    {plan.people.filter(c => c.holds === 'spoon').map(c => {
      const box = shot.people[c.who]!, unit = box.width / 400, p = pose([{at: 0, face: c.face, arms: c.arms}], .4, {seed: c.who.length});
      // the drawing is mirrored: whichever hand ends up on the screen's left
      // held above the table, between the bowl and her mouth
      const hand = [box.left + 40 * unit, box.top + 362 * unit];
      return <React.Fragment key={c.who}><Img src={SPOON} style={{...at(hand[0] - 128 * unit, hand[1] - 20 * unit, 140 * unit, 37 * unit, k), transform: 'rotate(-6deg)'}} />
        <svg style={at(0, 0, 1080, 1920, k)} viewBox="0 0 1080 1920"><path d={`M${box.left + 144 * unit} ${box.top + 322 * unit} Q${box.left + 96 * unit} ${box.top + 396 * unit} ${hand[0]} ${hand[1]}`} fill="none" stroke="#1B1526" strokeWidth={14 * unit} strokeLinecap="round" /><circle cx={hand[0]} cy={hand[1]} r={17 * unit} fill="#1B1526" /></svg></React.Fragment>;
    })}
    {live?.arm && (() => {
      const a = live.arm, box = shot.people[a.who]!, unit = box.width / 400, sx = box.left + 256 * unit, sy = box.top + 322 * unit;
      const [hx, hy] = a.hand, [tx, ty] = a.tip, len = Math.hypot(hx - tx, hy - ty) + 90, turn = Math.atan2(hy - ty, hx - tx) * 180 / Math.PI;
      return <>
        {/* the spoon's bowl sits at the tip, its handle runs through the hand */}
        <Img src={SPOON} style={{...at(tx - len * .2, ty - len * .133, len, len * .267, k), transform: `rotate(${turn}deg)`, transformOrigin: '20% 50%'}} />
        <svg style={at(0, 0, 1080, 1920, k)} viewBox="0 0 1080 1920"><path d={`M${sx} ${sy} Q${(sx + hx) / 2 + 90} ${(sy + hy) / 2 + 40} ${hx} ${hy}`} fill="none" stroke="#1B1526" strokeWidth={14 * unit} strokeLinecap="round" /><circle cx={hx} cy={hy} r={17 * unit} fill="#1B1526" /></svg>
      </>;
    })()}
    {glow && <div style={{...at(glow.x - glow.size, glow.y - glow.size, glow.size * 2, glow.size * 2, k), mixBlendMode: 'screen', background: 'radial-gradient(closest-side, rgba(255,214,110,.55), rgba(255,170,50,.18) 55%, transparent)'}} />}
    </AbsoluteFill></div>
    {/* one grade over everything, so that drawing and room sit in the same light */}
    <AbsoluteFill style={{background: plan.tone, mixBlendMode: 'soft-light', opacity: .28}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 72% at 50% 44%, transparent 56%, rgba(10,4,0,.5) 100%)'}} />
    <div style={{width, height}} />
  </AbsoluteFill>;
}
