// When everything happens. All timing comes from the spoken words: an estimate until the recording
// exists, then the real word times from it.
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
export type SceneId = 'hook' | 'field' | 'muscovado' | 'american' | 'sugars' | 'street';
export type Scene = {id: SceneId; from: number; to: number};

const LEAD = .2;     // the picture changes a moment before the word
const TAIL = 1.2;    // holds after the last word

/** Rough word times: longer words take longer, with a breath at commas and full stops. */
export function estimateSpeech(script: string): Speech {
  let t = .15;
  const words = script.trim().split(/\s+/).map(text => {
    const letters = text.replace(/[^\p{L}\p{N}]/gu, '').length;
    const w = {text, start: +t.toFixed(3), end: +(t + .08 + letters / 15.5).toFixed(3)};
    t = w.end + (/[.?!]$/.test(text) ? .5 : /,$/.test(text) ? .25 : .03);
    return w;
  });
  return {duration: +(words.at(-1)!.end + .3).toFixed(3), words};
}

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9ñ]+/g, '');
// the phrase that opens each scene, and the words that set off something on screen (in spoken order)
const OPENS: [SceneId, string][] = [['hook', 'Bakit brown'], ['field', 'Bago pa dumating'], ['muscovado', 'Sa panahon ng'], ['american', 'Maging noong'], ['sugars', 'Ang brown sugar'], ['street', 'Hindi man']];
const CUES = {puti: 'puting', tubo: 'tubo', espanyol: 'Sa panahon', muscovado: 'muscovado', amerikano: 'Amerikano', merkado: 'tinatangkilik', mura: 'mura',
  molasses: 'molasses', kulay: 'kulay', lasa: 'lasa', aroma: 'aroma', tiyak: 'tiyak', cue: 'banana cue bawat', kagat: 'kagat', kasaysayan: 'kasaysayan'};
export type Cue = keyof typeof CUES;
export type Timeline = {seconds: number; words: Word[]; scenes: Scene[]; cue: Record<Cue, number>};

export function buildTimeline(speech: Speech): Timeline {
  const said = speech.words.map(w => plain(w.text));
  const find = (phrase: string) => {
    const want = phrase.split(' ').map(plain);
    const i = said.findIndex((_, i) => want.every((w, k) => said[i + k] === w));
    if (i < 0) throw Error(`the recording never says "${phrase}"`);
    return speech.words[i].start;
  };
  const seconds = +(speech.duration + TAIL).toFixed(3);
  const starts = OPENS.map(([, phrase], i) => i ? +(find(phrase) - LEAD).toFixed(3) : 0);
  const scenes = OPENS.map(([id], i) => ({id, from: starts[i], to: starts[i + 1] ?? seconds}));
  const cue = Object.fromEntries(Object.entries(CUES).map(([k, phrase]) => [k, find(phrase)])) as Record<Cue, number>;
  return {seconds, words: speech.words, scenes, cue};
}
