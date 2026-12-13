// Small helpers every scene uses.
import React from 'react';
import {Card, flyAt, Fly as Glide} from './cards.tsx';
import type {Stop} from './cards.tsx';
import {onScreen, FOV} from '../lib/frame.ts';
import {smoothAt, shakeAt} from '../lib/path.ts';
import {Camera} from './base3d.tsx';
import type {V} from './base3d.tsx';
import {pose, handWorld} from '../lib/rig.ts';
import type {Key, How} from '../lib/rig.ts';

export type {Stop, V, Key};
/** `t` is the time inside the scene, `d` its length, `c(name)` when a word is said, `say` how open a talking mouth is. */
export type P = {t: number; d: number; c: (name: string) => number; say: number};

export const here: V = [0, 0, 0];
/** 0 to 1, evenly, between two times. */
export const go = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / Math.max(.001, b - a)));
export const jump = (t: number, at: number, high = .18) => Math.max(0, Math.sin(go(t, at, at + .4) * Math.PI)) * high;
/** Where one of his hands is right now, so a thing can be put in it. */
export const grip = (keys: Key[], t: number, at: V, size = 1, hand: 'l' | 'r' = 'l', how: How = {}): V => handWorld(at, size, pose(keys, t, how), hand);

/** Something that bounces into the picture at time `at`. */
export const Pop = ({t, at, until = 999, where, children}: {t: number; at: number; until?: number; where: V; children: React.ReactNode}) => {
  if (t < at || t >= until) return null;
  const u = Math.min(1, (t - at) / .28), s = u < 1 ? Math.sin(u * Math.PI * .7) / Math.sin(Math.PI * .7) : 1;
  return <group position={where} scale={Math.max(.05, s)}>{children}</group>;
};
/** A drawing that bounces in at a spot in the world. `s` is its height. */
export const Sticker = ({t, at, until, where, svg, s, turn = 0}: {t: number; at: number; until?: number; where: V; svg: string; s: number; turn?: number}) =>
  <Pop t={t} at={at} until={until} where={where}><Card svg={svg} at={here} s={s} turn={turn} /></Pop>;
/** Turns every jump cut into a real one: the old shot creeps forward until the instant the new one starts. */
export const expand = (stops: Stop[]): Stop[] => stops.reduce<Stop[]>((out, s) => {
  const prev = out[out.length - 1];
  if ((s as unknown[])[3] && prev && prev[0] < s[0] - .03) out.push([s[0] - .02, prev[1].map((v, i) => v + (prev[2][i] - v) * .07) as V, prev[2]]);
  out.push([s[0], s[1], s[2]]);
  return out;
}, []);
/** One curve through the stops, never halting at one (see lib/path.ts). */
export const Path = ({t, stops, fov = FOV, shake = 0}: {t: number; stops: Stop[]; fov?: number; shake?: number}) => {
  const now = smoothAt(t, stops), before = smoothAt(t - 1 / 30, stops), jolt = shakeAt(t, shake);
  const moved = (p: V) => [p[0] + jolt[0], p[1] + jolt[1], p[2]] as V;
  return <Camera pos={moved(now.pos)} look={moved(now.look)} fov={fov} before={before} />;
};
export const Fly = ({t, stops, sway}: {t: number; stops: Stop[]; sway?: number}) => <Glide t={t} stops={expand(stops)} sway={sway} />;
/** Big words held in front of the camera, so no camera move can cut them off. `y` is -1 (bottom) to 1 (top). */
export const Banner = ({t, at, until, stops, svg, y = .62, share = .8, sway}: {t: number; at: number; until?: number; stops: Stop[]; svg: string; y?: number; share?: number; sway?: number}) => {
  const cam = flyAt(t, expand(stops), sway), spot = onScreen(cam.pos, cam.look, 0, y, share, 1.2);
  return <group position={spot.at} rotation={spot.turn}><Pop t={t} at={at} until={until} where={here}><Card svg={svg} at={here} s={spot.width / .667} /></Pop></group>;
};
/** The same camera path, jolted for a moment at time `at`. */
export const shaken = (t: number, at: number, stops: Stop[], power = .09): Stop[] => {
  const u = t - at;
  if (u < 0 || u > .5) return expand(stops);
  const dx = Math.sin(u * 70) * power * (1 - u * 2), dy = Math.cos(u * 57) * power * (1 - u * 2);
  return expand(stops).map(([at, p, l]) => [at, [p[0] + dx, p[1] + dy, p[2]], [l[0] + dx, l[1] + dy, l[2]]]);
};
/** A jump cut: from time `at` the camera is simply somewhere else. */
export const cut = (at: number, pos: V, look: V): Stop[] => [[at, pos, look, true] as unknown as Stop];
