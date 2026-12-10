// V5.8 Phase 6 - general-purpose semantic story planner (replaces the debt-only Phase 2 contextual planner for new stories).
// Input : timed words (speech.json), story meta {lang, cast [{role, character, aliases}], names, lead profile}.
// Output: events (contextual-events format + semantic fields): category, template kind, confidence, matched rules, the meaning
//         word (trigger), extracted slots (actors / target / prop / location / time / emotion / concept text), explicit
//         uncertainty and unsupported-action records. Deterministic, rule-based (EN + TL), never keyed on event ids or story ids.
// Design rules:
//  - every timed word is assigned to exactly one event; grammatical filler / dependent clauses merge into the neighbouring beat
//    (kind 'continuation': the compiler absorbs short ones and gives long ones a reprise of the previous beat);
//  - general categories first (work, travel, conversation, decision, cause/effect, emotion, social, abstract concept, physical
//    interaction, setting, weather); the PERSONAL-FINANCE domain pack (the former Phase 2 rules, same regexes) only refines a beat
//    when the story carries enough money vocabulary to enable the pack;
//  - nothing is invented: a slot is filled only from words in the narration or from the cast list; a staging stand-in (e.g. the
//    street set for a riverbank) is recorded as uncertainty, an action the rig / sets cannot show is recorded as unsupported.

// ------------------------------------------------------------------------------------------------ lexicons
const FILL = new Set(('a an the and or but so to of in on at for with by from as is are was were be been it its this that these those there here then than ' +
  'ang ng mga sa na at ay si ni kay ko mo ka ako ikaw siya kami tayo kayo sila ito iyan iyon yan yun pa rin din lang lamang naman nga ba po ho ' +
  'kung kapag pero para upang dahil kasi kaya hindi oo wala may mayroon nang noong doon dito diyan raw daw nila niya natin namin ninyo nyo').split(' '));
const norm = t => t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}'\-]/gu, '');

