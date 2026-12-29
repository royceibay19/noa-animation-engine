// Draws what a scene file names from the studio's own parts: places, props, lights and cast.
import React from 'react';
import {Light, Person} from '../parts/set.tsx';
import type {Lighting} from '../parts/set.tsx';
import {Person3D} from '../parts/person3d.tsx';
import {Gold, Night} from '../parts/looks.tsx';
import {Sky} from '../parts/props/sky.tsx';
import type {Weather} from '../parts/props/sky.tsx';
import {Kitchen, LolaKitchen} from '../parts/places/kitchen.tsx';
import {DiningRoom, DoorOpens, HouseFront} from '../parts/places/dining.tsx';
import {Plaza} from '../parts/places/mexico.tsx';
import {RainyKitchen, MexicoMarket} from '../parts/places/champorado.tsx';
import {Galleon, Sea, Islands, deck} from '../parts/places/galleon.tsx';
import {Roads} from '../parts/props/road.tsx';
import {Street} from '../parts/props/city.tsx';
import {Ground, Horizon, Room as Workroom} from '../parts/props/nature.tsx';
import {Floor, Room} from '../parts/set.tsx';
import {PROP} from './props.tsx';
import {CAST_3D, CAST_HANDAAN} from './names.ts';
import {HandaanPerson} from '../videos/handaan/person.tsx';
import type {Name as Handaan} from '../videos/handaan/cast.ts';
import type {StudioPlace, StudioProp, StudioLight, Cast3D, CastFlat, V4Prop} from './names.ts';
import {V4Object} from './v4.tsx';
import {placeOf} from './v4import.ts';
import type {Actor, Prop, Scene, V3} from './format.ts';

const SKY: Record<StudioLight, Weather> = {day: 'morning', golden: 'morning', workshop: 'clear', indoor: 'clear', night: 'night'};
const sunny = (l: StudioLight) => l === 'day' || l === 'golden';
const PLACE: Record<StudioPlace, (p: {t: number; light: StudioLight}) => React.ReactNode> = {
  'places/kitchen#Kitchen': ({t}) => <Kitchen t={t} />,
  'places/mexico#Plaza': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><Plaza t={t} /></>,
  'places/champorado#RainyKitchen': ({t}) => <RainyKitchen t={t} />,
  'places/champorado#MexicoMarket': () => <MexicoMarket />,
  // the ship itself holds still and its deck is at height 0, so nobody's feet leave the boards; the sea moves
  'places/galleon#Galleon': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><group position={[0, -deck(0), 0]}><Sea t={t} /><Islands t={t} /><Galleon t={0} /></group></>,
  'props/road#Roads': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><Roads /></>,
  'props/city#Street': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><Floor color="#C9B79A" /><Street /></>,
  'props/nature#Room': ({light}) => <Workroom window={light === 'night' ? undefined : '#8FD0FF'} />,
  'props/nature#Ground': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><Ground color="#7FA83A" grass /><Horizon t={t} /></>,
  'set#Room': () => <Room floor="#B98A5A" wall="#E8D8B8" low="#8FA88A" />,
  // the lights decide whether it is New Year's Eve or the morning after
  'places/dining#DiningRoom': ({t, light}) => <DiningRoom t={t} morning={sunny(light)} />,
  'places/dining#DoorOpens': ({t, light}) => <DoorOpens t={t} morning={sunny(light)} />,
  'places/dining#HouseFront': ({t, light}) => <><Sky weather={SKY[light]} t={t} /><HouseFront t={t} morning={sunny(light)} /></>,
  'places/kitchen#LolaKitchen': ({t}) => <LolaKitchen t={t} />,
};
const HERE: V3 = [0, 0, 0];
type LightSet = Lighting & {shine?: number; reach?: number};
/** The lights of the champorado and road videos, each with the colour grade it was made with, and a workshop: cool shade under one strong warm lamp. */
export const LIGHT: Record<StudioLight, {name: string; grade: string; set: LightSet}> = {
  day: {name: 'Day', grade: 'sunny', set: {back: '#8CC4EC', fill: ['#FFF4DC', '#8A5A38', 1], sun: ['#FFD090', 2.5, [-4, 5, 4]], rim: ['#FFB060', 1], reach: 9, haze: [20, 48]}},
  golden: {name: 'Golden hour', grade: 'gold', set: Gold().props},
  workshop: {name: 'Workshop', grade: 'sunny', set: {back: '#1B2126', fill: ['#9DB6CC', '#4A3424', .6], sun: ['#FFBE74', 3.4, [.8, 6.5, 2.4]], rim: ['#6FB0D8', 1.8], reach: 7, haze: [11, 34], shine: .5}},
  indoor: {name: 'Indoor', grade: 'evening', set: {back: '#1C2A40', fill: ['#D8E0FF', '#5A3A24', .9], sun: ['#FFD090', 2.2, [1.5, 4, 3.5]], rim: ['#8AB0FF', 1], reach: 7, haze: [16, 40]}},
  night: {name: 'Night', grade: 'moon', set: Night().props},
};
/** One of the lights above, with the strengths chosen for the scene. */
export function SetLight({l}: {l: Scene['light']}) {
  const {set} = LIGHT[l.preset as StudioLight], {main = 1, ambient = 1, shadows = 1} = l, rim = set.rim ?? ['#cfe0ff', .8];
  return <Light {...set} fill={[set.fill[0], set.fill[1], set.fill[2] * ambient]} sun={[set.sun[0], set.sun[1] * main, set.sun[2]]} rim={[rim[0], rim[1] * main]} shadow={shadows} />;
}

export const Place = ({name, t, light}: {name: StudioPlace; t: number; light: StudioLight}) => <>{PLACE[name]({t, light})}</>;
export const Thing = ({p, t}: {p: Prop; t: number}) => <group position={p.at} rotation={[0, p.turn ?? 0, 0]} scale={p.size ?? 1}>{p.asset.startsWith('v4:') ? <V4Object name={p.asset as V4Prop} /> : PROP[p.asset as StudioProp]({t})}</group>;

/** `frame` counts from the start of the scene, and breathing and blinking began `before` that; `say` is how open the mouth is while a word is said (undefined in silence). */
export function Cast({a, frame, before = 0, fps, say, light}: {a: Actor; frame: number; before?: number; fps: number; say?: number; /** The light of the scene, for drawings that carry it themselves. */ light?: string}) {
  const t = (frame + before) / fps, {at, moving} = placeOf(a, frame);
  const keys = (a.keys ?? [{frame: 0}]).map(({frame: f, ...k}) => ({at: (f && f + before) / fps, ...k}));
  const how = {at, size: a.size, t, keys, sit: a.sit, walk: moving ? t * 2.4 : undefined, talk: a.speaks ? say : undefined};
  return (CAST_3D as readonly string[]).includes(a.who) ? <Person3D who={a.who as Cast3D} turn={a.turn} {...how} />
    : <group position={at} rotation={[0, a.turn ?? 0, 0]}>{(CAST_HANDAAN as readonly string[]).includes(a.who) ? <HandaanPerson who={a.who as Handaan} {...how} at={HERE} light={light} /> : <Person who={a.who as Exclude<CastFlat, Handaan>} {...how} at={HERE} />}</group>;
}
