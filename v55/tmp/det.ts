import {detectAnimals} from '../animals/detect.ts';
const cases = [
  'A brown dog followed Lito to the market.', 'There was no dog in the yard.', 'Mayor Santos worked like a dog all week.', 'The fat cats in the office laughed.',
  '"Beware of dog," the sign said.', 'They ate fried chicken for dinner.', 'Dogs are loyal.', 'She wanted a puppy for her birthday.', 'A horse stood by the river.',
  'Ana petted the cat.', 'Lito fed the two chickens.', 'Maria rescued a puppy named Bantay from the flood.', 'Bantay wagged his tail.', 'The dog fetched the ball.',
  'He is a pig.', 'Those corrupt rats took the money.', 'Walang aso sa bahay.', 'Three chickens pecked at the rice.', 'The rooster crowed at dawn.', 'Ate Joy looked for her lost cat.'];
for (const c of cases) {const r = detectAnimals([{text: c}], ['Lito', 'Ana', 'Maria', 'Joy']); console.log(c.padEnd(48), '|', r.mentions.map(m => `${m.word}:${m.cls}`).join(' '), '|', r.animals.map(a => `${a.id}${a.name ? '(' + a.name + ')' : ''}`).join(','), '|', r.verbs.map(v => `${v.verb}->${v.action ?? v.interaction}${v.supported ? '' : '!'}`).join(','), r.unsupported.length ? '| UNSUP' : '');}
const r = detectAnimals([{text: 'Maria found a puppy named Bantay in the flood.'}, {text: 'She carried Bantay home.'}, {text: 'Bantay followed her everywhere.'}], ['Maria']);
console.log(JSON.stringify(r.verbs), r.names);
