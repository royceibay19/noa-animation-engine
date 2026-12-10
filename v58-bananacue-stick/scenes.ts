import type {Cue} from '../v58-bananacue/timeline.ts';
/** What every scene gets: seconds since it started, how long it lasts, when a key word is said, and how open Noa's mouth is. */
export type P = {t: number; d: number; c: (cue: Cue) => number; talk: number};
