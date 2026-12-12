// What a video folder declares about its story.
export type SceneDef = {
  id: string;
  /** the first words of this scene, as they stand in the script */
  opens: string;
  grade: 'gold' | 'moon' | 'sunny' | 'day' | 'evening' | 'night';
  mood: 'happy' | 'hopeful' | 'worried';
  /** no dissolve into this scene */
  hard?: boolean;
  /** a flash of colour on one of the cues: [cue name, colour] */
  flash?: [string, string];
  /** the words that set something off: name -> words in the script */
  cues: Record<string, string>;
};
export type Story = {keywords: string[]; scenes: SceneDef[]};
export type Scene = {id: string; from: number; to: number};
export type Timeline = {seconds: number; words: import('../lib/word.ts').Word[]; scenes: Scene[]; cues: Record<string, Record<string, number>>};
