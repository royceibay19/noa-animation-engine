// Opens a V4 episode.json as a scene file. V4 works out some things while it draws (which prop, who comes along, where they stand);
// here they are written out, following StoryDirector.ts, CharacterSystem.tsx and MovementSystem.ts in noa-engine/src. The V4 file is not changed.
import {V4_PLACES, V4_LIGHTS, V4_CAST} from './names.ts';
import type {Actor, Doc, Scene, V3} from './format.ts';

type V4Member = {id: string; emotion?: string; motion?: string; position?: V3; scale?: number};
type V4Scene = {startFrame: number; endFrame: number; environment: string; emotion: string; cameraAngle: string; bodyMotion: string; lighting: string; caption: string;
  cameraTransition: string; rain?: boolean; rainIntensity?: number; actorFrom?: V3; actorTo?: V3; prop?: string; companion?: boolean; companionId?: string;
  supportingCharacters?: V4Member[]; transition?: Scene['transition']; effects?: Record<string, unknown>[];
  cameraOverride?: {x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number}};

const PROP: Record<string, string> = {gift: 'wallet', shop: 'bag', bedroom: 'wallet', desk: 'phone'};
const TRANSITION: Record<string, Scene['transition']> = {gift: 'fade', bedroom: 'fade', home: 'flashback', desk: 'fade'};
const COMPANION: Record<string, string> = {shop: 'mia', park: 'alex'};
const known = (list: readonly string[], name: string, other: string) => list.includes('v4:' + name) ? 'v4:' + name : other;
const seat = (i: number, total: number): V3 => {
  if (total === 1) return [.65, 0, -.15];
  const row = Math.floor(i / 2);
  return [(i % 2 ? -1 : 1) * (.95 + row * .85), 0, -.45 - row * .6];
};
const plus = (a: V3, b: V3): V3 => [+(a[0] + b[0]).toFixed(4), +(a[1] + b[1]).toFixed(4), +(a[2] + b[2]).toFixed(4)];

function actors(s: V4Scene): Actor[] {
  const moving = ['walk', 'wade', 'run'].includes(s.bodyMotion);
  const from: V3 = s.actorFrom ?? (moving ? [-.45, 0, 0] : [0, 0, 0]), to: V3 = s.actorTo ?? [.45, 0, .65];
  const arrive = (s.actorFrom || s.actorTo ? s.endFrame - s.startFrame : 180) - 1;
  const id = s.companionId ?? COMPANION[s.environment];
  const cast: V4Member[] = s.supportingCharacters ?? (s.companion ?? Boolean(id) ? [{id: id ?? 'mia', emotion: 'happy', motion: moving ? 'walk' : 'idle'}] : []);
  const stand = (spot: V3) => ({at: plus(from, spot), ...(moving && {to: plus(to, spot), arrive})});
  return [
    {id: 'sam', who: 'v4:sam', ...stand([cast.length === 1 ? -.65 : 0, 0, 0]), emotion: s.emotion, motion: s.bodyMotion, prop: s.prop ?? PROP[s.environment] ?? 'none', speaks: true},
    ...cast.map((m, i): Actor => ({id: `${m.id}-${i + 1}`, who: known(V4_CAST, m.id.toLowerCase(), 'v4:sam'), ...stand(m.position ?? seat(i, cast.length)),
      ...(m.scale !== undefined && {size: m.scale}), emotion: m.emotion ?? 'happy', motion: m.motion ?? 'idle'})),
  ];
}

export function fromV4(input: unknown, title = 'V4 episode'): Doc {
  const v4 = input as {fps?: number; durationInFrames?: number; format?: string; scenes?: V4Scene[]};
  if (!v4 || v4.format || !v4.scenes?.length || v4.scenes.some(s => s.bodyMotion === undefined || s.environment === undefined)) throw Error('this is not a V4 episode file');
  return {
    format: 'noa-cinematic', version: 1, title, fps: 30, durationInFrames: v4.durationInFrames ?? v4.scenes[v4.scenes.length - 1].endFrame, frame: '9:16',
    speech: 'v4:speech.json', voice: 'v4:narration.mp3', captions: 'v4',
    scenes: v4.scenes.map((s, i): Scene => ({
      id: `scene-${i + 1}`, startFrame: s.startFrame, endFrame: s.endFrame,
      place: known(V4_PLACES, s.environment, 'v4:plain'),
      light: {preset: known(V4_LIGHTS, s.lighting, 'v4:auto'), mood: s.emotion},
      weather: {rain: s.rain ?? (s.environment === 'flood' && s.lighting !== 'hopeful'), strength: s.rainIntensity ?? 1},
      camera: s.cameraOverride
        ? {type: 'shots', fov: 43, shots: [{frame: 0, pos: [s.cameraOverride.x, s.cameraOverride.y, s.cameraOverride.z], look: [s.cameraOverride.lookX, s.cameraOverride.lookY, s.cameraOverride.lookZ]}]}
        : {type: 'v4', angle: s.cameraAngle, emotion: s.emotion, transition: s.cameraTransition},
      actors: actors(s), props: [], caption: s.caption,
      transition: s.transition ?? TRANSITION[s.environment] ?? 'cut',
      ...(i === v4.scenes!.length - 1 && {ending: true}), ...(s.effects?.length && {effects: s.effects}),
    })),
  };
}

/** Where a character is at a frame of the scene, and whether they are still on the way. */
export function placeOf({at, to, arrive = 1, leave = 0}: Pick<Actor, 'at' | 'to' | 'arrive' | 'leave'>, frame: number): {at: V3; moving: boolean} {
  if (!to) return {at, moving: false};
  const u = Math.max(0, Math.min(1, (frame - leave) / Math.max(1, arrive - leave))), k = u * u * (3 - 2 * u);
  return {at: at.map((v, i) => v + (to[i] - v) * k) as V3, moving: frame >= leave && frame < arrive};
}
