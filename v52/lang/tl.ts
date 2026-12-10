// V5.2 Tagalog / Filipino text tools (pure). Used for input validation, alignment against the transcript, caption
// grouping, parity checks against the approved English script, and (for a future approved Tagalog voice engine)
// reading normalisation. Rules are explicit and limited - unknown forms are left unchanged, never guessed.

/** Unicode clean-up: NFC (so "ñ" is one code point), curly quotes/apostrophes -> ASCII, odd spaces -> space. */
export const nfc = (s: string) => s.normalize('NFC').replace(/[‘’ʼ`´]/g, "'").replace(/[“”]/g, '"').replace(/[   ]/g, ' ');

/** Filipino contractions -> full forms (for matching only; captions keep what the script says). */
export const CONTRACTIONS: [RegExp, string][] = [
  [/^'?di$/i, 'hindi'], [/^'?wag$/i, 'huwag'], [/^'?yan$/i, 'iyan'], [/^'?yon$/i, 'iyon'], [/^'?yun$/i, 'iyon'], [/^'?yung$/i, 'iyong'],
  [/^'?to$/i, 'ito'], [/^'?yan$/i, 'iyan'], [/^'?nyo$/i, 'ninyo'], [/^'?nya$/i, 'niya'], [/^'?kaw$/i, 'ikaw'], [/^'?ko$/i, 'ko'],
];
/** Split enclitic contractions: "ako'y" -> ["ako", "ay"], "libo't" -> ["libo", "at"], "sa'yo" -> ["sa", "iyo"]. */
export function expandToken(raw: string): string[] {
  let w = nfc(raw).toLowerCase().replace(/^[^\p{L}\p{N}'₱]+|[^\p{L}\p{N}'₱]+$/gu, '');
  if (!w) return [];
  if (/^sa'?yo$/.test(w)) return ['sa', 'iyo'];
  let m = w.match(/^([\p{L}\p{N}-]+)'y$/u); if (m) return [m[1], 'ay'];
  m = w.match(/^([\p{L}\p{N}-]+)'t$/u); if (m) return [m[1], 'at'];
  for (const [re, full] of CONTRACTIONS) if (re.test(w)) return [full];
  return [w.replace(/'/g, '')];
}

// ---- numbers (native Tagalog numerals; Spanish-derived and English numerals are also accepted when READING)
const UNITS = ['', 'isa', 'dalawa', 'tatlo', 'apat', 'lima', 'anim', 'pito', 'walo', 'siyam'];
const TEENS = ['sampu', 'labing-isa', 'labindalawa', 'labintatlo', 'labing-apat', 'labinlima', 'labing-anim', 'labimpito', 'labingwalo', 'labinsiyam'];
const TENS = ['', '', 'dalawampu', 'tatlumpu', 'apatnapu', 'limampu', 'animnapu', 'pitumpu', 'walumpu', 'siyamnapu'];
const HUNDREDS = ['', 'sandaan', 'dalawandaan', 'tatlong daan', 'apat na raan', 'limandaan', 'anim na raan', 'pitong daan', 'walong daan', 'siyam na raan'];
/** Linker: "-ng" after a vowel, "na" after a consonant (dalawang libo, apat na libo). */
const link = (w: string) => /[aeiou]$/.test(w) ? w + 'ng' : /n$/.test(w) ? w + 'g' : w + ' na';
const join = (a: string, b: string) => !a ? b : !b ? a : /[aeiou]$/.test(a) ? `${a}'t ${b}` : `${a} at ${b}`;
function below1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  let rest = '';
  if (r >= 20) rest = join(TENS[Math.floor(r / 10)], UNITS[r % 10]);
  else if (r >= 10) rest = TEENS[r - 10];
  else rest = UNITS[r];
  return join(HUNDREDS[h], rest);
}
/** Integer -> Tagalog words (0..999,999,999). */
export function numberToTagalog(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`number out of range: ${n}`);
  if (n === 0) return 'sero';
  const mil = Math.floor(n / 1e6), th = Math.floor(n / 1000) % 1000, rest = n % 1000;
  const parts: string[] = [];
  if (mil) parts.push(`${link(mil === 1 ? 'isa' : below1000(mil))} milyon`);
  if (th) parts.push(`${link(th === 1 ? 'isa' : below1000(th))} libo`);
  let out = parts.join(' ');
  if (rest) out = join(out, below1000(rest));
  return out;
}
// "isa / isang" and English "one" are NOT counted: "isang" is also the indefinite article (a / an).
const TL_WORD: Record<string, number> = {dalawa: 2, tatlo: 3, apat: 4, lima: 5, anim: 6, pito: 7, walo: 8, siyam: 9, sampu: 10,
  dalawang: 2, tatlong: 3, limang: 5, anim_na: 6, pitong: 7, walong: 8, sampung: 10};
