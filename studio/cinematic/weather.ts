// Rain, thunder and lightning over a whole scene file, by the rules of V4's WeatherDirector.ts.
import {sceneAt} from './format.ts';
import type {Doc} from './format.ts';

const OUTSIDE = ['v4:park', 'v4:riverbank', 'v4:flood'];
/** How wet it is, 0 to 1. */
export function wetAt(d: Doc, frame: number): number {
  const {scene: s} = sceneAt(d, frame);
  return s.weather?.rain && OUTSIDE.includes(s.place) ? Math.max(0, Math.min(1, s.weather.strength)) : 0;
}
/** The frames where thunder starts: two seconds into every stretch of storm. */
export function stormBreaks(d: Doc): number[] {
  const out: number[] = [];
  for (let f = 0, run = 0; f < d.durationInFrames; f++) {
    run = wetAt(d, f) > .5 && sceneAt(d, f).scene.light.preset === 'v4:storm' ? run + 1 : 0;
    if (run === 2 * d.fps + 1) out.push(f);
  }
  return out;
}
/** How bright the lightning is at a frame. */
export const flashOf = (storms: number[], frame: number, fps: number) => storms.reduce((v, at) => Math.max(v, .8 * Math.max(0, 1 - Math.abs(frame - at) / (.22 * fps))), 0);
