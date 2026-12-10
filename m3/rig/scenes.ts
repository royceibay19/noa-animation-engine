// Staging for the two M3 test clips, expressed ONLY with the reusable action library (performer.ts).
// One Scene per LOCATION (global frames), so continuity holds across camera cuts inside a location.
import type {Scene, V3} from './performer.ts';

export type LocationScene = {key: string; from: number; to: number; scene: Scene; ambience: {id: string; gain: number}[]; subjects: Record<string, string | V3 | {mix: [string, string, number]}>; panFrom?: string};

// V4 cast heights (CharacterRegistry): rig mapping must match the drawing scale.
const H: Record<string, number> = {noa: 1, sam: .92, mia: .90, alex: 1.0, emma: .85, james: .98};
const actor = (id: string, character: string, rest: Partial<Scene['actors'][number]> & {path: Scene['actors'][number]['path']}) =>
  ({id, character, scale: .8, height: H[character], seed: [...id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 9973, emotions: [], actions: [], surface: 'concrete', ...rest});

// ------------------------------------------------------------------ vote-selling
const doorstep: LocationScene = {
  key: 'doorstep', from: 0, to: 85,
  ambience: [{id: 'amb_night', gain: .32}],
  scene: {fps: 30, frames: 85, props: [{id: 'envelope', kind: 'paper', rest: [-.2, .9, .8], heldBy: {actor: 'buyer', hand: 'R'}, holdOffset: [0, .02, .03]}],
    actors: [
      actor('voter', 'noa', {path: [{f: 0, x: .3, z: .45}], emotions: [{f: 0, e: 'neutral'}, {f: 6, e: 'shocked'}, {f: 40, e: 'fear'}, {f: 70, e: 'sad'}],
        actions: [{type: 'react', kind: 'shock', start: 4, end: 34}, {type: 'hesitate', target: 'envelope', hand: 'L', start: 42, end: 72}, {type: 'look', target: [.3, 1.2, -2.5], start: 66, end: 85}]}),
      actor('buyer', 'alex', {path: [{f: 0, x: -.62, z: .78}], emotions: [{f: 0, e: 'happy'}, {f: 50, e: 'determined'}],
        actions: [{type: 'offer', to: 'voter', hand: 'R', start: 0, end: 44}, {type: 'count', item: 'bill', count: 3, hand: 'L', start: 46, end: 84}]}),
    ]},
  subjects: {envelope: {mix: ['prop:envelope', 'head:voter', .3]}, voter: 'head:voter'},
};

const coins = ['c1', 'c2', 'c3', 'c4'];
const kitchen: LocationScene = {
  key: 'kitchen', from: 85, to: 293,
  ambience: [{id: 'amb_kitchen', gain: .35}],
  scene: {fps: 30, frames: 293, props: [
    {id: 'ladle', kind: 'utensil', rest: [.3, .82, -.62], holdOffset: [0, -.05, .03]},
    // Noa's hands reach ~1.35 m: the calendar hangs at her hand height.
    {id: 'calendar', kind: 'paper', rest: [-.55, 1.22, -2.13]},
    ...coins.map((c, i): {id: string; kind: string; carry: 'none'; rest: V3} => ({id: c, kind: 'coin', carry: 'none', rest: [-.62 + (i % 2) * .06, .785, -.18 - Math.floor(i / 2) * .06]})),
  ],
  actors: [
    actor('mother', 'mia', {path: [{f: 0, x: .5, z: -.98}], present: [85, 293], surface: 'floor', emotions: [{f: 0, e: 'sad'}, {f: 150, e: 'hopeful'}, {f: 200, e: 'sad'}],
      actions: [{type: 'grab', prop: 'ladle', hand: 'L', start: 88, end: 108}, {type: 'move', at: [.31, 1.02, -.55], hand: 'L', cue: 'rice_pour', start: 108, end: 126},
        {type: 'move', at: [.05, .98, -.6], hand: 'L', cue: 'plate_clink', start: 126, end: 148}, {type: 'place', prop: 'ladle', at: [.3, .82, -.62], hand: 'L', start: 148, end: 164},
        {type: 'look', target: 'voter', start: 215, end: 290}]}),
    actor('child', 'emma', {path: [{f: 0, x: -.08, z: -1.0}], scale: .62, present: [85, 293], sitting: {seatY: .3}, surface: 'floor', emotions: [{f: 0, e: 'curious'}, {f: 150, e: 'happy'}, {f: 210, e: 'neutral'}],
      actions: [{type: 'look', target: [.05, .8, -.6], start: 90, end: 150}, {type: 'react', kind: 'joy', start: 150, end: 172}, {type: 'look', target: 'voter', start: 220, end: 293}]}),
    actor('voter', 'noa', {path: [{f: 0, x: -1.05, z: -.3}, {f: 222, x: -1.05, z: -.3}, {f: 262, x: -.88, z: -1.76}], present: [164, 293], sitting: {seatY: .45}, surface: 'floor',
      emotions: [{f: 0, e: 'sad'}, {f: 200, e: 'worried'}, {f: 262, e: 'determined'}, {f: 284, e: 'sad'}],
      actions: [{type: 'count', item: 'coin', count: 4, coins, stackAt: [-.78, .785, -.22], hand: 'R', start: 166, end: 206},
        {type: 'stand', start: 208, end: 222}, {type: 'flip', prop: 'calendar', hand: 'R', start: 262, end: 292}, {type: 'react', kind: 'sad', start: 284, end: 293}]}),
  ]},
  subjects: {table: [.05, .86, -.6], coins: [-.64, .8, -.21], voter: 'head:voter'},
};

// ------------------------------------------------------------------ flood-story
const street: LocationScene = {
  key: 'street', from: 0, to: 131,
  ambience: [{id: 'rain', gain: .24}],
  scene: {fps: 30, frames: 131, props: [
    {id: 'bag', kind: 'bag', rest: [0, 2, 0], heldBy: {actor: 'noa', hand: 'R'}, holdOffset: [0, -.03, .03], carry: 'side'},
    {id: 'bucket', kind: 'bucket', rest: [1.6, .35, -2.5], heldBy: {actor: 'neighbor', hand: 'L'}, holdOffset: [0, -.02, .05], carry: 'side'},
  ],
  actors: [
    actor('noa', 'noa', {path: [{f: 0, x: -.12, z: -.7}, {f: 63, x: .1, z: .35}, {f: 131, x: .42, z: .9}], surface: 'water', emotions: [{f: 0, e: 'worried'}, {f: 70, e: 'fear'}, {f: 110, e: 'worried'}],
      actions: [{type: 'holdHigh', prop: 'bag', start: -12, end: 140}]}),
    actor('neighbor', 'james', {path: [{f: 0, x: 1.75, z: -2.7}], surface: 'water', emotions: [{f: 0, e: 'sad'}],
      // Bucket hangs below the hand: a hand at ~0.62 m puts the bucket into the 0.35 m water.
      // Street-side (left) hand: the bucket hangs below it, so a hand at ~0.62 m dips the bucket into 0.35 m water.
      actions: [{type: 'move', at: [1.5, .62, -2.55], hand: 'L', start: 4, end: 30}, {type: 'move', at: [1.36, 1.0, -2.5], hand: 'L', cue: 'bucket_splash', start: 30, end: 56},
        {type: 'move', at: [1.52, .64, -2.6], hand: 'L', start: 66, end: 94}, {type: 'move', at: [1.34, .98, -2.45], hand: 'L', cue: 'bucket_splash', start: 94, end: 122}]}),
  ]},
  subjects: {billboard: [0, 4.75, -7.6], noa: 'head:noa'},
};

const river: LocationScene = {
  key: 'river', from: 131, to: 245,
  ambience: [{id: 'rain', gain: .2}],
  panFrom: 'sign',
  scene: {fps: 30, frames: 245, props: [{id: 'bag', kind: 'bag', rest: [0, 1, 0], heldBy: {actor: 'noa', hand: 'L'}, holdOffset: [0, -.1, .02], carry: 'side'}],
    actors: [
      actor('noa', 'noa', {path: [{f: 0, x: .15, z: .05}, {f: 168, x: .15, z: .05}, {f: 214, x: -1.42, z: -.82}], surface: 'mud',
        emotions: [{f: 0, e: 'curious'}, {f: 160, e: 'shocked'}, {f: 214, e: 'determined'}, {f: 236, e: 'sad'}],
        actions: [{type: 'point', target: [.95, 1.35, -.15], hand: 'R', start: 134, end: 166}, {type: 'look', target: [-1.6, .7, -1.2], start: 166, end: 214},
          {type: 'tap', target: [-1.0, .96, -1.22], hand: 'R', count: 2, start: 214, end: 238}, {type: 'react', kind: 'sad', start: 236, end: 245}]}),
    ]},
  subjects: {signboard_blank: {mix: ['head:noa', 'pt:sign', .68]}, sign: [.95, 1.35, -.15], riverbank: [-1.35, .72, -1.1], noa: 'head:noa'},
};

export const SCENES: Record<string, LocationScene[]> = {'vote-selling': [doorstep, kitchen], 'flood-story': [street, river]};
export const SET_OF: Record<string, string> = {doorstep: 'barangay_street', kitchen: 'family_kitchen', street: 'flooded_street', river: 'riverbank'};
export function sceneAt(clip: string, f: number) {return SCENES[clip].find(s => f >= s.from && f < s.to) ?? SCENES[clip][SCENES[clip].length - 1];}