/** general rules: [category, kind, regex (tested on the normalized clause text), weight, extra] - EN + TL (stems tolerate Tagalog affixes) */
export const RULES = [
  // address / structure
  ['address', 'comment', /\b(ibahagi|comments?|subscribe|mag-subscribe|share your)\b/, 9],
  ['address', 'intro', /\b(kwento ni|kuwento ni|story of|ito si|meet)\b/, 9],
  // physical interaction (hand-overs: two actors, one prop)
  ['interaction', 'handover', /\b(gives?|gave|giving|hands?|handed|passe[sd]|pass|brings?|brought|delivers?|delivered|receives?|received|lends?|lent|buys?|bought|pays?|paid|took|takes?)\b/, 6],
  ['interaction', 'handover', /\b(ibinigay|binigay|binigyan|bigyan|nagbigay|iniabot|inabot|iabot|dinala|dinadala|nagdala|bumili|bumibili|binili|bibili|tinanggap|tumanggap|ipinasa|nagbayad)\b/, 6],
  // physical interaction (one actor handles an object)
  ['interaction', 'handle:place', /\b(puts?|placed|places?|set down|sets down|stored?|stores|drops?|dropped)\b|\b(inilagay|ilagay|nilagay|itinago|itago|ipinatong|ipatong|inilapag)\b/, 6],
  ['interaction', 'handle:stamp', /\b(stamp(?:s|ed)?|signs|signed)\b|\b(tinatakan|tatakan|pinirmahan|pumirma)\b/, 6],
  ['interaction', 'handle:write', /\b(writes?|wrote|writing|written)\b|\b(isinulat|nagsulat|sumulat|magsulat|isulat|nililista|ilista)\b/, 6],
  ['interaction', 'handle:read', /\b(reads|reading)\b|\b(binasa|nagbasa|magbasa|binabasa)\b/, 5],
  ['interaction', 'handle:prepare', /\b(cooks?|cooked|prepares?|prepared|serves?|served)\b|\b(inihahanda|inihanda|naghanda|naghahanda|niluto|nagluto|nagluluto|ihanda|ipinagluto)\b/, 6],
  ['interaction', 'handle:eat', /\b(eats?|ate|eating)\b|\b(kumain|kumakain|kakain|naghapunan|nag-almusal|nagtanghalian)\b/, 6],
  ['interaction', 'handle:open', /\b(opens?|opened)\b|\b(binuksan|buksan|nagbukas)\b/, 3],
  // perception, conversation, decisions, social behaviour, emotion
  ['perception', 'observe', /\b(notices?|noticed|watch(?:es|ed)?|sees|saw|realizes?|realized|looks at|looked at)\b|\b(napansin|nakita|pinanood|pinapanood|napagtanto|tiningnan)\b/, 6],
  ['conversation', 'talk', /\b(calls?|called|phoned)\b|\b(tumawag|tinawagan)\b/, 5],
  ['conversation', 'talk', /\b(talks?|talked|told|tells?|asks?|asked|explains?|explained|spoke|speaks?|chats?|answered|replied)\b|\b(kinausap|kausap|nag-usap|nakipag-usap|sinabi|tinanong|nagtanong|ipinaliwanag|sumagot)\b/, 5],
  ['decision', 'decision', /\b(decides?|decided|chooses?|chose|choice|plans? to|planned)\b|\b(nagpasya|magpasya|nagdesisyon|desisyon|pinili|pumili|piliin|nagplano)\b/, 6],
  ['social', 'social', /\b(helps?|helped|together|accompan(?:y|ies|ied)|visits?|visited|waits?|waited|waiting|famil(?:y|ies)|friends?|neighbou?rs?|community|support)\b|\b(tumulong|tinulungan|tulong|samahan|sinamahan|kasama|magkasama|bumisita|binisita|naghintay|maghintay|naghihintay|pamilya|kaibigan|kapitbahay|komunidad)\b/, 4],
  ['emotion', 'emotion', /\b(happy|glad|sad|lonely|alone|tired|angry|afraid|scared|worried|worr(?:y|ies)|proud|relieved|hopeful|cry|cries|cried|smiles?|smiled|laugh(?:s|ed)?|upset|nervous|calm)\b/, 4],
  ['emotion', 'emotion', /\b(masaya|natuwa|tuwa|malungkot|lungkot|nag-iisa|mag-isa|mag-isang|pagod|galit|takot|natakot|nag-aalala|ipinagmamalaki|gumaan|umiyak|ngumiti|tumawa|kinakabahan|kalmado)\b/, 4],
  // work, travel, abstract, setting, weather
  ['work', 'work', /\b(works|worked|working|labou?rs?)\b|\b(trabaho|nagtatrabaho|magtrabaho|kasipag|masipag|hanapbuhay)\b/, 5],
  ['travel', 'travel', /\b(walks?|walked|walking|goes|went|going|runs|ran|travels?|travelled|commutes?|rides?|rode|drives?|drove|heads?|headed|leaves|left|arrives?|arrived|returns?|returned)\b/, 5],
  ['travel', 'travel', /\b(lakad|naglalakad|naglakad|maglakad|pumunta|papunta|pupunta|umalis|aalis|bumalik|umuwi|uuwi|sumakay|bumyahe|dumaan|dumaraan|tumakbo)\b/, 5],
  ['concept', 'concept', /\b(fictional|imaginary|made up)\b|\b(kathang-isip)\b/, 3],
  ['concept', 'concept', /\bcalled\s+\w|\b(known as|psychology|psychologists?|research|studies|science|mindset|theory|concept|means)\b|\b(tinatawag|sikolohiya|psikolojia|psikologia|pag-aaral|ibig sabihin|konsepto)\b/, 5],
  ['setting', 'establish', /\b(a sign|the sign|sign at|signboard)\b|\b(karatula|nakasulat)\b/, 7],
  ['weather', 'weather', /\b(rain|rains|rained|storms?|floods?|flooded|floodwater|typhoon)\b|\b(ulan|umulan|bagyo|baha|bumaha)\b/, 7],
];
/** the former Phase 2 debt rules (same regexes, same order = priority), active only when the story is about money */
export const FINANCE = [
  ['future-contrast', /kinabukasan|future|paghahanda/], ['scarcity', /scarcity|kapos|makakaraos|surviv/], ['nonjudgment', /irresponsable|irresponsible/],
  ['income-shortfall', /hindi.*sapat|not enough|insufficient/], ['empty-wallet', /naubos|wala.*tira|runs out|nothing.*left/], ['borrow', /u\s*-?utang|borrow/],
  ['cycle', /pauulit|walang katapusan|endless|cycle/], ['payment', /binabayaran|magbayad|pay off|paying debts/], ['salary', /sumahod|sumasahod|salary|payday/],
];
const MONEY = /\b(pera|utang|sahod|sweldo|suweldo|bayarin|money|debts?|salary|wages?|bills|loans?|wallet|pitaka|sumahod|sumasahod|binabayaran|magbayad)\b/;
const SECOND = /\b(you|your|ikaw|kayo|ka|mo|niyo|ninyo|inyo)\b/;
const NEG = /\b(nobody|no one|never|walang|wala|hindi|no)\b/;
const CAUSE_START = /^(because|so|therefore|as a result|that is why|dahil|kaya|kaya naman|bunga nito)\b/;
const DEPENDENT = /^(para|to|so that|upang|that|which|na|tungkol)\b/;
const ANAPHOR = /^(it|this|that|ito|iyon|iyan)\b/;
// Phase 7: physical actions that need their own beat even in a short clause ("She buys bread, and the baker hands it to her")
const OWN_BEAT = new Set(['handover', 'handle:place', 'handle:stamp', 'handle:write', 'handle:prepare', 'travel']), MIN_ACTION_S = .8;   // 0.8 s = the minimum hand-over (24 frames)
const actionIn = text => RULES.find(([, k, re, w]) => OWN_BEAT.has(k) && w >= 5 && re.test(text))?.[1] ?? null;
// Phase 7: a negated transfer ("did not pay", "hindi nagbayad", "refused to give") is NOT a hand-over
const NEG_T = /\b(not|never|nobody|no one|didn't|didnt|won't|wont|can't|cannot|couldn't|refused|refuses|hindi|wala|walang|ayaw|tumanggi)\b/;

