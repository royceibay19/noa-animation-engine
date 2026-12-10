// V5.2 on-screen strings per language. English = exactly the strings V5.1 renders (regression-tested).
// Tagalog = DRAFT translations by Claude: status 'needs-approval' until you approve them (v52/lang/strings-approval.json).
export type Lang = 'en' | 'tl';
export type Strings = {yesno1: string; yesno2: string; why1: string; what1: string; open2: string; fictionalCharacter: string; fictionalLabel: string; sourceNote: string; sourceLabel: string; brandLine: string; subscribe: string; subscribed: string};
export const STRINGS: Record<Lang, Strings> = {
  en: {yesno1: 'YES OR NO?', yesno2: 'COMMENT BELOW', why1: 'WHY DO YOU THINK?', what1: 'WHAT DO YOU THINK?', open2: 'TELL US IN THE COMMENTS',
    fictionalCharacter: 'FICTIONAL CHARACTER', fictionalLabel: 'fictional', sourceNote: 'source: to be added before publishing', sourceLabel: 'source',
    brandLine: 'MORE STORIES LIKE THIS', subscribe: 'SUBSCRIBE', subscribed: 'SUBSCRIBED'},
  tl: {yesno1: 'OO O HINDI?', yesno2: 'I-COMMENT SA IBABA', why1: 'BAKIT SA TINGIN MO?', what1: 'ANO SA TINGIN MO?', open2: 'SABIHIN SA COMMENTS',
    fictionalCharacter: 'KATHANG-ISIP NA TAUHAN', fictionalLabel: 'kathang-isip', sourceNote: 'pinagmulan: idaragdag bago i-publish', sourceLabel: 'pinagmulan',
    brandLine: 'MARAMI PANG KUWENTONG GANITO', subscribe: 'MAG-SUBSCRIBE', subscribed: 'NAKA-SUBSCRIBE'},
};
export const STRINGS_STATUS: Record<Lang, 'approved' | 'needs-approval'> = {en: 'approved', tl: 'needs-approval'};

/** Comment-CTA lines for a story's closing question, by language. Tagalog: "Bakit ..." -> why; other question words ->
 *  open; any other question (yes/no, usually with "ba") -> yes/no. English keeps the M6/M7 rule (from the hook plan). */
export function commentLines(lang: Lang, kind: 'yesno' | 'open', line1En: string): {line1: string; line2: string} {
  const S = STRINGS[lang];
  if (kind === 'yesno') return {line1: S.yesno1, line2: S.yesno2};
  return {line1: /WHY/.test(line1En) ? S.why1 : S.what1, line2: S.open2};
}
export function tagalogCommentKind(lastSentence: string): {kind: 'yesno' | 'open'; why: boolean} {
  const first = lastSentence.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^\p{L}]/gu, '') ?? '';
  if (first === 'bakit') return {kind: 'open', why: true};
  if (/^(ano|paano|sino|saan|kailan|gaano|ilan|alin|kanino)$/.test(first)) return {kind: 'open', why: false};
  return {kind: 'yesno', why: false};
}
/** Localise the plan's overlay label "(fictional)" / "(source)". */
export const localiseOverlay = (text: string, lang: Lang) => lang === 'en' ? text : text.replace(/\((fictional)\)$/, `(${STRINGS.tl.fictionalLabel})`).replace(/\((source)\)$/, `(${STRINGS.tl.sourceLabel})`);