const EN_WORD: Record<string, number> = {two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100, thousand: 1000, million: 1e6, billion: 1e9};
/** Numbers mentioned in a sentence (digits incl. peso amounts, simple English or Tagalog number words), for parity. */
export function numbersIn(text: string, lang: 'en' | 'tl'): number[] {
  const out: number[] = [];
  const t = nfc(text);
  for (const m of t.matchAll(/(?:₱|\bP(?=\s?\d)|\bPHP\s?)?\s?(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)) out.push(Number(m[1].replace(/,/g, '')));
  const words = t.toLowerCase().split(/[^\p{L}-]+/u);
  for (const w of words) {const v = lang === 'en' ? EN_WORD[w] : TL_WORD[w.replace(/-/g, '_')]; if (v !== undefined && v < 100) out.push(v);}
  return out.sort((a, b) => a - b);
}
/** Peso amounts in a sentence: "₱1,500", "P1,500", "PHP 1500", "1,500 piso/pesos". */
export function pesoAmounts(text: string): number[] {
  const t = nfc(text), out: number[] = [];
  for (const m of t.matchAll(/(?:₱|\bPHP\s?|\bP(?=\d))\s?(\d{1,3}(?:,\d{3})+|\d+)/g)) out.push(Number(m[1].replace(/,/g, '')));
  for (const m of t.matchAll(/\b(\d{1,3}(?:,\d{3})+|\d+)\s+(?:piso|pesos?)\b/gi)) out.push(Number(m[1].replace(/,/g, '')));
  return out.sort((a, b) => a - b);
}
/** Reading form for a TTS engine: "₱1,500" -> "isang libo't limandaang piso". Captions keep the digits. */
export function readPesos(text: string): string {
  return nfc(text).replace(/(?:₱|\bPHP\s?|\bP(?=\d))\s?(\d{1,3}(?:,\d{3})+|\d+)/g, (_, d) => `${link(numberToTagalog(Number(d.replace(/,/g, ''))))} piso`.replace(/ng piso$/, 'ng piso'));
}

// ---- function words, negation, question words
/** Tagalog words that bind to the next word (a caption must not end on them). English set is added for Taglish. */
export const TL_BINDING = /^(ang|ng|nang|sa|si|ni|kay|mga|na|ay|at|o|pero|ngunit|kung|para|dahil|kasi|nina|sina|kina|ang mga|isang|ka|ba|bang|pa|niyang|kanyang|kaniyang|aking|ating|ating|inyong|kanilang|hindi|huwag|wala|walang|may|mayroong|ano|bakit|paano|sino|saan|kailan|gaano|ilan|tuwing|noong|nang|habang|kapag|pag)$/i;
// ("ni" is NOT negation: it is the personal genitive marker, "dinala ni Alex")
export const TL_NEG = /^(hindi|di|huwag|wag|wala|walang)$/i;
export const EN_NEG = /^(not|no|never|nobody|nothing|none|nowhere|neither|nor|cannot|can't|don't|doesn't|didn't|won't|wouldn't|isn't|aren't|wasn't|weren't|hasn't|haven't|hadn't|shouldn't|couldn't)$/i;
export const TL_QWORD = /^(ano|bakit|paano|sino|saan|kailan|gaano|ilan|alin|kanino)$/i;

/** Tagalog linker form ("mag-isang", "maraming", "tatlong", "gabing"): a word that ends in -ng whose stem ends in a
 *  vowel binds to the next word, so a caption must not end on it. */
export const isLinker = (w: string) => {const x = w.toLowerCase().replace(/[^\p{L}-]/gu, ''); return x.length > 4 && /[aeiou]ng$/.test(x) && !/^(lang|kung|nang|ilang|pang)$/.test(x);};

/** Sentences (split after . ! ? keeping Filipino abbreviations like "Gng." intact). */
export function sentencesOf(text: string): string[] {
  return nfc(text).replace(/\s+/g, ' ').trim().split(/(?<=(?<!\b(?:Gng|G|Bb|Dr|Sr|Jr|St))[.!?])\s+/).filter(Boolean);
}
export const wordsOf = (s: string) => nfc(s).trim().split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
