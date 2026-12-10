import fs from 'node:fs';
import {parity} from '../lang/parity.ts';
import {groupCaptions52} from '../lang/captions52.ts';
import {wordsOf} from '../lang/tl.ts';
const en = fs.readFileSync('v52/input/unfinished-bridge.en.txt', 'utf8'), tl = fs.readFileSync('v52/input/unfinished-bridge.tl.txt', 'utf8');
console.log(JSON.stringify(parity(en, tl).issues, null, 1));
let t = 0; const ws = wordsOf(tl).map(w => {const x = {text: w, start: t, end: t + .3}; t += .32; return x;});
for (const g of groupCaptions52(ws, 'tl')) console.log(g.text.length, '|', g.text);
