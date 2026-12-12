/** One spoken word and when it is said (seconds). */
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
