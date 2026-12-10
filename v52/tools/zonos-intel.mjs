// Word match (faster-whisper medium, tl) of each ZONOS3 audition against its script (best of display / reading text) + speaking rate.
import fs from 'node:fs';
import path from 'node:path';
import {alignTagalog} from '../lang/timing-tl.ts';
import {wordsOf} from '../lang/tl.ts';
const d = process.argv[2], lines = JSON.parse(fs.readFileSync(path.join(d, 'lines.json'), 'utf8')), out = {};
for (const f of fs.readdirSync(d).filter(x => /^0.*\.speech\.json$/.test(x)).sort()) {
  const ln = lines.find(l => f.startsWith(l.id)), sp = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
  if (!sp.words.length) {out[f.replace('.speech.json', '')] = {matchRate: 0, wordsPerSecond: 0, heard: '(nothing recognisable)', missed: wordsOf(ln.text)}; continue;}
  const a = [ln.text, ln.tts].map(t => ({t, a: alignTagalog(t, sp)})).sort((x, y) => y.a.alignment.matchRate - x.a.alignment.matchRate)[0];
  const words = wordsOf(ln.text).length, dur = sp.duration;
  out[f.replace('.speech.json', '')] = {matchRate: a.a.alignment.matchRate, wordsPerSecond: +(words / dur).toFixed(2), heard: sp.words.map(w => w.text).join(' '), missed: a.a.alignment.deletions};
}
fs.writeFileSync(path.join(d, 'intelligibility.json'), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(28), v.matchRate, `${v.wordsPerSecond} w/s`, '|', v.heard, v.missed.length ? `| missed: ${v.missed.join(' ')}` : '');