/** objects -> prop visual the renderer can draw (null = mentioned but no visual: reported) */
export const PROPS = [
  [/\b(letter|envelope|sulat|liham|sobre)\b/, 'letter', 'envelope4b'], [/\b(paper|papers|document|form|papel|dokumento|reseta)\b/, 'paper', 'board'],
  [/\b(money|cash|bills|pera|bayad)\b/, 'money', 'billfan'], [/\b(wallet|pitaka)\b/, 'wallet', 'wallet4b'], [/\b(pen|ballpen|lapis|pencil)\b/, 'pen', 'pen'],
  [/\b(notebook|ledger|kuwaderno|listahan)\b/, 'notebook', 'board'], [/\b(blocks?|hollow block)\b/, 'block', 'block'],
  [/\b(bread|tinapay|bag|supot|groceries|pasalubong|parcel|package)\b/, 'bag', 'parcel'], [/\b(breakfast|dinner|lunch|meal|food|almusal|hapunan|tanghalian|pagkain|bowl|plate|rice|kanin)\b/, 'meal', 'bowl'],
  [/\b(sign|signboard|karatula)\b/, 'sign', 'signboard'], [/\b(drawer|cabinet|aparador)\b/, 'drawer', null], [/\b(phone|cellphone|telepono)\b/, 'phone', null],
];
/** places -> available set ('exact' = the set depicts it, otherwise the nearest available set is a recorded stand-in) */
export const PLACES = [
  [/\b(permits? office|office|opisina|munisipyo|city hall|barangay hall)\b/, 'office', 'exact'], [/\b(health center|clinic|klinika|hospital|ospital|bank|bangko|school|paaralan)\b/, 'office', 'stand-in'],
  [/\b(sari-sari|store|shop|tindahan)\b/, 'store', 'exact'], [/\b(market|palengke|bakery|panaderya)\b/, 'store', 'stand-in'],
  [/\b(kitchen|kusina)\b/, 'home', 'exact'], [/\b(home|house|bahay|room|kwarto|pag-uwi|umuwi)\b/, 'home', 'exact'],
  [/\b(doorstep|pintuan|street|kalye|sidewalk|neighbou?rhood|barangay)\b/, 'door', 'exact'], [/\b(riverbank|river|ilog|bridge|tulay|road|daan|kalsada)\b/, 'door', 'stand-in'],
  [/\b(construction|site|bodega|warehouse)\b/, 'site', 'exact'],
];
const TIME = [[/\b(night|tonight|evening|gabi|gabing|hapunan|dinner)\b/, 'night'], [/\b(morning|umaga|almusal|breakfast|tanghali|afternoon|hapon)\b/, 'day']];
const EMO = [[/\b(happy|glad|masaya|natuwa|tuwa|ngumiti|smiles?|smiled|laugh|tumawa|proud|ipinagmamalaki)\b/, 'happy'], [/\b(relieved|gumaan|calm|kalmado|hopeful|pag-asa)\b/, 'hopeful'],
  [/\b(sad|lonely|alone|malungkot|lungkot|mag-isa|mag-isang|nag-iisa|cry|umiyak|nobody|walang)\b/, 'sad'], [/\b(tired|pagod|mabagal|slow)\b/, 'sad'], [/\b(worried|worry|nag-aalala|nervous|kinakabahan|afraid|scared|takot)\b/, 'sad']];
