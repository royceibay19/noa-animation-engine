// V5.5 animal library: species definitions (pure data) + the registry of reusable animal designs with stable IDs.
// All artwork is ORIGINAL procedural SVG (v55/render/AnimalArt55.tsx) and all sounds are synthesized by
// v55/audio/animals-synth.mjs (no recordings, no downloads, no third-party assets) - see v55/audio/PROVENANCE.md.
// Units: metres, world scale of the V5 humans (a human actor at scale .8 stands ~1.5 m; rest hand ~0.58 m above ground).

export type Kind = 'quadruped' | 'bird';
export type Gait = 'walk' | 'trot' | 'gallop' | 'hop';
/** Every action an animal can perform. A species lists the subset it supports; anything else is reported. */
export const ANIMAL_ACTIONS = ['idle', 'walk', 'run', 'follow', 'sit', 'rest', 'look', 'wag', 'sniff', 'bark', 'whimper', 'meow', 'purr', 'eat', 'drink',
  'peck', 'cluck', 'crow', 'chirp', 'flap', 'fly', 'land', 'graze', 'moo', 'oink', 'bleat', 'tail-swish', 'carried'] as const;
export type AnimalAction = typeof ANIMAL_ACTIONS[number];

export type Species = {
  id: string; label: string; kind: Kind; aliases: string[];
  /** body length (nose to rump), back / withers height, head height when standing, all metres */
  length: number; height: number; headH: number;
  /** comfortable walking speed and top running speed, m/s; gaits by speed */
  walk: number; run: number; gaits: Gait[];
  coats: Record<string, {base: string; accent?: string; patches?: boolean}>;
  actions: AnimalAction[];
  /** sound ids (v55/public/sfx/animals/<id>.wav) for vocal actions */
  sounds: Partial<Record<AnimalAction, string>>;
  /** families where this species may appear as optional BACKGROUND wildlife (never inside offices, classrooms, wards) */
  wildlife?: string[];
  flies?: boolean; young?: string;
};

