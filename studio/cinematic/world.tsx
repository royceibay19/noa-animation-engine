// Draws what a scene file names from the studio's own parts: places, props, lights and cast.
import React from 'react';
import {Light} from '../parts/set.tsx';
import {Person} from '../parts/set.tsx';
import {Person3D} from '../parts/person3d.tsx';
import {Gold, Night} from '../parts/looks.tsx';
import {Sky} from '../parts/props/sky.tsx';
import type {Weather} from '../parts/props/sky.tsx';
import {Kitchen, Table, Chair} from '../parts/places/kitchen.tsx';
import {Plaza, Stall, Basket, Crate, Sack, Jar, Barrel} from '../parts/places/mexico.tsx';
import {Champorado} from '../parts/food/halohalo.tsx';
import {CAST_3D} from './names.ts';
import type {StudioPlace, StudioProp, StudioLight, Cast3D, CastFlat} from './names.ts';
import {placeOf} from './v4import.ts';
import type {Actor, Prop, V3} from './format.ts';

const SKY: Record<StudioLight, Weather> = {day: 'morning', golden: 'morning', indoor: 'clear', night: 'night'};
const PLACE: Record<StudioPlace, (p: {t: number; light: StudioLight}) => React.ReactNode> = {
  'places/kitchen#Kitchen': ({t}) => <Kitchen t={t} />,
  'places/mexico#Plaza': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><Plaza t={t} /></>,
};
const HERE: V3 = [0, 0, 0];
const PROP: Record<StudioProp, (p: {t: number}) => React.ReactNode> = {
  'places/kitchen#Table': () => <Table at={HERE} />,
  'places/kitchen#Chair': () => <Chair at={HERE} />,
  'places/mexico#Stall': ({t}) => <Stall at={HERE} t={t} />,
  'places/mexico#Basket': () => <Basket at={HERE} beans />,
  'places/mexico#Crate': () => <Crate at={HERE} />,
  'places/mexico#Sack': () => <Sack at={HERE} />,
  'places/mexico#Jar': () => <Jar at={HERE} />,
  'places/mexico#Barrel': () => <Barrel at={HERE} />,
  'food/halohalo#Champorado': () => <Champorado at={HERE} />,
};
/** The lights of the champorado and road videos, with the colour grade each was made with. */
export const LIGHT: Record<StudioLight, {grade: string; light: () => React.ReactNode}> = {
  day: {grade: 'sunny', light: () => <Light back="#8CC4EC" fill={['#FFF4DC', '#8A5A38', 1]} sun={['#FFD090', 2.5, [-4, 5, 4]]} rim={['#FFB060', 1]} reach={9} haze={[20, 48]} />},
  golden: {grade: 'gold', light: () => <Gold />},
  indoor: {grade: 'evening', light: () => <Light back="#1C2A40" fill={['#D8E0FF', '#5A3A24', .9]} sun={['#FFD090', 2.2, [1.5, 4, 3.5]]} rim={['#8AB0FF', 1]} reach={7} haze={[16, 40]} />},
  night: {grade: 'moon', light: () => <Night />},
};

export const Place = ({name, t, light}: {name: StudioPlace; t: number; light: StudioLight}) => <>{PLACE[name]({t, light})}</>;
export const Thing = ({p, t}: {p: Prop; t: number}) => <group position={p.at} rotation={[0, p.turn ?? 0, 0]} scale={p.size ?? 1}>{PROP[p.asset as StudioProp]({t})}</group>;

/** `frame` counts from the start of the scene; `say` is how open the mouth is while a word is said (undefined in silence). */
export function Cast({a, frame, fps, say}: {a: Actor; frame: number; fps: number; say?: number}) {
  const t = frame / fps, {at, moving} = placeOf(a, frame);
  const keys = (a.keys ?? [{frame: 0}]).map(({frame: f, ...k}) => ({at: f / fps, ...k}));
  const how = {at, size: a.size, t, keys, sit: a.sit, walk: moving ? t * 2.4 : undefined, talk: a.speaks ? say : undefined};
  return (CAST_3D as readonly string[]).includes(a.who) ? <Person3D who={a.who as Cast3D} turn={a.turn} {...how} />
    : <group position={at} rotation={[0, a.turn ?? 0, 0]}><Person who={a.who as CastFlat} {...how} at={HERE} /></group>;
}