/** what the rig / sets cannot show (recorded, staged with the nearest supported action) */
const UNSUPPORTED = [
  [/\b(rain|rained|storm|flood|floodwater|typhoon|ulan|umulan|bagyo|baha|bumaha)\b/, 'weather (rain / flood) - the 4E sets are always clear and dry'],
  [/\b(rides?|rode|drives?|drove|jeepney|bus|car|sumakay|tricycle|kotse)\b/, 'vehicle ride - characters only walk (staged as walking)'],
  [/\b(called|calls|phone|tumawag|tinawagan)\b/, 'phone call - no phone prop (staged without one)'],
  [/\b(drawer|cabinet|aparador)\b/, 'drawer / cabinet - not in the sets (placed on a surface instead)'],
  [/\b(eats?|ate|eating|kumain|kumakain|naghapunan|nag-almusal)\b/, 'eating (hand to mouth) - not in the rig (staged seated at the meal)'],
  [/\b(families|crowd|people|mga tao|maraming)\b/, 'crowd - only the cast is staged'],
  [/\b(wakes?|woke|gumigising|gumising|sleeps?|slept|natulog|bed|kama)\b/, 'waking / sleeping / bed - not in the rig or sets'],
  [/\b(dog|cat|puppy|aso|pusa|tuta)\b/, 'animal - not supported in the V5.8 pipeline'],
];

// ------------------------------------------------------------------------------------------------ segmentation (language-agnostic)
/** clauses: sentence ends always split; a comma splits when the chunk has >= 3 words; long clauses (> 14 words) split before a
 *  connector near the middle (never leaving < 4 words). Mirrors the approved Phase 2 split for ordinary clauses. */
