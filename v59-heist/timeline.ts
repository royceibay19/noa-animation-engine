// When everything happens in the heist video, taken from the word times of the recording.
export type Word = {text: string; start: number; end: number};
export type Speech = {duration: number; words: Word[]};
export type SceneId = 'vault' | 'map' | 'paano' | 'hacker' | 'send' | 'printer' | 'kape' | 'araw' | 'jupiter' | 'barko' | 'harang' | 'lusot' | 'casino' | 'nabawi' | 'paanopumasok' | 'email' | 'ending';
export type Scene = {id: SceneId; from: number; to: number};
export type Timeline = {seconds: number; words: Word[]; scenes: Scene[]; cues: Record<SceneId, Record<string, number>>};

const LEAD = .2, TAIL = 1.4;
const OPENS: [SceneId, string][] = [['vault', 'May nagnakaw'], ['map', 'At ang pera'], ['paano', 'Paano nangyari'], ['hacker', 'Noong'], ['send', 'Nagpadala'],
  ['printer', 'Dapat sana'], ['kape', 'Sabi ng'], ['araw', 'Pinili'], ['jupiter', 'Halos makuha'], ['barko', 'Nasa Jupiter'], ['harang', 'Naghinala'],
  ['lusot', 'Pero nakalusot'], ['casino', 'Pagdating'], ['nabawi', 'Maliit'], ['paanopumasok', 'At alam'], ['email', 'Isang email'], ['ending', 'Kaya bago']];
// the words that set something off, per scene (found in order, after the scene opens)
const CUES: Record<SceneId, Record<string, string>> = {
  vault: {nagnakaw: 'nagnakaw', bangko: 'bangko', pero: 'pero', pumasok: 'pumasok'},
  map: {pera: 'pera', dito: 'Dito', pinas: 'Pilipinas'},
  paano: {paano: 'Paano'},
  hacker: {hacker: 'hacker', pasok: 'nakapasok', bangladesh: 'Bangladesh'},
  send: {utos: 'utos', york: 'New York', tago: 'nakatago', ilipat: 'ilipat', bilyon: 'bilyong'},
  printer: {papel: 'papel', mabisto: 'mabisto', sinira: 'sinira', printer: 'printer'},
  kape: {sira: 'Sira', kape: 'Magkakape', ako: 'ako'},
  araw: {araw: 'araw', bangladesh: 'Bangladesh', york: 'New York', pinas: 'Pilipinas', holiday: 'holiday', chinese: 'Chinese'},
  jupiter: {makuha: 'makuha', pero: 'Pero', salita: 'salita', jupiter: 'Jupiter'},
  barko: {street: 'Street', makati: 'Makati', barko: 'barko', bawal: 'bawal', jupiter: 'Jupiter din'},
  harang: {york: 'New York', naharang: 'naharang'},
  lusot: {nakalusot: 'nakalusot', walumpu: "walumpu't", apat: 'apat', piso: 'piso'},
  casino: {inilabas: 'inilabas', casino: 'casino', bakit: 'Bakit', noon: 'noon', batas: 'batas', marumi: 'maruming'},
  nabawi: {bahagi: 'bahagi', nabawi: 'nabawi'},
  paanopumasok: {paano: 'paano', hacker: 'hacker'},
  email: {email: 'email', galing: 'galing', trabaho: 'trabaho', empleyado: 'empleyado', click: 'nag-click'},
  ending: {bago: 'bago', click: 'mag-click', isip: 'mag-isip', bilyon: 'bilyon', kapalit: 'kapalit'},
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
