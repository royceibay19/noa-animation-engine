// When everything happens in the long Banana Cue video, taken from the word times of the recording.
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
export type SceneId = 'hook' | 'cook' | 'sugars' | 'field' | 'muscovado' | 'today' | 'mystery' | 'ask';
export type Scene = {id: SceneId; from: number; to: number};
export type Timeline = {seconds: number; words: Word[]; scenes: Scene[]; cues: Record<SceneId, Record<string, number>>};

const LEAD = .2, TAIL = 1.2;
const OPENS: [SceneId, string][] = [['hook', 'Bakit nga'], ['cook', 'Tara panoorin'], ['sugars', 'Pero bakit hindi'], ['field', 'Matagal na'],
  ['muscovado', 'at kalaunan'], ['today', 'Ngayon nasa'], ['mystery', 'May nagsasabing'], ['ask', 'Ikaw ano']];
// the words that set something off, per scene. The scene drawings borrowed from the short video keep their old names.
const CUES: Record<SceneId, Record<string, string>> = {
  hook: {puti: 'paano'},
  cook: {saba: 'Una', firm: 'hinog', pan: 'kawali', peel: 'Babalatan', fry: 'ipiprito', gold: 'ginto', sugar: 'Saka ibubudbod', melt: 'Matutunaw', coat: 'mabalot', glossy: 'Kapag makintab', skewer: 'tutuhugin', hot: 'Ingat'},
  sugars: {white: 'puting', molasses: 'molasses', kulay: 'kulay', lasa: 'lasa', aroma: 'amoy'},
  field: {tubo: 'may tubo'},
  muscovado: {muscovado: 'muscovado'},
  today: {kanto: 'kanto', paaralan: 'paaralan', palengke: 'palengke', abot: 'Abotkaya', kagat: 'nakakabusog', paborito: 'paboritong'},
  mystery: {batangas: 'Batangas', sundot: 'sundotsaging', sino: 'sino', walang: 'walang'},
  ask: {merienda: 'merienda', comment: 'Icomment'},
};

const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9ñ]+/g, '');
export function buildTimeline(speech: Speech): Timeline {
  const said = speech.words.map(w => plain(w.text));
  const find = (phrase: string, after = 0) => {
    const want = phrase.split(' ').map(plain);
    const i = said.findIndex((_, i) => speech.words[i].start >= after && want.every((w, k) => said[i + k] === w));
    if (i < 0) throw Error(`the recording never says "${phrase}"`);
    return speech.words[i].start;
  };
  const seconds = +(speech.duration + TAIL).toFixed(3);
  const starts = OPENS.map(([, phrase], i) => i ? +(find(phrase) - LEAD).toFixed(3) : 0);
  const scenes = OPENS.map(([id], i) => ({id, from: starts[i], to: starts[i + 1] ?? seconds}));
  const cues = Object.fromEntries(scenes.map(s => [s.id, Object.fromEntries(Object.entries(CUES[s.id]).map(([k, phrase]) => [k, find(phrase, s.from)]))])) as Timeline['cues'];
  // the street drawing from the short video: pay straight away, bite on "nakakabusog", pull back at the end
  const today = scenes.find(s => s.id === 'today')!;
  Object.assign(cues.today, {tiyak: today.from + .1, kasaysayan: today.to - 1});
  return {seconds, words: speech.words, scenes, cues};
}