export function segment(words) {
  const out = []; let a = 0;
  const CONN = /^(and|but|or|so|to|para|at|pero|kaya|kung|kapag|tungkol|because|dahil|when|while|then)$/;
  for (let i = 0; i < words.length; i++) {
    const t = words[i].text, next = words[i + 1]?.text ?? '';
    if (i === words.length - 1 || /[.!?]["')]*$/.test(t) || (/,$/.test(t) && i - a >= 2 && !next.startsWith('-'))) {out.push([a, i]); a = i + 1; continue;}
    if (i - a >= 13) {   // too long without punctuation: split before a connector in the back half of the clause
      let end = -1; for (let k = words.length - 1; k > i; k--) if (/[.!?,]["')]*$/.test(words[k].text) || k === words.length - 1) {end = k; if (k <= i + 12) break;}
      const remain = (end < 0 ? words.length - 1 : end) - i; if (remain >= 4 && CONN.test(norm(next))) {out.push([a, i]); a = i + 1;}
    }
  }
  return out;
}

// ------------------------------------------------------------------------------------------------ slots
function castIndex(cast, names) {
  const lead = cast.find(c => !/noa|narr/.test(c.role)) ?? cast[0], idx = [];
  for (const c of cast) {if (/noa|narr/.test(c.role)) continue;
    const keys = new Set([c.role, c.character, ...(c.aliases ?? [])].map(s => s.toLowerCase().replace(/-/g, ' ')));
    if (c === lead) for (const n of names ?? []) keys.add(n.toLowerCase());
    idx.push({role: c.role, character: c.character, lead: c === lead, keys: [...keys]});}
  return {lead: lead.role, idx};
}
function findActors(text, ci) {   // cast members named in the clause (longest key first), in order of appearance
  const hits = [];
  for (const c of ci.idx) for (const k of [...c.keys].sort((x, y) => y.length - x.length)) {const m = new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).exec(text); if (m) {hits.push({role: c.role, at: m.index, lead: c.lead}); break;}}
  return hits.sort((a, b) => a.at - b.at);
}
const firstMatch = (list, text) => {for (const [re, ...rest] of list) {const m = re.exec(text); if (m) return {m: m[0], at: m.index, rest};} return null;};
const allMatches = (list, text) => list.flatMap(([re, ...rest]) => {const m = re.exec(text); return m ? [{m: m[0], at: m.index, rest}] : [];});
/** word index (inside the clause) of a character offset in the normalized clause text */
const wordAt = (toks, at) => {let o = 0; for (let i = 0; i < toks.length; i++) {if (at < o + toks[i].length + 1) return i; o += toks[i].length + 1;} return toks.length - 1;};

/** concept / sign text quoted by the narration itself (never invented): words after "called / tinatawag (na|itong)" or "says / nakasulat" */
function quotedText(words, a, b, kind) {
  const toks = words.slice(a, b + 1).map(w => norm(w.text));
  const k = toks.findIndex((t, i) => kind === 'concept' ? /^(called|tinatawag|tinatawag|known)$/.test(t) || (t === 'as' && toks[i - 1] === 'known') : /^(says|said|reads|nakasulat)$/.test(t));
  if (k < 0) return null;
  let s = k + 1; while (s <= toks.length - 1 && /^(na|itong|ito|ng|as|that|the|a)$/.test(toks[s])) s++;
  const raw = words.slice(a + s, b + 1).map(w => w.text.replace(/[.,!?"']/g, '')).filter(Boolean).slice(0, kind === 'concept' ? 3 : 4);
  return raw.length ? raw.join(' ').toUpperCase() : null;
}

// ------------------------------------------------------------------------------------------------ planner
export function planStory(speech, meta = {}) {
  const words = speech.words, lang = meta.lang ?? speech.language ?? 'en', cast = meta.cast ?? [{role: 'lead', character: 'lead'}], ci = castIndex(cast, meta.names);
  if (!Array.isArray(words) || !words.length) throw Error('Invalid speech timeline');
  const full = words.map(w => norm(w.text)).join(' '), moneyHits = (full.match(new RegExp(MONEY.source, 'g')) ?? []).length, finance = moneyHits >= 3;
  // sentences (for question marks, counterpart look-ahead and in-sentence merging)
  const sentOf = new Array(words.length), sents = []; {let s0 = 0; words.forEach((w, i) => {sentOf[i] = sents.length; if (/[.!?]["')]*$/.test(w.text) || i === words.length - 1) {sents.push([s0, i]); s0 = i + 1;}});}
  // a clause shorter than 1.2 s is not a beat: it joins its sentence neighbour (forward when it opens the sentence, else backward)
  let segs = segment(words); const keptShort = new Map();
  for (let k = 0; k < segs.length; k++) {
    const [a, b] = segs[k], dur = words[b].end - words[a].start; if (dur >= 1.2 || segs.length < 2) continue;
    const clauseText = ([p, q]) => words.slice(p, q + 1).map(w => norm(w.text)).join(' '), own = actionIn(clauseText(segs[k]));
    const nbAct = [segs[k - 1], segs[k + 1]].filter(x => x && sentOf[x[0]] === sentOf[a]).some(x => actionIn(clauseText(x)));
    if (own && nbAct && dur >= MIN_ACTION_S) {keptShort.set(a, +dur.toFixed(2)); continue;}   // two physical actions in one sentence: two beats
    const prevSame = k > 0 && sentOf[segs[k - 1][1]] === sentOf[a], nextSame = k < segs.length - 1 && sentOf[segs[k + 1][0]] === sentOf[b];
    if (nextSame && (!prevSame || sents[sentOf[a]][0] === a)) {segs[k + 1] = [a, segs[k + 1][1]]; segs.splice(k, 1); k--;}
    else if (prevSame) {segs[k - 1] = [segs[k - 1][0], b]; segs.splice(k, 1); k--;}
  }
  const events = [];
  let lastProp = null, ctxDest = null, ctxEnv = null, ctxTod = 'day', ctxOthers = [], ctxOthersEnv = null, lastKind = null;
  segs.forEach(([a, b], si) => {
    const toks = words.slice(a, b + 1).map(w => norm(w.text)), text = toks.join(' '), phrase = words.slice(a, b + 1).map(w => w.text).join(' ').replace(/\s+-/g, '-');
    const [sa, sb] = sents[sentOf[a]], sentText = words.slice(sa, sb + 1).map(w => norm(w.text)).join(' '), q = /\?["')]*$/.test(words[sb].text);
    const content = toks.filter(t => t && !FILL.has(t)), uncertain = [], unsupported = [], matched = [];
    if (keptShort.has(a)) uncertain.push(`short clause (${keptShort.get(a)} s) kept as its own beat: the sentence carries two physical actions`);
    // 1. scores
    const scores = {};
    const add = (kind, cat, w, at, rule) => {const s = scores[kind] ?? (scores[kind] = {kind, cat, w: 0, at}); s.w += w; if (at < s.at) s.at = at; matched.push({rule, kind, w, word: toks[wordAt(toks, at)]});};
    for (const [cat, kind, re, w] of RULES) {const m = re.exec(text); if (m) add(kind, cat, w, m.index, re.source.slice(0, 40));}
    if (q && SECOND.test(text)) {const m = SECOND.exec(text); add('question', 'address', 8, m.index, 'question + 2nd person');}
    else if (q && si === 0) add('hook', 'address', 3, 0, 'opening rhetorical question');
    if (finance) FINANCE.forEach(([kind, re], k) => {const m = re.exec(text); if (m) add(kind, 'finance', 10 - k * .01, m.index, 'finance pack: ' + kind);});
    // negated conversation ("nobody called", "walang tumawag") = absence -> emotion (lonely), not a conversation
    if (scores.talk && NEG.test(text) && NEG.exec(text).index < scores.talk.at) {add('emotion', 'emotion', 3, scores.talk.at, 'negated conversation = loneliness'); delete scores.talk;}
    // negated transfer: nothing changes hands -> a hesitation beat (decision), reported
    let negTransfer = null; if (scores.handover) {const hv = scores.handover.at, nm = NEG_T.exec(text.slice(Math.max(0, hv - 24), hv)); if (nm) {negTransfer = nm[0]; add('decision', 'decision', scores.handover.w + 1, hv, 'negated transfer = hesitation'); delete scores.handover;}}
    // sign / quoted text belongs to the setting, not to a conversation ("a sign says ...")
    if (scores.establish && scores.talk) delete scores.talk;
    // "took / brought X TO a place" without a second person = travel with a carried prop, still a hand-over if someone receives it there
    const ranked = Object.values(scores).sort((x, y) => y.w - x.w || x.at - y.at);
    let top = ranked[0], cause = CAUSE_START.test(text);
    if (cause && !top) {top = {kind: 'emotion', cat: 'cause-effect', w: 2, at: 0}; uncertain.push('cause / effect clause without an action word: staged as the reaction of the affected character');}
    // 2. dependent clause / anaphora / filler -> continuation of the previous beat
    let kind = top?.kind ?? null, category = top?.cat ?? null;
    if (negTransfer && kind === 'decision') uncertain.push(`negated transfer ("${negTransfer}"): nothing changes hands - staged as a hesitation, no hand-over`);
    const dur = words[b].end - words[a].start;
    if (events.length && (!top || top.w < 4 || (top.w < 6 && DEPENDENT.test(text))) && (DEPENDENT.test(text) || ANAPHOR.test(text) || !content.length)) {kind = 'continuation'; category = 'continuation';}
    if (!kind) {
      if (!content.length || dur < 1.0 || (si > 0 && sentOf[segs[si - 1][1]] === sentOf[a])) {kind = 'continuation'; category = 'continuation';}   // nothing of its own inside a sentence that already has a beat
      else {kind = 'establish'; category = 'setting'; uncertain.push('no semantic rule matched: staged as a neutral beat at the current location (review)');}
    }
    // 3. slots
    const actors = findActors(text.replace(/-/g, ' '), ci), propM = firstMatch(PROPS, text), placeM = firstMatch(PLACES, text), timeM = firstMatch(TIME, text), emoM = firstMatch(EMO, text);
    const others = actors.filter(x => !x.lead).map(x => x.role);
    let env = placeM ? placeM.rest[0] : null; const envExact = placeM ? placeM.rest[1] === 'exact' : null;
    let destination = null;   // "decides to go WITH her TO the health center": the place is where the story goes next, not where the decision is made
    if (placeM && ['decision', 'social', 'talk', 'emotion'].includes(kind) && /\b(to|towards|papunta|patungo|samahan|sinamahan|go|pumunta)\b/.test(text.slice(0, placeM.at)) && ctxEnv) {destination = env; env = null;}
    if (!placeM && ctxDest && /^(doon|there|pagdating|pagdating doon|arriving|once there)\b/.test(text)) {env = ctxDest; uncertain.push('"' + toks[0] + '" refers back to the destination named in the previous sentence');}
    if (destination) ctxDest = destination;
    const ownSet = top?.cat === 'finance' || ['intro', 'question', 'comment'].includes(kind);   // these templates stage their own set
    if (placeM && !envExact && !ownSet) uncertain.push(`location "${placeM.m}" is not built: nearest available set "${placeM.rest[0]}" used as a stand-in`);
    if (ownSet) env = null;   // the template stages its own set (finance pack / intro / direct address)
    else if (!env) {   // continuity: stay where the story is, unless the category has its own place
      env = kind === 'concept' || (finance && ['cycle', 'scarcity', 'future-contrast'].includes(kind)) ? 'mind' : ['question', 'comment', 'intro', 'hook'].includes(kind) ? 'door' : ctxEnv ?? (kind === 'work' ? 'work' : 'door');
      if (!placeM && !ctxEnv && !['question', 'comment', 'intro', 'concept', 'hook'].includes(kind)) uncertain.push(`no location named: default set "${env}"`);
    }
    if (kind === 'work' || /\b(to|at|from) work\b|\btrabaho\b/.test(text) && kind === 'travel') {/* workplace follows the lead's occupation (compiler) */}
    const placeNote = placeM ? {word: placeM.m, set: placeM.rest[0], exact: envExact} : null;
    let tod = timeM ? timeM.rest[0] : (env === ctxEnv ? ctxTod : 'day');
    if (tod === 'night' && env && env !== 'home' && env !== 'mind') {uncertain.push(`"${timeM?.m ?? 'night'}" at an exterior / office: night exteriors are untested, staged in daylight`); tod = 'day';}
    let prop = propM ? {noun: propM.m, kind: propM.rest[0], visual: propM.rest[1]} : null, item = null;
    const purchase = kind === 'handover' && /\b(buys?|bought|bumili|bumibili|binili|bibili|pays?|paid|nagbayad)\b/.test(text);
    if (purchase) {item = prop ?? {noun: 'the bought goods', kind: 'bag', visual: 'parcel'}; if (!prop) uncertain.push('the bought item is not in the prop list: drawn as a parcel'); prop = {noun: 'money (purchase)', kind: 'money', visual: 'billfan'};}   // the money goes out, the goods come back ("it" = the goods, never the payment)   // paying: the money changes hands; the item is recorded
    if (!prop && ['handover', 'handle'].includes(kind) && /\b(it|ito|iyon|iyan)\b/.test(text) && lastProp) {prop = lastProp; uncertain.push(`"${/\b(it|ito|iyon|iyan)\b/.exec(text)[0]}" = the ${lastProp.noun} of the previous beat`);}
    if (prop && !prop.visual) unsupported.push(`prop "${prop.noun}" has no visual`);
    for (const [re, why] of UNSUPPORTED) if (re.test(text)) unsupported.push(why);
    const emotion = emoM ? emoM.rest[0] : null;
    // counterpart for two-person actions: named in the clause, else the last person seen in the same place (continuity), else none
    let partners = others.slice();
    if (!partners.length && ['handover', 'talk'].includes(kind)) {const ahead = findActors(sentText.replace(/-/g, ' '), ci).filter(x => !x.lead); if (ahead.length) {partners = [ahead[0].role]; uncertain.push(`counterpart "${partners[0]}" named later in the same sentence`);}}
    if (!partners.length && ['handover', 'talk', 'social', 'observe'].includes(kind) && env === ctxOthersEnv && ctxOthers.length) {partners = ctxOthers.slice(0, 1); uncertain.push(`counterpart not named: "${partners[0]}" (present in the previous beat at the same place)`);}
    if (!partners.length && ['handover', 'talk'].includes(kind)) {const r = cast.find(c => !/noa|narr/.test(c.role) && c.role !== ci.lead); if (r && PLACES.some(([re, e]) => e === env && re.test(r.role))) partners = [r.role];}
    // who does it: the first cast member named before the verb (subject), else the lead
    const verbAt = top?.at ?? 0;
    let agent;
    if (lang === 'tl') {   // Tagalog is verb-initial: the doer is marked right AFTER the verb (siya / niya = the lead; si X / ni X / ng X = X)
      const after = text.slice(verbAt).split(' ').slice(1, 4).join(' '), pro = /^(siya|niya|nila|sila)\b/.test(after);
      const marked = actors.filter(x => x.at > verbAt).find(x => /\b(si|ni|ng|sina|nina)\s+$/.test(text.slice(Math.max(0, x.at - 5), x.at)) && x.at - verbAt < 30);
      agent = pro ? ci.lead : marked ? marked.role : (actors.filter(x => x.at < verbAt).at(-1)?.role ?? ci.lead);
    } else agent = (actors.filter(x => x.at <= verbAt).at(-1) ?? null)?.role ?? ci.lead;   // English: the subject precedes the verb; none named = the lead (pronoun)
    if (kind === 'handover') {   // direction: EN subject gives; TL patient-focus verbs (iniabot / binigyan ... ng X) -> the ng-actor gives
      const ngActor = actors.find(x => /\bng\s+$/.test(text.slice(Math.max(0, x.at - 3), x.at)) || text.slice(0, x.at).endsWith(' ng '));
      if (lang === 'tl' && /\b(iniabot|binigay|binigyan|ibinigay|inabot|tinanggap)\b/.test(text) && ngActor) agent = ngActor.role;
      if (/\b(buys?|bought|bumili|bumibili|binili|pays?|paid|nagbayad)\b/.test(text)) {agent = ci.lead; uncertain.push('purchase: staged as the lead handing over money (the item coming back is not a separate action)');}
    }
    // counterpart: another cast member of the clause (Tagalog topic "si X" first), else the partner, else the lead
    const siOther = actors.find(x => x.role !== agent && /\b(si|sina)\s+$/.test(text.slice(Math.max(0, x.at - 5), x.at)));
    const target = ['handover', 'talk', 'observe', 'social'].includes(kind) ? (siOther?.role ?? actors.find(x => x.role !== agent)?.role ?? (agent === ci.lead ? partners[0] ?? null : ci.lead)) : null;
    if (target && agent !== ci.lead && target !== ci.lead && !partners.includes(target)) partners.push(target);
    if (['handover', 'talk'].includes(kind) && !target) uncertain.push('no counterpart in the cast for a two-person action: staged with the lead alone (gesture)');
    let sub = null; if (kind.startsWith('handle:')) {sub = kind.split(':')[1]; kind = 'handle';}
    if (kind === 'handle' && sub === 'open' && !prop) {kind = 'establish'; category = 'setting'; sub = null; uncertain.push('"open" without a handheld object: not a physical interaction');}
    const concept = kind === 'concept' ? quotedText(words, a, b, 'concept') : null, signText = kind === 'establish' && /sign|karatula/.test(text) ? quotedText(words, a, b, 'sign') : null;
    // meaning word: the matched rule's word (content word), else first content word
    let trigger = top ? a + wordAt(toks, top.at) : null;
    if (trigger === null || FILL.has(toks[trigger - a])) {const k = toks.findIndex(t => t && !FILL.has(t)); trigger = k >= 0 ? a + k : null;}
    const confidence = !top ? 0 : +Math.min(1, top.w / 8 * (ranked[1] ? Math.min(1, (top.w - ranked[1].w + 2) / 4) : 1)).toFixed(2);
    if (top && confidence < .5 && kind !== 'continuation') uncertain.push(`low confidence ${confidence}: competing readings ${ranked.slice(0, 3).map(r => r.kind + ' ' + r.w).join(', ')}`);
    const ev = {id: 'S' + String(si + 1).padStart(2, '0'), start: si ? words[a].start : 0, end: words[b].end, wordStart: a, wordEnd: b, phrase, kind, category, sub, confidence,
      trigger, triggerWord: trigger !== null ? words[trigger].text : null, matched, alternatives: ranked.slice(1, 3).map(r => ({kind: r.kind, w: r.w})),
      slots: {agent, target, others: partners, actors: actors.map(x => x.role), prop, item, purchase, env, envExact, place: placeNote, destination, tod, todFrom: timeM ? 'narration' : 'continuity', emotion, concept, signText, cause, question: q, finance: finance && top?.cat === 'finance'},
      uncertain, unsupported, reviewRequired: uncertain.length > 0 || unsupported.length > 0};
    events.push(ev); if (item ?? prop) lastProp = item ?? prop;
    if (kind !== 'continuation') {if (env !== 'mind' && !['question', 'comment', 'intro', 'hook'].includes(kind)) {ctxEnv = env; ctxTod = tod;} if (partners.length || others.length) {ctxOthers = [...new Set([...others, ...partners])]; ctxOthersEnv = env;} lastKind = kind;}
  });
  // one action continued across clauses of the SAME sentence ("When the rain came, the floodwater rose ...") is one beat
  const GENERAL = new Set(['travel', 'establish', 'weather', 'emotion', 'social', 'concept', 'question', 'hook', 'talk', 'observe']);
  for (let k = 0; k < events.length - 1; k++) {
    const e = events[k], n = events[k + 1];
    if (e.kind === n.kind && GENERAL.has(e.kind) && sentOf[e.wordEnd] === sentOf[n.wordStart] && (e.end - e.start < 2 || e.kind === 'question')) {
      n.start = e.start; n.wordStart = e.wordStart; n.phrase = e.phrase + ' ' + n.phrase; n.matched = [...e.matched, ...n.matched]; n.uncertain = [...new Set([...e.uncertain, ...n.uncertain])]; n.unsupported = [...new Set([...e.unsupported, ...n.unsupported])];
      if (e.confidence > n.confidence) {n.trigger = e.trigger; n.triggerWord = e.triggerWord;} n.merged = [...(n.merged ?? []), e.id]; events.splice(k, 1); k--;
    }
  }
  if (events.length) events[0].start = 0;
  events.at(-1).end = Math.max(events.at(-1).end, speech.duration ?? events.at(-1).end);
  const cont = events.filter(e => e.kind === 'continuation'), wordsIn = e => e.wordEnd - e.wordStart + 1;
  return {version: '5.8-phase7', mode: 'planning only', language: lang, duration: speech.duration ?? words.at(-1).end, wordCount: words.length, financePack: {enabled: finance, moneyWords: moneyHits},
    assignedWords: events.reduce((n, e) => n + wordsIn(e), 0), events,
    stats: {events: events.length, continuation: cont.length, continuationRate: +(cont.length / events.length).toFixed(3), continuationWordShare: +(cont.reduce((n, e) => n + wordsIn(e), 0) / words.length).toFixed(3),
      meaningfulWordCoverage: +(events.filter(e => e.kind !== 'continuation').reduce((n, e) => n + wordsIn(e), 0) / words.length).toFixed(3),
      ruleBackedWordCoverage: +(events.filter(e => e.kind !== 'continuation' && e.matched.length).reduce((n, e) => n + wordsIn(e), 0) / words.length).toFixed(3),   // honest: beats chosen by a rule (fallback beats excluded)
      fallbackBeats: events.filter(e => e.kind !== 'continuation' && !e.matched.length).length,
      categories: Object.fromEntries(Object.entries(events.reduce((m, e) => (m[e.category] = (m[e.category] ?? 0) + 1, m), {}))),
      uncertain: events.filter(e => e.uncertain.length).length, unsupported: [...new Set(events.flatMap(e => e.unsupported))]}};
}
