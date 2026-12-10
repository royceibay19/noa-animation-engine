// V5.5 animal detection for the planner (pure). An animal word is NOT enough to put an animal on screen: each mention
// is classified, and only LITERAL mentions create story animals.
//   literal      "A brown dog followed Ana."                       -> story animal (count, coat, name, actions)
//   negated      "There was no dog." / "without a cat" / "walang aso" -> not shown
//   figurative   idioms, similes, people called animals ("worked like a dog", "fat cats", "watchdog", "you pig")
//   quoted       inside quotation marks ('"Beware of dog," the sign said.')
//   food         "fried chicken", "chicken adobo", "hot dog", "pork"
//   generic      species statements ("Dogs are loyal.")
//   hypothetical wishes / conditions / searching for an absent animal ("she wanted a puppy", "if a dog came",
//                "looking for her lost cat")
//   unsupported  species this engine cannot draw (horse, duck, ...) -> reported explicitly, never substituted
// Verbs around a literal mention become animal actions or human-animal interactions; unknown verbs are reported.
import {SPECIES, UNSUPPORTED_SPECIES, COAT_WORDS, designFor} from './species.ts';
import type {AnimalAction} from './species.ts';

export type MentionClass = 'literal' | 'negated' | 'figurative' | 'quoted' | 'food' | 'generic' | 'hypothetical' | 'unsupported' | 'name';
export type Mention = {sentence: number; word: string; index: number; species: string | null; cls: MentionClass; why: string};
export type StoryAnimal = {id: string; species: string; design: string; coat?: string; name?: string; introducedIn: number; sentences: number[]; owner?: string};
export type AnimalVerb = {sentence: number; animal: string; verb: string; action?: AnimalAction; interaction?: 'follow' | 'pet' | 'feed' | 'carry' | 'rescue'; human?: string; supported: boolean; why: string};
export type DetectResult = {animals: StoryAnimal[]; mentions: Mention[]; verbs: AnimalVerb[]; unsupported: string[]; names: string[]; notes: string[]};

