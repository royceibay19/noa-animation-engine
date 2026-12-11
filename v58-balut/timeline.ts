// When everything happens in the balut video, taken from the word times of the recording.
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
export type SceneId = 'hook' | 'pateros' | 'pick' | 'basket' | 'watch' | 'problem' | 'how' | 'dark' | 'reveal' | 'ending';
export type Scene = {id: SceneId; from: number; to: number};
export type Timeline = {seconds: number; words: Word[]; scenes: Scene[]; cues: Record<SceneId, Record<string, number>>};

const LEAD = .2, TAIL = 1.4;
const OPENS: [SceneId, string][] = [['hook', 'Kinuha'], ['pateros', 'Kasi dito'], ['pick', 'Una'], ['basket', 'Tapos'], ['watch', 'Araw'],
  ['problem', 'Pero may'], ['how', 'So paano'], ['dark', 'Isang gabi'], ['reveal', 'May mga'], ['ending', 'Kaya mamayang']];
// the words that set something off, per scene (found in order, after the scene opens)
const CUES: Record<SceneId, Record<string, string>> = {
  hook: {itlog: 'itlog', itik: 'itik', sinadya: 'sinadya', huwag: 'huwag', mapisa: 'mapisa'},
  pateros: {pateros: 'Pateros', balut: 'balut', dati: 'Dati', isandaan: 'isandaang', noong: 'Noong', dalawa: 'dalawa', natira: 'natira'},
  pick: {pinipili: 'pinipili', bago: 'bago', walang: 'walang', bitak: 'bitak'},
  basket: {inilalagay: 'inilalagay', basket: 'basket', mainit: 'mainit', ipa: 'ipa', lamigin: 'lamigin'},
  watch: {araw: 'Araw', gabi: 'gabi', bantay: 'binabantayan', isa: 'Isang linggo', dalawa: 'Dalawang'},
  problem: {problema: 'problema', labas: 'labas', pare: 'magkakamukha', sisiw: 'sisiw', wala: 'wala', binasag: 'binasag', sayang: 'sayang'},
  how: {paano: 'paano', inalog: 'Inalog', hindi: 'Hindi', inamoy: 'Inamoy', rin: 'rin', hula: 'Hinulaan', lalong: 'Lalong'},
  dark: {pinatay: 'pinatay', ilaw: 'ilaw', isa: 'isa', itinapat: 'Itinapat', liwanag: 'liwanag', lumitaw: 'lumitaw', loob: 'loob'},
  reveal: {ugat: 'ugat', sanga: 'sanga', anino: 'anino', buhay: 'Buhay', balut: 'Balut', eh: 'Eh', walang: 'walang', penoy: 'penoy'},
  ending: {gabi: 'gabi', narinig: 'narinig', sigaw: 'Baluuut', tandaan: 'tandaan', sumilip: 'sumilip', niyan: 'niyan'},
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