const COMMON: AnimalAction[] = ['idle', 'walk', 'run', 'follow', 'look', 'rest', 'eat', 'carried'];
export const SPECIES: Record<string, Species> = {
  dog: {id: 'dog', label: 'Dog', kind: 'quadruped', aliases: ['dog', 'dogs', 'aso', 'askal', 'mutt', 'hound'], length: .78, height: .48, headH: .62, walk: 1.1, run: 3.2, gaits: ['walk', 'trot', 'gallop'],
    coats: {brown: {base: '#9a6a3f', accent: '#e9d8bb'}, black: {base: '#2c2826', accent: '#c79b6b'}, white: {base: '#efe9dd', accent: '#b9a993', patches: true}, tan: {base: '#c99a62', accent: '#f3e6cc'}},
    actions: [...COMMON, 'sit', 'wag', 'sniff', 'bark', 'whimper', 'drink'], sounds: {bark: 'dog_bark', whimper: 'dog_whimper'}, wildlife: ['barangay_street', 'riverbank', 'market'], young: 'puppy'},
  puppy: {id: 'puppy', label: 'Puppy', kind: 'quadruped', aliases: ['puppy', 'puppies', 'pup', 'pups', 'tuta'], length: .42, height: .26, headH: .34, walk: .8, run: 2.2, gaits: ['walk', 'trot', 'gallop'],
    coats: {brown: {base: '#a8774a', accent: '#f0e1c6'}, white: {base: '#f3eee4', accent: '#c9b79c', patches: true}, black: {base: '#34302d', accent: '#d0a676'}, spotted: {base: '#ece4d4', accent: '#5a4436', patches: true}},
    actions: [...COMMON, 'sit', 'wag', 'sniff', 'bark', 'whimper', 'drink'], sounds: {bark: 'puppy_yip', whimper: 'dog_whimper'}},
  cat: {id: 'cat', label: 'Cat', kind: 'quadruped', aliases: ['cat', 'cats', 'kitten', 'kittens', 'pusa', 'kuting'], length: .5, height: .26, headH: .32, walk: .7, run: 2.6, gaits: ['walk', 'trot', 'gallop'],
    coats: {orange: {base: '#d98c3f', accent: '#f6dfc0'}, grey: {base: '#8b8f96', accent: '#d9dcdf'}, black: {base: '#2a2829', accent: '#5a5658'}, calico: {base: '#f1e7d6', accent: '#c46f2d', patches: true}},
    actions: [...COMMON, 'sit', 'sniff', 'meow', 'purr', 'drink'], sounds: {meow: 'cat_meow', purr: 'cat_purr'}, wildlife: ['barangay_street', 'market']},
  chicken: {id: 'chicken', label: 'Chicken (hen)', kind: 'bird', aliases: ['chicken', 'chickens', 'hen', 'hens', 'manok', 'inahin'], length: .4, height: .3, headH: .42, walk: .6, run: 2.0, gaits: ['walk'],
    coats: {brown: {base: '#a8643a', accent: '#d9a15e'}, white: {base: '#f2eee4', accent: '#e1d5bf'}, black: {base: '#2f2b2a', accent: '#5b4a40'}},
    actions: [...COMMON.filter(a => a !== 'carried'), 'carried', 'peck', 'cluck', 'flap'], sounds: {cluck: 'hen_cluck'}, wildlife: ['barangay_street', 'riverbank', 'market']},
  rooster: {id: 'rooster', label: 'Rooster', kind: 'bird', aliases: ['rooster', 'roosters', 'cock', 'tandang', 'manok na tandang'], length: .48, height: .36, headH: .55, walk: .7, run: 2.2, gaits: ['walk'],
    coats: {red: {base: '#9c3b24', accent: '#2f5a3c'}, golden: {base: '#c07a2c', accent: '#2c3d5a'}, white: {base: '#f1ece2', accent: '#3a3a3a'}},
    actions: [...COMMON, 'peck', 'crow', 'flap'], sounds: {crow: 'rooster_crow'}, wildlife: ['barangay_street', 'riverbank']},
  bird: {id: 'bird', label: 'Small bird (maya)', kind: 'bird', aliases: ['bird', 'birds', 'sparrow', 'sparrows', 'maya', 'ibon'], length: .15, height: .09, headH: .12, walk: .5, run: 1.2, gaits: ['hop'],
    coats: {brown: {base: '#8a5d3b', accent: '#e8d9bf'}, grey: {base: '#7d7f83', accent: '#e4e2dc'}},
    actions: ['idle', 'walk', 'look', 'rest', 'eat', 'peck', 'chirp', 'flap', 'fly', 'land'], sounds: {chirp: 'bird_chirp', flap: 'wing_flap', fly: 'wing_flap'}, wildlife: ['barangay_street', 'riverbank', 'market', 'flood_control_site'], flies: true},
  carabao: {id: 'carabao', label: 'Carabao (water buffalo)', kind: 'quadruped', aliases: ['carabao', 'carabaos', 'kalabaw', 'water buffalo'], length: 2.3, height: 1.35, headH: 1.3, walk: .9, run: 2.0, gaits: ['walk', 'trot'],
    coats: {grey: {base: '#5f5d5c', accent: '#8a8582'}, dark: {base: '#3f3c3b', accent: '#6c6662'}},
    actions: ['idle', 'walk', 'run', 'follow', 'look', 'rest', 'eat', 'graze', 'moo', 'tail-swish'], sounds: {moo: 'carabao_low'}, wildlife: ['riverbank']},
  cow: {id: 'cow', label: 'Cow', kind: 'quadruped', aliases: ['cow', 'cows', 'cattle', 'baka', 'calf'], length: 2.0, height: 1.3, headH: 1.25, walk: .9, run: 2.2, gaits: ['walk', 'trot'],
    coats: {brown: {base: '#8a5a36', accent: '#efe6d6'}, spotted: {base: '#f1ece2', accent: '#2d2a29', patches: true}},
    actions: ['idle', 'walk', 'run', 'follow', 'look', 'rest', 'eat', 'graze', 'moo', 'tail-swish'], sounds: {moo: 'cow_moo'}, wildlife: ['riverbank']},
  pig: {id: 'pig', label: 'Pig', kind: 'quadruped', aliases: ['pig', 'pigs', 'baboy', 'piglet', 'piglets', 'biik', 'hog', 'hogs'], length: 1.0, height: .55, headH: .5, walk: .7, run: 2.0, gaits: ['walk', 'trot'],
    coats: {pink: {base: '#e3a99b', accent: '#c98476'}, black: {base: '#353131', accent: '#5a5250'}, spotted: {base: '#e9c0b2', accent: '#3d3433', patches: true}},
    actions: ['idle', 'walk', 'run', 'follow', 'look', 'rest', 'eat', 'sniff', 'oink'], sounds: {oink: 'pig_oink'}},
  goat: {id: 'goat', label: 'Goat', kind: 'quadruped', aliases: ['goat', 'goats', 'kambing', 'kid goat'], length: .95, height: .7, headH: .85, walk: .9, run: 2.6, gaits: ['walk', 'trot', 'gallop'],
    coats: {white: {base: '#f0ece2', accent: '#cfc6b6'}, brown: {base: '#8f633f', accent: '#e3d2b4'}, black: {base: '#302c2b', accent: '#e8e0d0', patches: true}},
    actions: ['idle', 'walk', 'run', 'follow', 'look', 'rest', 'eat', 'graze', 'bleat'], sounds: {bleat: 'goat_bleat'}, wildlife: ['riverbank']},
};
/** Words that name animals this engine CANNOT draw: reported explicitly, never replaced by another species. */
export const UNSUPPORTED_SPECIES = ['horse', 'horses', 'kabayo', 'duck', 'ducks', 'pato', 'itik', 'snake', 'snakes', 'ahas', 'monkey', 'monkeys', 'unggoy', 'fish', 'isda',
  'rat', 'rats', 'mouse', 'mice', 'daga', 'cow-calf', 'eagle', 'agila', 'crocodile', 'buwaya', 'frog', 'palaka', 'lizard', 'butiki', 'tuko', 'rabbit', 'kuneho', 'turtle', 'pagong', 'parrot', 'dove', 'kalapati', 'owl', 'kuwago', 'bat', 'paniki', 'deer', 'usa', 'sheep', 'tupa', 'lion', 'tiger', 'bear', 'elephant', 'insect', 'butterfly', 'paruparo', 'mosquito', 'lamok', 'ant', 'langgam', 'cockroach', 'ipis'];

