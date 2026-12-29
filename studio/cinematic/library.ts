// What the Asset Explorer knows about each asset besides its drawing: a readable title, its group, and where it goes when it is added to a scene.
// Titles and groups come from the real names, so a new part gets both by itself. The lists here are only for names that do not read well.
import {CAST_3D, CAST_FLAT, MATERIALS, PLACES, PROPS, TEXTURES, V4_CAST, V4_PLACES, V4_PROPS} from './names.ts';
import {placeOf} from './v4import.ts';
import type {Actor, Prop, Scene, V3} from './format.ts';
import {UPRIGHT} from './view.ts';
import type {Eye} from './view.ts';

export const KINDS = ['character', 'place', 'prop', 'texture', 'material', 'picture'] as const;
export type Kind = typeof KINDS[number];
/** Everything the studio can draw by name. */
export const OFFERED: Record<Exclude<Kind, 'picture'>, readonly string[]> = {character: [...CAST_3D, ...CAST_FLAT, ...V4_CAST], place: [...PLACES, ...V4_PLACES], prop: [...PROPS, ...V4_PROPS], texture: TEXTURES, material: MATERIALS};

const TITLES: Record<string, string> = {
  'places/mexico#Plaza': 'Mexican plaza', 'places/champorado#RainyKitchen': 'Kitchen (first version)', 'places/champorado#MexicoMarket': 'Mexican market (first version)', 'places/kitchen#Kitchen': 'Filipino kitchen', 'places/kitchen#LolaKitchen': 'Lola\'s kitchen', 'places/dining#DoorOpens': 'Dining room, door opens', 'places/galleon#Galleon': 'Galleon deck',
  'props/road#Roads': 'Crossroads', 'props/nature#Room': 'Balut maker\'s house', 'props/nature#Ground': 'Countryside', 'set#Room': 'Plain room',
  'places/kitchen#Table': 'Kitchen table', 'places/kitchen#Chair': 'Kitchen chair', 'places/champorado#Table': 'Long table', 'food/food#Table': 'Food table', 'props/things#CasinoTable': 'Casino table',
  'places/mexico#Stall': 'Mexican stall', 'props/store#Stall': 'Palengke stall', 'food/halohalo#MongoStall': 'Mongo-ya stall', 'places/mexico#Basket': 'Cacao basket', 'places/champorado#Basket': 'Cacao pod basket', 'props/nature#Basket': 'Egg basket',
  'places/mexico#Crate': 'Plank crate', 'props/nature#Crate': 'Wooden crate', 'places/mexico#Sack': 'Bean sack', 'props/nature#Sack': 'Rice sack', 'places/mexico#Jar': 'Clay jar', 'props/nature#Jar': 'Farm jar',
  'places/mexico#Pod': 'Cacao pod', 'places/champorado#Pod': 'Cacao pod (first version)', 'places/champorado#Galleon': 'Small galleon', 'places/champorado#RainWindow': 'Rainy window',
  'food/halohalo#Heap': 'Ube heap', 'food/halohalo#HaloBowl': 'Halo-halo bowl', 'food/halohalo#Crushed': 'Crushed ice', 'food/halohalo#Beans': 'Bowl of beans', 'food/halohalo#Tin': 'Milk tin', 'food/adobo#HaloHalo': 'Halo-halo glass',
  'food/adobo#Morion': 'Spanish helmet', 'food/banana#Board': 'Serving board', 'food/dishes#Slice': 'Turrón slice', 'food/dishes#Turron': 'Turrón', 'food/turon#TuronHalf': 'Half turon', 'props/city#Weed': 'Seaweed', 'props/city#Spire': 'City spire',
  'props/cars#RoadCar': 'Car with driver seat', 'props/city#Car': 'Small car', 'props/city#Tree': 'Round tree', 'props/life#LeafTree': 'Leafy tree', 'props/nature#Banana': 'Banana plant', 'props/nature#Washing': 'Washing line',
  'props/nature#Lamp': 'Oil lamp', 'props/nature#Counter': 'Wooden counter', 'props/store#Counter': 'Store counter', 'props/office#Chair': 'Office chair', 'props/office#Desk': 'Office desk', 'props/office#Tower': 'Computer tower', 'props/office#Plant': 'Office plant',
  'props/office#Window': 'Office window', 'props/office#Clock': 'Wall clock', 'props/office#Phone': 'Desk phone', 'props/road#Sign': 'Yellow road sign', 'props/store#Store': 'Aling Nena\'s store', 'props/store#Langka': 'Langka strips', 'props/store#PlaceMap': 'Philippine map',
  'props/things#MapBoard': 'Route map', 'props/vault#Pile': 'Cash pile', 'props/vault#Ropes': 'Rope barrier', 'props/vault#SecurityCam': 'Security camera', 'set#Lantern': 'Paper lantern', 'props/brgy#Post': 'Electric post', 'props/brgy#Cone': 'Traffic cone', 'props/brgy#House': 'Barangay house',
  'v4:object/money': 'Money (V4)', 'v4:hold/money': 'Money to hold (V4)', 'v4:hold/phone': 'Phone to hold (V4)', 'v4:hold/bag': 'Bag to hold (V4)', 'v4:hold/wallet': 'Wallet to hold (V4)', 'v4:object/question': 'Question mark (V4)', 'v4:furniture/Plant': 'Potted plant (V4)', 'v4:object/plant': 'Small plant (V4)',
  'v4:home': 'Home (V4)', 'v4:gift': 'Gift room (V4)', 'v4:desk': 'Room with a desk (V4)', 'v4:flood': 'Flooded street (V4)', 'v4:livingroom': 'Living room (V4)', 'v4:plain': 'Grey room (V4)', 'props/base#Mat': 'Studio surface',
  noa: 'Noa', amo: 'Amo (boss)', bata: 'Bata (school girl)', kapben: 'Kap Ben', nena: 'Aling Nena', kapitan: 'Kapitan', 'props/newyear#PhoneMessage': 'Phone, message from Anak', 'props/newyear#PhoneReply': 'Phone, Lola\'s reply', 'props/newyear#PhoneBack': 'Phone from behind', 'props/newyear#WindowFireworks': 'Fireworks behind the window', 'props/newyear#Neighbours': 'Family celebrating',
  'food/handa#TubPancit': 'Container of pancit', 'food/handa#TubSpaghetti': 'Container of spaghetti', 'food/handa#TubChicken': 'Container of chicken', 'food/handa#TubLid': 'Container lid', 'food/handa#TubsClosed': 'Closed containers', lola: 'Lola (duster)', lolaHanda: 'Lola (handaan)', apo: 'Apo (granddaughter)',
};
const plain = (name: string) => name.replace(/^v4:/, '').replace(/^.*[#/]/, '').replace(/\.\w+$/, '');
export function titleOf(name: string): string {
  if (Object.hasOwn(TITLES, name)) return TITLES[name];
  const words = plain(name).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').trim().toLowerCase();
  return words[0].toUpperCase() + words.slice(1) + (name.startsWith('v4:toon/') ? ' toon (V4)' : name.startsWith('v4:') ? ' (V4)' : '');
}

/** The words that decide a group, looked for in the part's own name first and in its folder after that. */
const GROUPS: [string, RegExp][] = [
  ['Vehicles', /^(Tricycle|Jeepney|RoadCar|Car|Truck|Ship|Galleon)$/],
  ['Furniture', /(Table|Chair|Desk|Counter|Cabinet|Bed|Nightstand|Bookshelf|Curtain|Chandelier|CeilingLamp|TableLamp|DeskLamp)$/],
  ['Nature', /(Tree|Palm|^Banana$|Grass|Rocks|Fish|Weed|^plant$|^Plant$)/],
  ['Buildings and street', /(House|Hut|Building|Store$|School|Stall|IcePlant|BankFront|Spire|StreetLamp|Post|Wire|Banderitas|Sign|TrafficLight|Cone|Fence|Column|Beacon)/],
  ['Boxes and jars', /(Basket|Crate|Sack|Barrel|^Jar$|shoppingBag|^bag$|trash)/],
  ['Money and bank', /(Cash|Pile$|Money|GoldBars|Vault|BoxWall|Ropes|SecurityCam|FloorSeal|Roulette|Chips|Cards|SlotMachine|Conveyor|money|coin|receipt|wallet)/],
  ['Food and drink', /(coffee|Mug|^Can$|PizzaBox|Donut|CandyJar|^Bottle$|Sachets|Saba|SugarBowl|Langka|DuckEgg|^Pod$|^bottle$)/],
  ['Office and gadgets', /(phone|Phone|laptop|keyboard|mouse|remote|charger|outlet|paper|envelope|photo|clock|book|Book|Calendar|Map)/],
];
const FOLDERS: [string, RegExp][] = [['Food and drink', /^food\//], ['Office and gadgets', /^props\/office/], ['Nature', /^props\/nature/], ['Food and drink', /^props\/store/]];
export function groupOf(name: string, kind: Kind): string {
  if (kind === 'character') return name.startsWith('v4:') ? 'V4 cast (flat)' : (CAST_3D as readonly string[]).includes(name) ? '3D cast' : 'Flat drawings';
  if (kind === 'place') return name.startsWith('v4:') ? 'V4 places' : 'Studio places';
  if (kind === 'texture') return name.startsWith('lib/') ? 'Nature and farm' : 'Realistic sets';
  if (kind === 'material') return name.startsWith('v4:') ? 'V4 toon shading' : 'Studio';
  if (kind === 'picture') return `From the video "${name.split('/')[1]}"`;
  if (/^(Hammer|Lamp|Washing|Knife|Stove|RainWindow|Window|Lantern|Morion|Firecrackers|gift|question|slippers|tissue)$/.test(plain(name))) return 'Household and other';
  return (GROUPS.find(([, words]) => words.test(plain(name))) ?? FOLDERS.find(([, folder]) => folder.test(name)))?.[0] ?? 'Household and other';
}

/** The space an asset takes at size 1, measured from its drawing: lowest and highest corner. */
export type Box = {lo: V3; hi: V3};
/** The usual size in the finished videos; everybody else is .85. */
const SIZE: Record<string, number> = {migo: .64, bunso: .55, pepe: .62, mira: .62, dodong: .62, buboy: .52, kikay: .52, bata: .55, ramon: .95, lupita: .82, pilar: .8, noa: .8, tala: .72, nena: .85, apo: .56};
/** Parts that were drawn very large for a close-up, or very small for a view from above: the size that fits beside people. */
const FIT: Record<string, number> = {'food/banana#BananaCue': .16, 'food/banana#Board': .22, 'food/banana#Saba': .25, 'food/turon#Turon': .25, 'food/turon#TuronHalf': .25, 'food/turon#BananaLeaf': .35, 'food/turon#BambooTray': .28, 'food/turon#TuronPlate': .28,
  'food/adobo#OldBook': .5, 'props/things#Smartphone': .22, 'props/things#LawBook': .6, 'props/city#Car': 3.4, 'props/city#Truck': 3.6, 'props/city#Tree': 2, 'props/city#StreetLamp': 1.8, 'props/city#BankFront': 2, 'props/nature#Hut': 1.6};
/** Things that hang, or belong on a wall: how high their lowest point is. */
const HIGH: Record<string, number> = {'props/things#Chandelier': 1.9, 'props/office#CeilingLamp': 1.9, 'set#Lantern': 1.7, 'props/brgy#Banderitas': 2, 'props/brgy#Wire': 2.4, 'props/vault#SecurityCam': 1.9, 'props/office#Clock': 1.5, 'props/office#Poster': 1.1,
  'props/office#Window': 1.1, 'places/champorado#RainWindow': 1.1, 'props/store#PlaceMap': .9, 'v4:object/question': 1.6, 'v4:object/clock': 1.4, 'props/things#Calendar': 1.2, 'props/store#Sachets': 1.3, 'props/things#Firecrackers': .9, 'v4:detail/outlet': .3};
/** Things with a top to put something on: [height, half its width, half its depth, how far the middle is moved to the front]. */
export const TOPS: Record<string, [number, number, number, number]> = {'places/kitchen#Table': [.8, .85, .3, 0], 'places/dining#FeastTable': [.79, .5, 1.05, 0], 'places/champorado#Table': [.78, 1.05, .32, 0], 'props/office#Desk': [.78, .7, .24, 0], 'props/store#Counter': [.78, .95, .28, 0], 'props/nature#Counter': [.86, 1.1, .35, .55], 'food/food#Table': [.94, .95, .5, .42]};
/** How far one can go in a room before its walls: to the sides, the back and the front. */
const WALLS: Record<string, [number, number, number]> = {'places/kitchen#Kitchen': [1.9, -1.2, 2.6], 'places/dining#DiningRoom': [1.8, -2.3, 2.8], 'places/dining#DoorOpens': [1.8, -2.3, 2.8], 'places/dining#HouseFront': [2.4, .3, 4], 'places/kitchen#LolaKitchen': [1.9, -1.2, 2.6], 'places/champorado#RainyKitchen': [3, -1.2, 4], 'places/champorado#MexicoMarket': [3, -.4, 4], 'places/galleon#Galleon': [1.2, -.4, .4], 'props/nature#Room': [2.6, -1.1, 4], 'set#Room': [2.3, -2.1, 4]};
/** The back wall of a room, for things that hang on one: how far back it is, and from where to where its window is. */
const BACK: Record<string, [number, number, number]> = {'places/kitchen#Kitchen': [-1.25, 0, 0], 'places/dining#DiningRoom': [-2.38, -1.7, 1.4], 'places/dining#DoorOpens': [-2.38, -1.7, 1.4], 'places/kitchen#LolaKitchen': [-1.25, 0, 0], 'places/champorado#RainyKitchen': [-1.2, 0, 0], 'props/nature#Room': [-1.84, .25, 1.2], 'set#Room': [-2.33, 0, 0]};
const FLAT = /#(Clock|Poster|Window|RainWindow|PlaceMap|Calendar|SecurityCam)$|^v4:(object\/clock|detail\/outlet)$/;

const DEG = Math.PI / 180;
/** Where a point is in the picture: across and up from -1 to 1, and how far away. */
export function onScreen({pos, look, fov, shape = UPRIGHT}: Eye, p: V3): V3 {
  const sub = (a: V3, b: V3) => a.map((n, i) => n - b[i]) as V3, dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a: V3) => {const d = Math.hypot(...a) || 1; return a.map(n => n / d) as V3;};
  const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ahead = unit(sub(look, pos)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), to = sub(p, pos), far = Math.max(.01, dot(to, ahead)), k = 1 / Math.tan(fov * DEG / 2);
  return [dot(to, right) / far * k / shape, dot(to, up) / far * k, far];
}
type Solid = {at: V3; half: [number, number]; high: number; person: boolean};
const wide = (b: Box, size: number): [number, number] => [Math.max(-b.lo[0], b.hi[0]) * size, Math.max(-b.lo[2], b.hi[2]) * size];
const PERSON: Box = {lo: [-.4, 0, -.3], hi: [.4, 1.75, .3]}, SOME: Box = {lo: [-.3, 0, -.3], hi: [.3, .5, .3]};

/** Where a new character or prop goes: a free place the camera can see, near what it looks at, that hides nobody. Small things go on a table when there is one.
 *  `boxes` are the measured sizes. */
export function spotFor(name: string, kind: 'character' | 'prop', s: Scene, sight: Eye, boxes: Record<string, Box>): {at: V3; size: number; turn: number} {
  const size = kind === 'character' ? SIZE[name] ?? .85 : FIT[name] ?? 1, box = kind === 'character' ? PERSON : boxes[name] ?? SOME, half = wide(box, size), tall = (box.hi[1] - box.lo[1]) * size;
  // its lowest point stands on the floor, wherever its own middle is; people already have their feet at 0
  const lift = kind === 'character' ? 0 : -box.lo[1] * size, bottom = HIGH[name] ?? 0;
  const solid: Solid[] = [...s.actors.flatMap(a => [a.at, ...(a.to ? [a.to] : [])].map(at => ({at, half: wide(PERSON, a.size ?? 1), high: 1.75 * (a.size ?? 1), person: true}))),
    ...s.props.map(p => {const b = boxes[p.asset] ?? SOME, h = wide(b, p.size ?? 1), side = Math.abs(Math.sin(p.turn ?? 0)) > .7; return {at: [p.at[0], p.at[1] + b.lo[1] * (p.size ?? 1), p.at[2]] as V3, half: (side ? [h[1], h[0]] : h) as [number, number], high: (b.hi[1] - b.lo[1]) * (p.size ?? 1), person: false};})];
  const tops = kind === 'prop' && !(name in HIGH) && Math.max(box.hi[0] - box.lo[0], box.hi[2] - box.lo[2]) * size < .74 && tall < .9 ? s.props.filter(p => p.asset in TOPS && !p.turn) : [], walls = WALLS[s.place];
  const back = FLAT.test(name) ? BACK[s.place] : undefined;
  const around = (n: number, step: number) => Array.from({length: 2 * n + 1}, (_, i) => (i - n) * step);
  const spots: V3[] = tops.length
    ? tops.flatMap(p => {const [y, w, d, front] = TOPS[p.asset], k = p.size ?? 1; return around(8, .125).flatMap(u => [-1, -.5, 0, .5, 1].map(v => [p.at[0] + u * Math.max(0, w * k - half[0]), p.at[1] + y * k, p.at[2] + front * k + v * Math.max(0, d * k - half[1])] as V3));})
    : back ? around(16, .2).map(x => [sight.look[0] + x, bottom, back[0] - box.lo[2] * size] as V3)
    : around(16, .2).flatMap(x => around(16, .2).map(z => [sight.look[0] + x, bottom, sight.look[2] + z] as V3));
  const rect = (at: V3, [w, d]: [number, number], high: number) => {
    const all = [-w, w].flatMap(x => [0, high].flatMap(y => [-d, d].map(z => onScreen(sight, [at[0] + x, at[1] + y, at[2] + z]))));
    return {left: Math.min(...all.map(p => p[0])), right: Math.max(...all.map(p => p[0])), low: Math.min(...all.map(p => p[1])), top: Math.max(...all.map(p => p[1])), far: Math.min(...all.map(p => p[2]))};
  };
  const others = solid.map(o => ({...o, on: rect(o.at, o.half, o.high)}));
  let best = spots[0], least = Infinity;
  for (const at of spots) {
    const me = rect(at, half, tall);
    let cost = .5 * Math.hypot(at[0] - sight.look[0], (at[2] - sight.look[2]) * .7);
    cost += 12 * (Math.max(0, me.right - .94) + Math.max(0, -.94 - me.left)) + 8 * (Math.max(0, me.top - .95) + Math.max(0, -.95 - me.low)) + (me.far < .8 ? 60 : 0);
    if (back) cost += at[0] + half[0] > back[1] && at[0] - half[0] < back[2] && back[1] < back[2] ? 10 : 0;
    else if (walls && !tops.length) cost += 30 * (Math.max(0, Math.abs(at[0]) + half[0] - walls[0]) + Math.max(0, walls[1] + half[1] - at[2]) + Math.max(0, at[2] + half[1] - walls[2]));
    for (const o of others) {
      const over = o.at[1] < at[1] + tall - .02 && at[1] < o.at[1] + o.high - .02;
      if (over) {const x = half[0] + o.half[0] - Math.abs(at[0] - o.at[0]), z = half[1] + o.half[1] - Math.abs(at[2] - o.at[2]); if (x > 0 && z > 0) cost += 6 + 14 * Math.min(x, z);}
      const share = Math.max(0, Math.min(me.right, o.on.right) - Math.max(me.left, o.on.left)) * Math.max(0, Math.min(me.top, o.on.top) - Math.max(me.low, o.on.low));
      // in front of a person is worst; behind one, the new thing itself cannot be seen
      if (share > 0) cost += share / (at[2] > o.at[2] ? (o.on.right - o.on.left) * (o.on.top - o.on.low) : (me.right - me.left) * (me.top - me.low)) * (at[2] > o.at[2] ? (o.person ? 9 : 1.5) : 4);
    }
    if (cost < least) {least = cost; best = at;}
  }
  const round = (n: number) => Math.round(n * 100) / 100 + 0, flat = kind === 'character' && !(CAST_3D as readonly string[]).includes(name);
  // people turn a little towards the middle of the picture, flat drawings and things face the front
  return {at: [round(best[0]), round(best[1] + lift), round(best[2])], size, turn: kind === 'character' && !flat ? round(Math.max(-.4, Math.min(.4, (sight.look[0] - best[0]) * .5))) : 0};
}

/** A short name that nothing else in the scene has. */
export function freeId(name: string, s: Scene): string {
  const base = plain(name).replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(), taken = new Set([...s.actors, ...s.props].map(x => x.id));
  for (let n = 1; ; n++) {const id = n > 1 ? `${base}-${n}` : base; if (!taken.has(id)) return id;}
}
/** The scene with one more character or prop. */
export function add(name: string, kind: 'character' | 'prop', s: Scene, sight: Eye, boxes: Record<string, Box>): {scene: Scene; id: string} {
  const {at, size, turn} = spotFor(name, kind, s, sight, boxes), id = freeId(name, s);
  if (kind === 'prop') {const p: Prop = {id, asset: name, at, ...(turn && {turn}), ...(size !== 1 && {size})}; return {id, scene: {...s, props: [...s.props, p]}};}
  const a: Actor = {id, who: name, at, size, ...(turn && {turn}), ...(name.startsWith('v4:') ? {emotion: 'neutral', motion: 'idle'} : {keys: [{frame: 0, face: 'happy', arms: 'rest'}]})};
  return {id, scene: {...s, actors: [...s.actors, a]}};
}
/** The scene without one of its characters or props. A camera that looked at it goes back to what it looked at before. */
export function remove(id: string, s: Scene): Scene {
  const out = {...s, actors: s.actors.filter(a => a.id !== id), props: s.props.filter(p => p.id !== id)};
  if (out.view?.focus === id) {const {focus: _, ...rest} = out.view; if (rest.view === 'video' && Object.keys(rest).length === 1) delete out.view; else out.view = rest;}
  return out;
}
/** Where everyone is, for the list of what is in a scene. */
export const inScene = (s: Scene) => [...s.actors.map(a => ({id: a.id, name: a.who, kind: 'character' as const, at: placeOf(a, 0).at})), ...s.props.map(p => ({id: p.id, name: p.asset, kind: 'prop' as const, at: p.at}))];
