import type {Cue} from './timeline.ts';
/** What every scene gets: seconds since it started, how long it lasts, and when a key word is said (same clock). */
export type P = {t: number; d: number; c: (cue: Cue) => number};
