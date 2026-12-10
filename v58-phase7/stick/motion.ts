// One scene-list entry -> a one-actor scene for the V5.5 performer (walk cycle, planted feet, actions, blinks).
import type {Scene as PerfScene, ActorDef, Action} from '../../v55/rig/performer55.ts';

export type Word = {text: string; start: number; end: number};
export type Timed = {
  say: string; place: string; time: string; action: string; view: 'front' | 'side' | 'back'; face: string; prop: string | null;
  camera: string; transition: string; effects: string[]; card: unknown; split: unknown; from: number; to: number; words: Word[];
};

export const NOA_SCALE = .8;

function pathFor(action: string, n: number) {
  const far = Math.min(1.8, n / 30 * .9);   // how far Noa can walk at an easy pace in this scene
  const at = (u: number) => Math.max(1, Math.round(n * u));
  if (action === 'walk-in') return [{f: 0, x: -far, z: 0}, {f: at(.75), x: 0, z: 0}];
  if (action === 'walk-out') return [{f: Math.round(n * .25), x: 0, z: 0}, {f: at(1), x: far, z: 0}];
  if (action === 'walk-across') return [{f: 0, x: -far / 2, z: 0}, {f: at(1), x: far / 2, z: 0}];
  return [{f: 0, x: 0, z: 0}];
}

function actionsFor(action: string, n: number): Action[] {
  const start = Math.min(6, Math.floor(n / 4)), end = Math.max(start + 1, n - 2), span = {start, end};
  switch (action) {
    case 'point': return [{...span, type: 'point', target: [1.4, 1.25, .4], hand: 'R'}];
    case 'give': return [{...span, type: 'move', at: [.55, .85, .12], hand: 'R'}];
    case 'count': return [{...span, type: 'count', item: 'bill', count: 3, hand: 'R'}];
    case 'shrug': return [{...span, type: 'react', kind: 'shrug'}];
    case 'slump': return [{...span, type: 'react', kind: 'sad'}];
    case 'jump': return [{...span, type: 'react', kind: 'joy'}];
    case 'sit': return [{start: 0, end: Math.max(1, Math.min(12, n - 1)), type: 'sit', seatY: .45}];
    default: return [];
  }
}

export function performerScene(t: Timed): PerfScene {
  const n = Math.max(1, t.to - t.from);
  const actor: ActorDef = {
    id: 'noa', character: 'noa', scale: NOA_SCALE, height: 1, seed: 81372 + t.from, turn: t.view === 'side', surface: 'floor',
    path: pathFor(t.action, n), actions: actionsFor(t.action, n), emotions: [{f: 0, e: 'neutral'}],
    ...(t.action === 'slump' ? {gait: [{f: 0, style: 'tired' as const}]} : {}),
  };
  const props = t.prop ? [{id: 'held', kind: t.prop, rest: [0, 0, 0] as [number, number, number], heldBy: {actor: 'noa', hand: 'R' as const}, carry: 'chest' as const}] : [];
  return {fps: 30, frames: n, actors: [actor], props};
}
