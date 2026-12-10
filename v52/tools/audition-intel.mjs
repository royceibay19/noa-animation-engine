// Word match of each audition's faster-whisper-medium (tl) transcript against the engine's reading text.
import fs from 'node:fs';
import path from 'node:path';
import {alignTagalog} from '../lang/timing-tl.ts';
const d = process.argv[2], lines = JSON.parse(fs.readFileSync(path.join(d, 'lines.json'), 'utf8')), out = {};
for (const ln of lines) for (const v of ['A-engine-voice', 'B-noa-timbre']) {
  const sp = JSON.parse(fs.readFileSync(path.join(d, `${ln.id}-${v}.speech.json`), 'utf8'));
  const a = alignTagalog(ln.tts, sp);
  out[`${ln.id}-${v}`] = {matchRate: a.alignment.matchRate, heard: sp.words.map(w => w.text).join(' '), missed: a.alignment.deletions};
}
fs.writeFileSync(path.join(d, 'intelligibility.json'), JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(34), v.matchRate, '|', v.heard, v.missed.length ? `| missed: ${v.missed.join(' ')}` : '');
