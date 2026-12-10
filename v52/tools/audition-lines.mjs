// Writes the audition lines (display text + reading form for the engine) for v52/voice/tl_audition.py.
import fs from 'node:fs';
import {readPesos, numberToTagalog} from '../lang/tl.ts';
const L = [
  ['01-hook-question', 'Bakit dumaraan pa rin si Alex sa tulay na hindi natapos?'],
  ['02-lonely', 'Nang gabing iyon, mag-isang naghapunan si Alex sa kusina, at walang tumawag.'],
  ['03-taglish', 'Noong isang linggo, dinala ni Alex ang isang sulat sa permits office, at tinatakan ito ng clerk.'],
  ['04-peso-contraction', "Nagbayad siya ng ₱1,500, pero 'di pa rin natapos ang tulay."],
];
// reading form: pesos and bare numbers as Tagalog words (MMS reads digits as characters)
const tts = t => readPesos(t).replace(/\b\d{1,3}(?:,\d{3})*\b/g, d => numberToTagalog(Number(d.replace(/,/g, ''))));
fs.writeFileSync(process.argv[2], JSON.stringify(L.map(([id, text]) => ({id, text, tts: tts(text)})), null, 1));
console.log(fs.readFileSync(process.argv[2], 'utf8'));
