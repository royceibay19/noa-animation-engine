// When everything happens in the turon video, taken from the word times of the recording.
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
export type SceneId = 'hook' | 'meet' | 'slice' | 'sugar' | 'wrap' | 'fry' | 'name' | 'lumpia' | 'names' | 'today' | 'mystery' | 'ask';
export type Scene = {id: SceneId; from: number; to: number};
export type Timeline = {seconds: number; words: Word[]; scenes: Scene[]; cues: Record<SceneId, Record<string, number>>};

const LEAD = .2, TAIL = 1.2;
const OPENS: [SceneId, string][] = [['hook', 'Alam'], ['meet', 'Tara'], ['slice', 'Una'], ['sugar', 'Pangalawa'], ['wrap', 'Pangatlo'], ['fry', 'Pang-apat'],
  ['name', 'Eh saan'], ['lumpia', 'Ang pagbabalot'], ['names', 'May iba'], ['today', 'Ngayon'], ['mystery', 'Pero sino'], ['ask', 'Ikaw']];
// the words that set something off, per scene
const CUES: Record<SceneId, Record<string, string>> = {
  hook: {spanish: 'Espanyol', ibang: 'ibang-iba', paano: 'Paano'},
  meet: {nena: 'Aling'},
  slice: {una: 'Una', hinog: 'hinog', hiwa: 'hihiwain'},
  sugar: {sugar: 'brown sugar', langka: 'langka'},
  wrap: {balot: 'ibabalot', parang: 'Parang', matamis: 'matamis'},
  fry: {prito: 'ipiprito', malutong: 'malutong', ginto: 'ginto', karamel: 'karamel', ingat: 'Ingat'},
  name: {turron: 'turrón', almendras: 'almendras', hiniram: 'Pangalan lang', saging: 'saging'},
  lumpia: {lumpia: 'lumpia', tsino: 'Tsino'},
  names: {batangas: 'Batangas', sagimis: 'sagimis', malabon: 'Malabon', monggo: 'monggo', valencia: 'valencia'},
  today: {merienda: 'merienda', kanto: 'kanto', palengke: 'palengke', paaralan: 'tapat'},
  mystery: {sino: 'sino', walang: 'Walang'},
  ask: {langka: 'langka', wala: 'wala', comment: 'I-comment'},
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
  const starts: number[] = [];
  OPENS.forEach(([, phrase], i) => starts.push(i ? +(find(phrase, starts[i - 1] + LEAD) - LEAD).toFixed(3) : 0));
  const scenes = OPENS.map(([id], i) => ({id, from: starts[i], to: starts[i + 1] ?? seconds}));
  const cues = Object.fromEntries(scenes.map(s => [s.id, Object.fromEntries(Object.entries(CUES[s.id]).map(([k, phrase]) => [k, find(phrase, s.from)]))])) as Timeline['cues'];
  return {seconds, words: speech.words, scenes, cues};
}
