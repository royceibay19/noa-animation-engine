// V5.2 English <-> Tagalog script parity (pure). Both scripts are written / approved by the user; the shared semantic
// storyboard is planned from the English script, so every Tagalog sentence must say the same thing as its English
// sentence. This cannot PROVE a translation is right - it catches the mechanical mismatches that would put the wrong
// picture or caption under a line: sentence count, numbers and peso amounts, names, negation, questions.
import {sentencesOf, wordsOf, numbersIn, pesoAmounts, expandToken, TL_NEG, EN_NEG, nfc} from '../v52/lang/tl.ts';

export type ParityIssue = {level: 'error' | 'warning'; sentence: number; check: string; detail: string};
const NAME_SKIP = /^(I|A|The|An|And|But|So|If|When|Then|Every|Last|That|This|Would|Why|What|How|Who|Where|At|In|On|It|He|She|They|We|You|Our|My|Your|His|Her|Their|Mr|Mrs|Ms|Dr)$/;
const TL_CAP_SKIP = /^(Ang|Ang mga|Si|Sina|Sa|Ng|Nang|Noong|Tuwing|Bakit|Paano|Ano|Sino|Saan|Kailan|Pero|At|Kung|Kapag|Pagkatapos|May|Wala|Hindi|Isang|Ito|Iyon|Ganoon|Patuloy|Kathang-isip|Mag-isang|Maraming)$/;
/** Capitalised words that are not sentence-initial = names (Alex, Mia, Lungsod...). */
function names(s: string, skip: RegExp): string[] {
  const ws = wordsOf(s).map(w => w.replace(/[^\p{L}'-]/gu, '').replace(/'s$/, ''));
  return [...new Set(ws.filter((w, i) => /^\p{Lu}\p{Ll}+$/u.test(w) && !(i === 0 && skip.test(w)) && !skip.test(w)))];
}
export function parity(en: string, tl: string): {issues: ParityIssue[]; pairs: {en: string; tl: string}[]} {
  const E = sentencesOf(en), T = sentencesOf(tl), issues: ParityIssue[] = [];
  if (E.length !== T.length) {
    issues.push({level: 'error', sentence: -1, check: 'sentence count', detail: `English has ${E.length} sentences, Tagalog has ${T.length}. Each Tagalog sentence must translate exactly one English sentence (the storyboard is shared).`});
    return {issues, pairs: []};
  }
  const pairs = E.map((e, i) => ({en: e, tl: T[i]}));
  pairs.forEach(({en: e, tl: t}, i) => {
    const pe = pesoAmounts(e), pt = pesoAmounts(t);
    if (pe.join() !== pt.join()) issues.push({level: 'error', sentence: i, check: 'peso amounts', detail: `EN ${pe.join(', ') || 'none'} vs TL ${pt.join(', ') || 'none'}`});
    const ne = numbersIn(e, 'en'), nt = numbersIn(t, 'tl');
    if (ne.join() !== nt.join()) issues.push({level: 'error', sentence: i, check: 'numbers', detail: `EN [${ne.join(', ')}] vs TL [${nt.join(', ')}]`});
    const me = names(e, NAME_SKIP), mt = names(t, TL_CAP_SKIP);
    for (const n of me) if (!mt.includes(n) && !wordsOf(t).some(w => w.replace(/[^\p{L}]/gu, '') === n)) issues.push({level: 'warning', sentence: i, check: 'names', detail: `"${n}" is in the English sentence but not in the Tagalog one`});
    for (const n of mt) if (!me.includes(n) && !/\bNoa\b/.test(n)) issues.push({level: 'warning', sentence: i, check: 'names', detail: `"${n}" is capitalised in Tagalog but not a name in English (place name or English loanword? check)`});
    const negE = wordsOf(e).some(w => EN_NEG.test(w.replace(/[^\p{L}']/gu, '')) || /n't$/i.test(w.replace(/[^\p{L}']/gu, '')));
    const negT = wordsOf(t).some(w => expandToken(w).some(x => TL_NEG.test(x)));
    if (negE !== negT) issues.push({level: 'warning', sentence: i, check: 'negation', detail: negE ? 'English sentence is negative but the Tagalog one has no hindi / wala / huwag' : 'Tagalog sentence is negative (hindi / wala / huwag) but the English one is not'});
    const qe = /\?\s*$/.test(nfc(e)), qt = /\?\s*$/.test(nfc(t));
    if (qe !== qt) issues.push({level: 'error', sentence: i, check: 'question', detail: `English ${qe ? 'asks' : 'states'}, Tagalog ${qt ? 'asks' : 'states'}`});
    const ratio = wordsOf(t).length / Math.max(1, wordsOf(e).length);
    if (ratio < .6 || ratio > 2.2) issues.push({level: 'warning', sentence: i, check: 'length', detail: `Tagalog has ${wordsOf(t).length} words for ${wordsOf(e).length} English words - check nothing was left out or added`});
  });
  return {issues, pairs};
}
