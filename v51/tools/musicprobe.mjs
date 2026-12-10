// Music-start decision for an earlier V5.1 run folder (same inputs as render51).  node v51/tools/musicprobe.mjs <run>
import fs from 'node:fs';
import path from 'node:path';
import {pickMusicStart, ambienceBeds} from '../rig/music51.ts';
import {envelope} from '../render51.mjs';
const run = process.argv[2], st = JSON.parse(fs.readFileSync(path.join(run, 'story.json'), 'utf8')), h = JSON.parse(fs.readFileSync(path.join(run, 'report.json'), 'utf8')).qc.hook;
const music = JSON.parse(fs.readFileSync(path.join(run, 'log.txt'), 'utf8').match(/music (music_\w+)/)?.[1] ? JSON.stringify(fs.readFileSync(path.join(run, 'log.txt'), 'utf8').match(/music (music_\w+)/)[1]) : '"?"');
const p = pickMusicStart(envelope(`v51/public/m5audio/${music}.wav`), 576, {offset: Math.round(h.offsetSeconds * 30), total: h.outro.to, outroFrom: h.outro.from, words: st.words, narrationEnd: st.narration.endFrame, beds: ambienceBeds(st)});
console.log(path.basename(run), music, 'start', p.start, '|', p.why, '| longest', p.longestQuietS);
