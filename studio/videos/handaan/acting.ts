// What Lola and her granddaughter do in the film. The locked drawing (cast.ts) is used as it is; this only lays things over it: tears, a hand that wipes or knocks, and arms that close in front of the one who is hugged.
import {pose} from '../../lib/rig.ts';
import type {How, Key} from '../../lib/rig.ts';
import {draw} from './cast.ts';
import type {Mood, Name} from './cast.ts';

/** How the light of a scene falls on a flat drawing: by moonlight it is dark and blue with a cold edge on the window's side. */
export const LIGHT: Record<string, {mood: Mood; from: 'left' | 'right'; tint: string; rim?: string}> = {
  day: {mood: 'day', from: 'right', tint: '#FFFFFF'}, golden: {mood: 'day', from: 'right', tint: '#FFF3E0'}, night: {mood: 'night', from: 'left', tint: '#CFC6C6', rim: '#C4D6FF'},
  indoor: {mood: 'warm', from: 'right', tint: '#FFFFFF'}, workshop: {mood: 'warm', from: 'right', tint: '#FFFFFF'}};

const INK = '#17121F', smooth = (u: number) => {const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x);};
/** One whole, clear drop with its tip at (x, y). */
const drop = (x: number, y: number, s: number) => s < .05 ? '' : `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})"><path d="M0 0 C-7 13 -14 20 -14 29 A14 14 0 0 0 14 29 C14 20 7 13 0 0 Z" fill="#9FDFFF" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/><path d="M-7 27 q-1 9 6 11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;
/** A tear `t` seconds after it began: it fills at the eye, rolls down the cheek and lets go at the jaw. */
function tear(side: -1 | 1, t: number, every: number): string {
  if (t < 0) return '';
  const u = t % every, y = 200 + 48 * smooth((u - .6) / 1.5), x = 200 + side * (54 + 5 * smooth((u - .6) / 1.5));
  const wet = u > .6 ? `<path d="M${200 + side * 54} 204 Q${200 + side * 57} ${(204 + y) / 2} ${x} ${y + 6}" fill="none" stroke="#D8F2FF" stroke-width="4.5" stroke-linecap="round" opacity="${(.38 * (1 - smooth((u - every + .5) / .5))).toFixed(2)}"/>` : '';
  return wet + drop(x, y, .82 * smooth(u / .5) * (1 - smooth((u - 2.4) / .2)));
}

const LEFT = '<path d="M144 320 Q', RIGHT = '<path d="M256 320 Q', END = '</g></g></svg>';
/** Cuts the drawing where its arms begin. It stops with an error if the locked drawing was ever changed. */
function cut(svg: string) {
  const a = svg.indexOf(LEFT), b = svg.indexOf(RIGHT, a), end = svg.lastIndexOf(END);
  if (a < 0 || b < 0 || end < 0) throw new Error('the drawing of Ang Huling Handaan has other arms than person.tsx expects');
  const hand = svg.indexOf('<ellipse', b);
  return {body: svg.slice(0, a), left: svg.slice(a, b), right: svg.slice(b, hand), hand: svg.slice(hand, end)};
}
const swap = (svg: string, from: string, to: string) => {if (!svg.includes(from)) throw new Error('the drawing of Ang Huling Handaan has another mouth than person.tsx expects'); return svg.replace(from, to);};

export type Acted = How & {who: Name; t: number; keys: Key[]; talk?: number; light?: string};
/** What is drawn, in one or two layers: `front` stands before the one who is held. */
export function layers({who, t, keys, talk, light = 'day', ...how}: Acted): {back: string; front?: string} {
  const p = pose(keys, t, how), l = LIGHT[light] ?? LIGHT.day;
  // since when the face and the arms are what they are now
  let face = keys[0]?.at ?? 0, arms = face, f = keys[0]?.face, now = keys[0]?.arms;
  for (const k of keys) {if (k.at > t) break; if (k.face && k.face !== f) {f = k.face; face = k.at;} if (k.arms && k.arms !== now) {now = k.arms; arms = k.at;}}
  const since = t - arms, holding = now === 'embrace' || now === 'cling', crying = p.face === 'tear' || p.face === 'weep';
  if (now === 'knock') {const u = (since - .4) % 1.9; if (since > .4 && u < .84) {const k = Math.abs(Math.sin(u / .28 * Math.PI)); p.rh = [p.rh[0] - k * 26, p.rh[1] - k * 5]; p.re = [p.re[0] - k * 8, p.re[1]];}}
  const stroke = now === 'wipe' ? smooth((since - .5) / .9) : 0;
  if (now === 'wipe') p.rh = [p.rh[0] + stroke * 20, p.rh[1] + Math.sin(stroke * Math.PI) * 6];
  if (holding && p.face === 'weep') p.blink = true;
  let svg = draw(who, crying ? {...p, face: 'sad'} : p, l.mood, l.from, talk);
  if (l.rim) svg = svg.replaceAll('#FFB45A', l.rim);
  if (p.face === 'weep' && talk === undefined) svg = swap(svg, 'M180 254 Q200 244 220 254', 'M174 244 Q200 266 226 244');
  let drops = '';
  if (p.face === 'tear') drops = now === 'wipe' ? drop(251 + stroke * 14, 203 + stroke * 6, .7 * (1 - smooth((since - 1) / .35))) : tear(1, t - face, 4.2);
  if (p.face === 'weep') drops = tear(-1, t - face, 3) + tear(1, t - face - .55, 3);
  const {body, left, right, hand} = cut(svg), wet = drops && `<g transform="rotate(${p.tilt.toFixed(1)} 200 290)">${drops}</g>`;
  if (now !== 'embrace') return {back: body + wet + left + right + hand + END};
  // the far arm goes behind the one who is held, its hand and the near arm close in front
  return {back: body + wet + right + END, front: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1200" viewBox="0 0 400 600"><g transform="rotate(${p.lean.toFixed(1)} 200 562)"><g transform="translate(0 ${p.bob.toFixed(1)})">${left}${hand}${END}`};
}
