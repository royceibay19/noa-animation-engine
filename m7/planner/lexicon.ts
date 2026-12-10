// M7 planner vocabulary (DATA ONLY, story-agnostic). Every entry maps English narration cues to something the
// M4 staging library and the M6 renderer can actually draw. Anything a story needs that is not here is reported
// as unsupported - the planner never substitutes an unrelated scene.

/** Location cues -> M4 location key. Weight = how specific the cue is. */
export const LOCATION_CUES: {key: string; id: string; layout: string; cues: Record<string, number>; describe: string}[] = [
  {key: 'bedroom/default', id: 'bedroom', layout: 'default', describe: 'a small bedroom (bed, nightstand, standing mirror)',
    cues: {bedroom: 3, bed: 2, woke: 2, wake: 2, wakes: 2, alarm: 2, mirror: 2, sleep: 2, slept: 2, pillow: 2}},
  {key: 'family_kitchen/table', id: 'family_kitchen', layout: 'table', describe: 'a family kitchen with a dining table',
    cues: {kitchen: 3, dinner: 2, breakfast: 2, lunch: 2, table: 1, rice: 2, meal: 2, cook: 2, cooks: 2, cooked: 2, eat: 1, eats: 1, ate: 1, plate: 2, calendar: 2, family: 1, children: 1}},
  {key: 'barangay_street/doorstep', id: 'barangay_street', layout: 'doorstep', describe: 'a barangay street at a house doorstep',
    cues: {door: 2, doorstep: 3, knock: 2, knocked: 2, knocks: 2, neighbor: 1, neighbors: 1, candidate: 2, campaign: 2, vote: 2, votes: 2, voter: 2, election: 2, outside: 1}},
  {key: 'gov_office/office_floor', id: 'gov_office', layout: 'office_floor', describe: 'a public permits office with a front counter',
    cues: {office: 3, permit: 2, permits: 2, clerk: 3, counter: 2, stamp: 2, stamped: 2, stamps: 2, form: 1, forms: 1, application: 2, municipal: 2, city: 1, hall: 1, official: 1, desk: 1, drawer: 1, government: 2, job: 1, work: 1, workplace: 2, agency: 2}},
  {key: 'flooded_street/default', id: 'flooded_street', layout: 'default', describe: 'a flooded street in heavy rain',
    cues: {flood: 3, flooded: 3, floods: 3, floodwater: 3, flooding: 3, wade: 2, wading: 2, waist: 1, typhoon: 2, storm: 1, rose: 1}},
  {key: 'riverbank/default', id: 'riverbank', layout: 'default', describe: 'a muddy riverbank with a project sign',
    cues: {river: 3, riverbank: 3, dike: 3, canal: 2, bank: 1, sign: 2, construction: 2, site: 1, project: 1, bridge: 1}},
];
/** The explainer location: used ONLY for sentences addressed to the viewer (you / we / ask yourself) or concepts. */
export const EXPLAINER = {key: 'mind_space/default', id: 'mind_space', layout: 'default', describe: "Noa's explainer space (talks to the viewer)"};
export const VIEWER_WORDS = /^(you|your|youd|youre|yourself|we|us|our)$/;

/** Words that name places this engine CANNOT draw: a story set there is rejected with a clear error. */
export const UNSUPPORTED_PLACES = /^(hospital|hospitals|clinic|school|schools|classroom|church|market|mall|airport|beach|forest|mountain|farm|ship|boat|train|bus|jeepney|car|restaurant|hotel|prison|jail|court|courtroom|stadium|factory|mine|space|moon|park|jungle|desert|village)$/;

export const TIME_CUES: Record<string, 'day' | 'dusk' | 'night'> = {morning: 'day', noon: 'day', afternoon: 'day', today: 'day', evening: 'dusk', dusk: 'dusk', sunset: 'dusk', night: 'night', tonight: 'night', midnight: 'night', dark: 'night'};
export const WEATHER_CUES: Record<string, 'rain' | 'flood'> = {rain: 'rain', rainy: 'rain', raining: 'rain', rained: 'rain', storm: 'rain', typhoon: 'rain', flood: 'flood', flooded: 'flood', floods: 'flood', floodwater: 'flood', flooding: 'flood'};
export const TIME_JUMP = /^(later|next|after|afterwards|weeks|months|years|days|yesterday|tomorrow|ago|once|since|when|every|last)$/;