const tok = (s: string) => [...s.matchAll(/[A-Za-zÀ-ÿ'’-]+|\d+|["“”‘]|[.,;:!?]/g)].map(m => ({w: m[0], at: m.index!}));
const low = (w: string) => w.toLowerCase().replace(/[’']s$/, '').replace(/’/g, "'");
const ALIAS = new Map<string, string>();
for (const sp of Object.values(SPECIES)) for (const a of sp.aliases) if (!a.includes(' ')) ALIAS.set(a, sp.id);
const UNSUP = new Set(UNSUPPORTED_SPECIES);
const NUM: Record<string, number> = {one: 1, a: 1, an: 1, two: 2, three: 3, four: 4, five: 5, six: 6, couple: 2, pair: 2, several: 3, some: 2, many: 4, isang: 1, dalawang: 2, tatlong: 3};
const IDIOMS: [RegExp, string][] = [
  [/\b(work(s|ed|ing)?|tired|sick|loyal|hungry|stubborn|eat(s|ing)?|ate|sweat(s|ed|ing)?|fight(s|ing)?|fought)\b[^.,;]{0,12}\b(like|as)\s+(an?\s+)?(\w+\s+)?(dog|pig|cat|carabao|cow|goat|bird|chicken|horse|kalabaw)s?\b/i, 'simile'],
  [/\b(like|as)\s+an?\s+(\w+\s+)?(dog|pig|cat|carabao|cow|goat|bird|chicken|kalabaw)\b/i, 'simile'],
  [/\braining cats and dogs\b|\bcat got (your|his|her) tongue\b|\blet the cat out of the bag\b|\bcat and mouse\b|\bcurious as a cat\b/i, 'idiom'],
  [/\bfat[- ]cats?\b|\bcopycats?\b|\bcatwalk\b|\bcat ?nap\b/i, 'idiom'],
  [/\bwatch ?dogs?\b|\bunderdogs?\b|\btop dog\b|\bdog days\b|\bdog[- ]tired\b|\bdog[- ]eared\b|\bdogged(ly)?\b|\bin the doghouse\b|\bhot ?dogs?\b|\bdog[- ]eat[- ]dog\b|\bsleeping dogs\b|\bold dog\b[^.]*\bnew tricks\b/i, 'idiom'],
  [/\bearly birds?\b|\bbirds? of a feather\b|\btwo birds\b|\bbird'?s[- ]eye\b|\bbird ?brain\b|\blittle bird told\b/i, 'idiom'],
  [/\bchicken(ed|s)? out\b|\bchicken feed\b|\bcount(ing)? (your|their|his|her) chickens\b|\bno spring chicken\b|\bwhich came first\b/i, 'idiom'],
  [/\bguinea pigs?\b|\bpig(s|ged)? out\b|\bpigheaded\b|\bpigtails?\b|\bpiggy ?bank\b|\bwhen pigs fly\b|\blipstick on a pig\b|\bpork barrel\b|\broad hogs?\b|\bhog(s|ged|ging)? (the|all)\b/i, 'idiom'],
  [/\bscapegoats?\b|\bgoatee\b|\bget (my|your|his|her) goat\b|\bthe goat\b(?= of)/i, 'idiom'],
  [/\bcash cows?\b|\bsacred cows?\b|\bholy cow\b|\btill the cows come home\b|\bhave a cow\b/i, 'idiom'],
  [/\b(you|those|these|such)\s+(\w+\s+)?(dogs?|pigs?|rats?|snakes?|cats?|vultures?|sharks?|buwaya|baboy)\b/i, 'insult'],
  [/\b(?!(?:There|Here|This|That|What|Where|It)\b)(he|she|they|i|we|you|[A-Z][a-z]+)\s+(is|was|were|are|'s)\s+(a|an|such a|such an)?\s*(?!(?:no|not|never)\b)(\w+\s+)?(pig|dog|snake|rat|vulture|shark|crocodile|buwaya|chicken|cow|goat)s?\b/, 'metaphor'],
  [/\b(corrupt|greedy|crooked)\s+(\w+\s+)?(rats?|pigs?|cats?|dogs?|crocodiles?|buwaya)\b/i, 'metaphor'],
];
const FOOD = /\b(fried|roast(ed)?|grilled|boiled|stewed)\s+(chicken|pork|pig|goat|beef|duck)\b|\b(chicken|pork|goat|beef)\s+(adobo|soup|curry|stew|sandwich|wings?|nuggets?|meat|rice|tinola|sinigang|barbecue|bbq|kaldereta|liver)\b|\b(lechon|tinola|adobong manok|pork|beef|bacon|ham|hotdogs?|hot dogs?)\b|\b(ate|eat|eating|cooked|cooking|serve[sd]?|bought|buy|ordered)\s+(some\s+|the\s+|a\s+)?(chicken|pig|goat|beef|pork)\b/i;
const NEG_BEFORE = /\b(no|not|never|without|nor|none|neither|wala|walang|hindi|nobody'?s?|no one'?s?|zero)\b(\s+\w+){0,3}\s*$/i;
const HYPO_BEFORE = /\b(want(s|ed)?|wish(es|ed)?|dream(s|ed|t)? (of|about)|hop(e|ed|es) for|if|would|could|might|imagin(e|ed)|looking for|searching for|search(ed)? for|missing|lost|plan(s|ned)? to (get|buy|adopt)|afraid of|scared of|allergic to)\b(\s+\w+){0,4}\s*$/i;
const NEG_AFTER = /^(\s*(was|were|is|are))?\s*(nowhere|gone|missing|not there|no longer)\b/i;

/** Verbs (lemma) -> animal action or interaction. */
const AVERB: Record<string, AnimalAction> = {
  bark: 'bark', barked: 'bark', barks: 'bark', barking: 'bark', wag: 'wag', wagged: 'wag', wags: 'wag', wagging: 'wag', sniff: 'sniff', sniffed: 'sniff', sniffs: 'sniff', sniffing: 'sniff',
  whimper: 'whimper', whimpered: 'whimper', whined: 'whimper', whining: 'whimper', whimpering: 'whimper', cried: 'whimper', crying: 'whimper', yelped: 'bark',
  meow: 'meow', meowed: 'meow', mewed: 'meow', meows: 'meow', meowing: 'meow', purr: 'purr', purred: 'purr', purrs: 'purr', purring: 'purr',
  sat: 'sit', sits: 'sit', sitting: 'sit', slept: 'rest', sleeping: 'rest', sleeps: 'rest', lay: 'rest', lying: 'rest', rested: 'rest', resting: 'rest', napped: 'rest', curled: 'rest',
  ate: 'eat', eats: 'eat', eating: 'eat', drank: 'drink', drinking: 'drink', lapped: 'drink', peck: 'peck', pecked: 'peck', pecks: 'peck', pecking: 'peck',
  cluck: 'cluck', clucked: 'cluck', clucking: 'cluck', crowed: 'crow', crows: 'crow', crowing: 'crow', chirp: 'chirp', chirped: 'chirp', chirping: 'chirp', sang: 'chirp', singing: 'chirp', tweeted: 'chirp',
  flapped: 'flap', flapping: 'flap', flew: 'fly', flies: 'fly', flying: 'fly', landed: 'land', lands: 'land', perched: 'land', grazed: 'graze', grazing: 'graze', grazes: 'graze',
  mooed: 'moo', mooing: 'moo', lowed: 'moo', oinked: 'oink', oinking: 'oink', grunted: 'oink', snorted: 'oink', bleated: 'bleat', bleating: 'bleat',
  ran: 'run', runs: 'run', running: 'run', raced: 'run', dashed: 'run', walked: 'walk', trotted: 'walk', wandered: 'walk', hopped: 'walk', came: 'walk', approached: 'walk', waited: 'sit', watched: 'look', looked: 'look', stared: 'look',
  followed: 'follow', follows: 'follow', following: 'follow', trailed: 'follow', swished: 'tail-swish',
};
/** Human verbs on an animal object -> interaction. */
const HVERB: Record<string, 'pet' | 'feed' | 'carry' | 'rescue' | 'follow'> = {
  pet: 'pet', petted: 'pet', pets: 'pet', petting: 'pet', patted: 'pet', pats: 'pet', stroked: 'pet', scratched: 'pet', hinimas: 'pet',
  fed: 'feed', feeds: 'feed', feeding: 'feed', feed: 'feed', pinakain: 'feed',
  carried: 'carry', carries: 'carry', carrying: 'carry', lifted: 'carry', picked: 'carry', held: 'carry', holding: 'carry', scooped: 'carry', binuhat: 'carry', hugged: 'carry',
  rescued: 'rescue', saved: 'rescue', pulled: 'rescue', freed: 'rescue', iniligtas: 'rescue',
  walked: 'follow',
};
/** Verbs we recognise as actions on / by animals but cannot perform. */
const UNSUP_VERB = /\b(fetch(ed|ing)?|climb(ed|ing|s)?|jump(ed|ing|s)? (over|onto|into)|chas(e|ed|ing)|bit(e|es|ten)?|attack(ed|ing)?|swim|swam|swimming|dug|digging|dig|play(ed|ing)? with|rolled over|licked|licking|growl(ed|ing)?|hiss(ed|ing)?|scratch(ed|ing) at|laid an egg|lay eggs|pulled the cart|plow(ed|ing)?|ploughed)\b/i;
const PRONOUN_ANIMAL = /^(it|its)$/i;

export function detectAnimals(sentences: {text: string}[], knownPeople: string[] = []): DetectResult {
  const mentions: Mention[] = [], verbs: AnimalVerb[] = [], unsupported: string[] = [], notes: string[] = [], names: string[] = [];
  const animals: StoryAnimal[] = [];
  const nameOf = new Map<string, string>();   // capitalised name -> animal id
  let lastAnimal: StoryAnimal | null = null;
  const idCount: Record<string, number> = {};
  sentences.forEach((s, si) => {
    const T = tok(s.text), text = s.text;
    // quotation spans (straight or curly double quotes)
    const quoted = new Set<number>(); let inQ = false;
    T.forEach((t, i) => {if (['"', '“', '”'].includes(t.w)) {inQ = t.w === '“' ? true : t.w === '”' ? false : !inQ; return;} if (inQ) quoted.add(i);});
    const idiomHits = IDIOMS.map(([re, why]) => {const m = text.match(re); return m ? {at: m.index!, end: m.index! + m[0].length, why, txt: m[0]} : null;}).filter(Boolean) as {at: number; end: number; why: string; txt: string}[];
    const foodHit = text.match(FOOD);
    const mentionedHere: {animal: StoryAnimal; i: number}[] = [];
    T.forEach((t, i) => {
      const w = low(t.w);
      // names given to animals earlier ("a dog named Rex")
      if (nameOf.has(t.w)) {const a = animals.find(x => x.id === nameOf.get(t.w))!; mentions.push({sentence: si, word: t.w, index: i, species: a.species, cls: 'name', why: `name of ${a.id}`}); mentionedHere.push({animal: a, i}); a.sentences.push(si); lastAnimal = a; return;}
      const sp = ALIAS.get(w) ?? null, unsup = UNSUP.has(w);
      if (!sp && !unsup) return;
      const before = text.slice(0, t.at), after = text.slice(t.at + t.w.length);
      const inIdiom = idiomHits.find(h => t.at >= h.at && t.at < h.end);
      const push = (cls: MentionClass, why: string) => mentions.push({sentence: si, word: t.w, index: i, species: sp, cls, why});
      if (quoted.has(i)) return push('quoted', 'inside quotation marks');
      if (inIdiom) return push('figurative', `${inIdiom.why}: "${inIdiom.txt}"`);
      if (foodHit && t.at >= foodHit.index! && t.at < foodHit.index! + foodHit[0].length) return push('food', `food: "${foodHit[0]}"`);
      const clause = before.split(/[.;:!?]|,\s*(but|and)\b/).pop() ?? before;
      if (NEG_BEFORE.test(clause) || NEG_AFTER.test(after)) return push('negated', `negated: "${(clause.match(NEG_BEFORE)?.[0] ?? after.match(NEG_AFTER)?.[0] ?? '').trim()}"`);
      if (HYPO_BEFORE.test(clause)) return push('hypothetical', `not present: "${clause.match(HYPO_BEFORE)![0].trim()}"`);
      if (unsup) {push('unsupported', 'species not in the V5.5 animal library'); unsupported.push(`S${si}: "${t.w}" - this engine has no ${w} artwork; not shown and not replaced by another animal`); return;}
      // generic statement: bare plural at the start of a clause followed by a present-tense verb ("Dogs are loyal")
      const prevW = low(T[i - 1]?.w ?? '');
      if (/s$/.test(w) && !/^(the|a|an|two|three|four|five|some|several|many|her|his|their|my|our|its|those|these|\d+)$/.test(prevW) && /^\s+(are|is|bark|need|love|have|can|make|eat)\b/i.test(after) && !/(was|were|had)\b/i.test(after.slice(0, 20))) return push('generic', 'a statement about the species, not an animal in the scene');
      // literal: resolve to an existing story animal (same species, "the"/name/possessive) or create one
      const coatWord = COAT_WORDS[low(T[i - 1]?.w ?? '')] ?? COAT_WORDS[low(T[i - 2]?.w ?? '')];
      const numW = low(T[i - 1]?.w ?? ''), num2 = low(T[i - 2]?.w ?? '');
      let count = NUM[numW] ?? (/^\d+$/.test(numW) ? +numW : NUM[num2] ?? (/^\d+$/.test(num2) ? +num2 : (w.endsWith('s') && !SPECIES[sp!].aliases.includes(w.replace(/s$/, '')) ? 1 : w.endsWith('s') || w.endsWith('ies') ? 2 : 1)));
      count = Math.max(1, Math.min(4, count));
      const definite = /^(the|her|his|their|my|our|its|that|this)$/.test(prevW) || /^(the|her|his|their)$/.test(num2);
      let found = animals.filter(a => a.species === sp);
      let use: StoryAnimal[] = [];
      if (found.length && (definite || count <= found.length) && !/^(a|an|another|one)$/.test(prevW)) use = found.slice(0, Math.max(1, Math.min(count, found.length)));
      else {
        for (let k = 0; k < count; k++) {
          idCount[sp!] = (idCount[sp!] ?? 0) + 1;
          const id = `${sp}${idCount[sp!]}`, design = designFor(sp!, coatWord);
          const a: StoryAnimal = {id, species: sp!, design: design.id, coat: coatWord, introducedIn: si, sentences: []};
          animals.push(a); use.push(a);
        }
        notes.push(`S${si}: ${count} ${sp} (${use.map(a => a.design).join(', ')}) - literal mention "${t.w}"`);
      }
      for (const a of use) {a.sentences.push(si); mentionedHere.push({animal: a, i}); lastAnimal = a;}
      push('literal', definite ? 'refers to an animal already in the story' : 'introduced here');
      // name: "a dog named Rex" / "a dog called Rex" / "her dog, Rex,"
      const nm = after.match(/^\s*(?:named|called|,)\s*([A-Z][a-z]+)/);
      if (nm && !knownPeople.includes(nm[1]) || nm && nm[0].includes('named')) {const a = use[0]; a.name = nm![1]; nameOf.set(nm![1], a.id); names.push(nm![1]); notes.push(`S${si}: ${a.id} is named ${nm![1]} (not a person)`);}
      const own = before.match(/\b([A-Z][a-z]+)['’]s\s+(\w+\s+)?$/) ?? before.match(/\b(her|his)\s+(\w+\s+)?$/i);
      if (own && use[0] && !use[0].owner) use[0].owner = own[1];
    });
    // pronoun "it" continues the last literal animal in this or the previous sentence
    T.forEach((t, i) => {if (PRONOUN_ANIMAL.test(t.w) && lastAnimal && !mentionedHere.length && lastAnimal.sentences.includes(si - 1) && /^\s+(\w+ed|barked|ran|sat|slept|lay|ate|followed|wagged)\b/.test(s.text.slice(t.at + t.w.length))) {mentionedHere.push({animal: lastAnimal, i}); lastAnimal.sentences.push(si);}});
    // verbs: subject verbs right after the animal mention; human verbs taking the animal as object
    for (const {animal, i} of mentionedHere) {
      const sp = SPECIES[animal.species];
      let found = 0;
      for (let j = i + 1; j < Math.min(T.length, i + 10); j++) {
        const w = low(T[j].w); if (/^[.;!?]$/.test(w)) break;
        // a second verb counts only when joined to the first: "wagged his tail and barked"
        if (AVERB[w] && (!found || /^(and|then)$/i.test(T[j - 1].w))) {
          const act = AVERB[w];
          if (act === 'follow') {const who = T.slice(j + 1, j + 4).find(x => /^[A-Z]/.test(x.w) || /^(her|him|them|me|us)$/i.test(x.w)); verbs.push({sentence: si, animal: animal.id, verb: w, interaction: 'follow', human: who?.w, supported: true, why: 'animal follows a person'}); break;}
          const ok = sp.actions.includes(act) || (act === 'run' || act === 'walk');
          verbs.push({sentence: si, animal: animal.id, verb: w, action: act, supported: ok, why: ok ? `${sp.id} ${act}` : `${sp.id} cannot ${act} in this rig`});
          if (!ok) unsupported.push(`S${si}: "${animal.id} ${w}" - a ${sp.id} cannot "${act}" in this rig; not shown`);
          found++; continue;
        }
        if (ALIAS.has(w)) break;
      }
      const before = T.slice(Math.max(0, i - 6), i).map(x => low(x.w));
      const hv = before.map((w, k) => ({w, k})).reverse().find(x => HVERB[x.w]);
      if (hv) {
        const kind = hv.w === 'walked' && !/\b(walked)\s+(her|his|their|the)\s+\w+/i.test(s.text) ? null : HVERB[hv.w];
        if (kind) {const subj = T.slice(0, i).reverse().find(x => /^[A-Z][a-z]+$/.test(x.w) && !ALIAS.has(low(x.w)) && !nameOf.has(x.w) && x.w !== T[0].w || knownPeople.includes(x.w)); verbs.push({sentence: si, animal: animal.id, verb: hv.w, interaction: kind, human: subj?.w ?? (knownPeople[0] ?? undefined), supported: true, why: `person-animal interaction: ${kind}`});}
      }
      const uv = s.text.match(UNSUP_VERB);
      if (uv && !verbs.some(v => v.sentence === si && v.animal === animal.id)) {verbs.push({sentence: si, animal: animal.id, verb: uv[0], supported: false, why: 'action not available in the animal rig'}); unsupported.push(`S${si}: "${uv[0]}" (${animal.id}) - this action is not available in the animal rig; the animal is shown idle nearby`);}
    }
  });
  const seen = new Set<string>();
  const uniq = verbs.filter(v => {const k = `${v.sentence}|${v.animal}|${v.verb}`; if (seen.has(k)) return false; seen.add(k); return true;});
  return {animals, mentions, verbs: uniq, unsupported: [...new Set(unsupported)], names, notes};
}
