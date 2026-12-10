import fs from 'node:fs';
import {animalAudio} from '../animals/state.ts';
const s = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
for (const c of animalAudio(s).cues) console.log((c.f / 30).toFixed(2), 's story time', c.file, 'gain', c.gain);