// ---------------------------------------------------------------- registry: reusable designs with stable IDs
export type AnimalDesign = {id: string; species: string; age: 'young' | 'adult'; coat: string; size: number; name?: string; note?: string};
/** Stable IDs: never renamed or reused for a different look (add a new id instead). size = scale on the species size. */
export const REGISTRY: AnimalDesign[] = [
  {id: 'dog-brown', species: 'dog', age: 'adult', coat: 'brown', size: 1},
  {id: 'dog-black', species: 'dog', age: 'adult', coat: 'black', size: 1.05},
  {id: 'dog-white', species: 'dog', age: 'adult', coat: 'white', size: .95},
  {id: 'puppy-brown', species: 'puppy', age: 'young', coat: 'brown', size: 1},
  {id: 'puppy-spotted', species: 'puppy', age: 'young', coat: 'spotted', size: 1},
  {id: 'cat-orange', species: 'cat', age: 'adult', coat: 'orange', size: 1},
  {id: 'cat-grey', species: 'cat', age: 'adult', coat: 'grey', size: 1},
  {id: 'cat-calico', species: 'cat', age: 'adult', coat: 'calico', size: .95},
  {id: 'hen-brown', species: 'chicken', age: 'adult', coat: 'brown', size: 1},
  {id: 'hen-white', species: 'chicken', age: 'adult', coat: 'white', size: 1},
  {id: 'rooster-red', species: 'rooster', age: 'adult', coat: 'red', size: 1},
  {id: 'maya-brown', species: 'bird', age: 'adult', coat: 'brown', size: 1},
  {id: 'carabao-grey', species: 'carabao', age: 'adult', coat: 'grey', size: 1},
  {id: 'cow-brown', species: 'cow', age: 'adult', coat: 'brown', size: 1},
  {id: 'pig-pink', species: 'pig', age: 'adult', coat: 'pink', size: 1},
  {id: 'goat-white', species: 'goat', age: 'adult', coat: 'white', size: 1},
];
export const designOf = (id: string) => {const d = REGISTRY.find(x => x.id === id); if (!d) throw new Error(`unknown animal design "${id}" (registry: ${REGISTRY.map(x => x.id).join(', ')})`); return d;};
/** Default design for a species (+ optional coat word from the text, e.g. "a black dog"). */
export function designFor(species: string, coatWord?: string): AnimalDesign {
  const all = REGISTRY.filter(d => d.species === species);
  if (!all.length) throw new Error(`no registry design for species ${species}`);
  return (coatWord && all.find(d => d.coat === coatWord)) || all[0];
}
export const COAT_WORDS: Record<string, string> = {brown: 'brown', black: 'black', white: 'white', orange: 'orange', ginger: 'orange', grey: 'grey', gray: 'grey', spotted: 'spotted', red: 'red', pink: 'pink', tan: 'tan', calico: 'calico', itim: 'black', puti: 'white', kayumanggi: 'brown'};

export function validateRegistry(): string[] {
  const errs: string[] = [], ids = new Set<string>();
  for (const d of REGISTRY) {
    if (ids.has(d.id)) errs.push(`duplicate id ${d.id}`); ids.add(d.id);
    const s = SPECIES[d.species]; if (!s) {errs.push(`${d.id}: unknown species ${d.species}`); continue;}
    if (!s.coats[d.coat]) errs.push(`${d.id}: coat ${d.coat} not defined for ${d.species}`);
    if (!(d.size > .5 && d.size < 1.6)) errs.push(`${d.id}: size ${d.size} out of range`);
  }
  for (const s of Object.values(SPECIES)) for (const a of s.actions) if (!ANIMAL_ACTIONS.includes(a)) errs.push(`${s.id}: unknown action ${a}`);
  return errs;
}
