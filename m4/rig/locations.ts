// M4 location library (DATA ONLY). Story-agnostic knowledge about each location: where actors stand for each
// plan position, which surfaces props rest on and where an actor must stand to reach them, travel paths,
// built-in dressing, sound and light. New stories reuse these; an unknown location is reported, never guessed.
import type {V3} from './performer.ts';

export type Mark = {pos: V3; seatY?: number};
/** Horizontal surface (y fixed) or wall (z fixed). `access` = where an actor stands to work at it. */
export type Anchor = {type: 'table' | 'counter' | 'wall' | 'ground' | 'nightstand' | 'sign' | 'billboard'; center: V3; size: [number, number]; access: V3[]};
export type Dressing = {id: string; kind: string; visual: string; anchor: string; offset?: V3; state?: string};
export type LocationDef = {
  set: string;                  // renderer set key
  lightingEnv: string;          // V4 LightingSystem environment
  surface: string;              // footstep surface
  ambience: {id: string; gain: number}[];
  marks: Record<'left' | 'center' | 'right' | 'background' | 'offscreen', Mark>;
  anchors: Record<string, Anchor>;
  subjects: Record<string, V3>; // named camera subjects
  path?: [V3, V3];              // default travel path for walk/wade without a destination
  entrance?: V3;                // where a walking actor enters from
  interior?: V3;                // point "behind/inside" (look-back target)
  dressing?: Dressing[];        // location-inherent props usable by verbs (utensils, plates, ...)
  waterY?: number;
};

export const LOCATIONS: Record<string, LocationDef> = {
  'barangay_street/doorstep': {
    set: 'barangay_street', lightingEnv: 'street', surface: 'concrete', ambience: [{id: 'amb_night', gain: .32}],
    marks: {left: {pos: [-.62, 0, .78]}, center: {pos: [.1, 0, .55]}, right: {pos: [.3, 0, .45]}, background: {pos: [0, 0, -.4]}, offscreen: {pos: [-1.6, 0, .9]}},
    anchors: {doorstep: {type: 'ground', center: [0, .05, .4], size: [1.2, .6], access: [[.3, 0, .45]]}},
    subjects: {street: [0, 1.2, 0], door: [0, 1.0, 0]}, interior: [.3, 1.2, -2.5],
  },
  'family_kitchen/table': {
    set: 'family_kitchen', lightingEnv: 'street', surface: 'floor', ambience: [{id: 'amb_kitchen', gain: .35}],
    marks: {left: {pos: [-1.05, 0, -.3], seatY: .45}, center: {pos: [-.15, 0, -.98]}, right: {pos: [.5, 0, -.98]}, background: {pos: [0, 0, -1.0], seatY: .45}, offscreen: {pos: [.95, 0, -.98]}},
    anchors: {
      table: {type: 'table', center: [0, .785, -.3], size: [1.4, .8], access: [[-.15, 0, -.98], [.5, 0, -.98], [-1.05, 0, -.3], [1.05, 0, -.3]]},
      wall: {type: 'wall', center: [-.55, 1.22, -2.13], size: [.7, .5], access: [[-.88, 0, -1.76], [-.2, 0, -1.76]]},
    },
    subjects: {table: [.05, .86, -.5], kitchen: [0, 1.1, -.8]},
    dressing: [{id: 'ladle', kind: 'utensil', visual: 'ladle', anchor: 'table'}, {id: 'plate', kind: 'plate', visual: 'plate', anchor: 'table'}],
  },
  'flooded_street/default': {
    set: 'flooded_street', lightingEnv: 'flood', surface: 'water', ambience: [{id: 'rain', gain: .24}], waterY: .35,
    marks: {left: {pos: [-.4, 0, .5]}, center: {pos: [-.12, 0, -.7]}, right: {pos: [.6, 0, .4]}, background: {pos: [1.75, 0, -2.7]}, offscreen: {pos: [-2.0, 0, 1.0]}},
    anchors: {billboard: {type: 'billboard', center: [0, 4.75, -7.6], size: [3.2, 1.65], access: []}},
    subjects: {street: [0, 1.0, -2]}, path: [[-.12, 0, -.7], [.42, 0, .9]],
  },
  'riverbank/default': {
    set: 'riverbank', lightingEnv: 'riverbank', surface: 'mud', ambience: [{id: 'rain', gain: .2}],
    marks: {left: {pos: [.15, 0, .05]}, center: {pos: [-.3, 0, .3]}, right: {pos: [.6, 0, .4]}, background: {pos: [-1.0, 0, -.6]}, offscreen: {pos: [2.2, 0, .6]}},
    anchors: {
      sign: {type: 'sign', center: [.95, 1.35, -.153], size: [1.0, .58], access: [[.55, 0, .1]]},
      bank: {type: 'ground', center: [-2, .02, -1.2], size: [3.5, .6], access: [[-1.42, 0, -.82]]},
    },
    subjects: {riverbank: [-1.35, .72, -1.1], river: [-1, .4, -3]},
  },
  'bedroom/default': {
    set: 'bedroom', lightingEnv: 'street', surface: 'wood', ambience: [{id: 'amb_room', gain: .3}],
    marks: {left: {pos: [-.9, 0, -.05]}, center: {pos: [-.3, 0, -.1]}, right: {pos: [.55, 0, -.2]}, background: {pos: [.4, 0, -2.0]}, offscreen: {pos: [2.2, 0, .2]}},
    anchors: {
      nightstand: {type: 'nightstand', center: [-.35, .64, -2.15], size: [.4, .3], access: [[-.35, 0, -1.75]]},
      floor: {type: 'ground', center: [.4, .03, .3], size: [2.2, 2.0], access: []},
    },
    subjects: {bed: [-1.65, .7, -1.4], room: [0, 1.2, -1]},
    dressing: [{id: 'mirror', kind: 'mirror', visual: 'standing_mirror', anchor: 'floor', offset: [1.05, 0, -1.1]}],
  },
  'gov_office/office_floor': {
    set: 'gov_office', lightingEnv: 'street', surface: 'floor', ambience: [{id: 'amb_office', gain: .3}],
    marks: {left: {pos: [-.55, 0, -.25]}, center: {pos: [0, 0, -.25]}, right: {pos: [.55, 0, -.25]}, background: {pos: [.2, 0, -1.6]}, offscreen: {pos: [1.9, 0, -.2]}},
    anchors: {counter: {type: 'counter', center: [0, .8, .22], size: [2.6, .5], access: [[-.55, 0, -.25], [0, 0, -.25], [.55, 0, -.25]]}},
    subjects: {counter: [0, .95, .2], office: [0, 1.3, -1.2]}, entrance: [-2.3, 0, -1.3],
  },
  'mind_space/default': {
    set: 'mind_space', lightingEnv: 'street', surface: 'floor', ambience: [],
    marks: {left: {pos: [-.5, 0, 0]}, center: {pos: [0, 0, 0]}, right: {pos: [.5, 0, 0]}, background: {pos: [0, 0, -1.5]}, offscreen: {pos: [2, 0, 0]}},
    anchors: {stage: {type: 'ground', center: [0, .02, .2], size: [3, 2], access: []}},
    subjects: {stage: [0, 1.1, 0]},
  },
};

export const locationKey = (id: string, layout: string) => `${id}/${layout}`;