/** Role nouns -> role id. Designs are assigned automatically (a name equal to a design uses that design). */
export const ROLE_NOUNS: Record<string, string> = {
  mother: 'mother', mom: 'mother', mama: 'mother', father: 'father', dad: 'father', papa: 'father',
  son: 'child', daughter: 'child', child: 'child', kid: 'child', kids: 'child', children: 'child',
  clerk: 'clerk', officer: 'clerk', official: 'clerk', employee: 'clerk', staff: 'clerk', secretary: 'clerk',
  contractor: 'contractor', engineer: 'contractor', candidate: 'candidate', politician: 'candidate', mayor: 'candidate',
  buyer: 'candidate', someone: 'stranger', somebody: 'stranger', stranger: 'stranger', man: 'stranger', woman: 'stranger', neighbor: 'neighbor', neighbour: 'neighbor', visitor: 'visitor', citizen: 'visitor', customer: 'visitor', driver: 'driver',
};
export const DESIGNS = ['noa', 'sam', 'mia', 'alex', 'emma', 'james'] as const;
export const CHILD_ROLES = /^(child)$/;

/** Prop cues -> prop id (only props with a real visual in the M3/M4 renderer). */
export const PROP_CUES: Record<string, string> = {
  envelope: 'envelope', envelopes: 'envelope', bribe: 'envelope',
  cash: 'money', money: 'money', bills: 'money', pesos: 'money', fee: 'money', payment: 'money',
  coin: 'coin', coins: 'coin', change: 'coin',
  rice: 'rice_container', plate: 'plate', plates: 'plate', meal: 'plate', food: 'plate',
  calendar: 'wall_calendar', form: 'permit_form', forms: 'permit_form', permit: 'permit_form', application: 'permit_form', papers: 'permit_form', document: 'permit_form', documents: 'permit_form', receipt: 'permit_form',
  bucket: 'bucket', bag: 'bag', groceries: 'bag', sign: 'SIGN', signboard: 'SIGN', billboard: 'SIGN', clock: 'clock', alarm: 'clock', mirror: 'mirror',
};
/** Props that need a surface and cannot float: anchor types (mirrors M4 propLibrary). */
export const PROP_ANCHORS: Record<string, string[]> = {
  envelope: ['table', 'counter'], money: ['table', 'counter'], coin: ['table', 'counter'], rice_container: ['table'], plate: ['table'],
  wall_calendar: ['wall'], permit_form: ['counter', 'table'], bucket: ['ground'], bag: ['ground'], clock: ['nightstand', 'table'], mirror: ['ground'],
  signboard_blank: ['sign'], billboard: ['billboard'],
};
export const HOLDABLE = new Set(['envelope', 'money', 'permit_form', 'bag', 'bucket', 'clock', 'plate']);

/** Verb cues -> plan verb understood by the M4 staging compiler. kind: how actor/target are resolved. */
export type VerbRule = {verb: string; kind: 'give' | 'offer' | 'prop' | 'self' | 'move' | 'other'};
export const VERB_CUES: Record<string, VerbRule> = {
  gives: {verb: 'hand-over', kind: 'give'}, gave: {verb: 'hand-over', kind: 'give'}, give: {verb: 'hand-over', kind: 'give'}, hands: {verb: 'hand-over', kind: 'give'}, handed: {verb: 'hand-over', kind: 'give'},
  pays: {verb: 'hand-over', kind: 'give'}, paid: {verb: 'hand-over', kind: 'give'}, pay: {verb: 'hand-over', kind: 'give'},
  offers: {verb: 'offer', kind: 'offer'}, offered: {verb: 'offer', kind: 'offer'}, slid: {verb: 'offer', kind: 'offer'}, slides: {verb: 'offer', kind: 'offer'}, holds: {verb: 'offer', kind: 'offer'},
  refuses: {verb: 'refuse', kind: 'other'}, refused: {verb: 'refuse', kind: 'other'}, rejects: {verb: 'refuse', kind: 'other'}, rejected: {verb: 'refuse', kind: 'other'}, declined: {verb: 'refuse', kind: 'other'},
  waits: {verb: 'hesitate', kind: 'self'}, waited: {verb: 'hesitate', kind: 'self'}, hesitates: {verb: 'hesitate', kind: 'self'}, hesitated: {verb: 'hesitate', kind: 'self'}, pauses: {verb: 'hesitate', kind: 'self'}, paused: {verb: 'hesitate', kind: 'self'},
  counts: {verb: 'count-money', kind: 'prop'}, counted: {verb: 'count-money', kind: 'prop'},
  stamps: {verb: 'stamp', kind: 'prop'}, stamped: {verb: 'stamp', kind: 'prop'},
  checks: {verb: 'inspect', kind: 'prop'}, checked: {verb: 'inspect', kind: 'prop'}, reads: {verb: 'inspect', kind: 'prop'}, read: {verb: 'inspect', kind: 'prop'}, studies: {verb: 'inspect', kind: 'prop'},
  looks: {verb: 'look', kind: 'other'}, looked: {verb: 'look', kind: 'other'}, stares: {verb: 'inspect', kind: 'prop'}, stared: {verb: 'inspect', kind: 'prop'}, watches: {verb: 'look', kind: 'other'}, watched: {verb: 'look', kind: 'other'},
  walks: {verb: 'walk', kind: 'move'}, walked: {verb: 'walk', kind: 'move'}, went: {verb: 'walk', kind: 'move'}, goes: {verb: 'walk', kind: 'move'}, arrives: {verb: 'walk', kind: 'move'}, arrived: {verb: 'walk', kind: 'move'}, returns: {verb: 'walk', kind: 'move'}, returned: {verb: 'walk', kind: 'move'}, came: {verb: 'walk', kind: 'move'}, comes: {verb: 'walk', kind: 'move'},
  runs: {verb: 'run', kind: 'move'}, ran: {verb: 'run', kind: 'move'}, wades: {verb: 'wade', kind: 'move'}, waded: {verb: 'wade', kind: 'move'}, wading: {verb: 'wade', kind: 'move'},
  wakes: {verb: 'wake-up', kind: 'self'}, woke: {verb: 'wake-up', kind: 'self'}, stands: {verb: 'stand-up', kind: 'self'}, stood: {verb: 'stand-up', kind: 'self'}, sits: {verb: 'sit', kind: 'self'}, sat: {verb: 'sit', kind: 'self'},
  smiles: {verb: 'smile', kind: 'self'}, smiled: {verb: 'smile', kind: 'self'}, sighs: {verb: 'slump', kind: 'self'}, sighed: {verb: 'slump', kind: 'self'}, cries: {verb: 'slump', kind: 'self'}, cried: {verb: 'slump', kind: 'self'},
  realizes: {verb: 'shock', kind: 'self'}, realized: {verb: 'shock', kind: 'self'}, gasps: {verb: 'shock', kind: 'self'}, shrugs: {verb: 'shrug', kind: 'self'}, shrugged: {verb: 'shrug', kind: 'self'},
  serves: {verb: 'serve-food', kind: 'prop'}, served: {verb: 'serve-food', kind: 'prop'}, cooks: {verb: 'serve-food', kind: 'prop'}, cooked: {verb: 'serve-food', kind: 'prop'},
  flips: {verb: 'turn-object', kind: 'prop'}, flipped: {verb: 'turn-object', kind: 'prop'}, points: {verb: 'point', kind: 'prop'}, pointed: {verb: 'point', kind: 'prop'},
  knocks: {verb: 'knock', kind: 'prop'}, knocked: {verb: 'knock', kind: 'prop'},
  puts: {verb: 'place', kind: 'prop'}, put: {verb: 'place', kind: 'prop'}, places: {verb: 'place', kind: 'prop'}, placed: {verb: 'place', kind: 'prop'}, drops: {verb: 'place', kind: 'prop'}, dropped: {verb: 'place', kind: 'prop'}, leaves: {verb: 'place', kind: 'prop'},
  takes: {verb: 'pick-up', kind: 'prop'}, took: {verb: 'pick-up', kind: 'prop'}, grabs: {verb: 'pick-up', kind: 'prop'}, grabbed: {verb: 'pick-up', kind: 'prop'}, picks: {verb: 'pick-up', kind: 'prop'}, picked: {verb: 'pick-up', kind: 'prop'},
};
/** Verbs that need a prop target; without a placeable prop they become a look at the other person. */
export const NEEDS_PROP = new Set(['count-money', 'stamp', 'inspect', 'serve-food', 'turn-object', 'place', 'pick-up']);

export const EMOTION_CUES: Record<string, string> = {
  happy: 'happy', smile: 'happy', smiles: 'happy', proud: 'happy', hope: 'hopeful', hopes: 'hopeful', hopeful: 'hopeful',
  sad: 'sad', alone: 'sad', cries: 'sad', tired: 'sad', quietly: 'sad', afraid: 'fear', scared: 'fear', fear: 'fear', worried: 'worried', worry: 'worried',
  angry: 'angry', shocked: 'shocked', realizes: 'shocked', suddenly: 'shocked', nobody: 'worried', never: 'worried', again: 'worried',
};
