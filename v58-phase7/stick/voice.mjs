// Scene list -> narration.wav (16-bit mono 44100) + speech.json (word timings). speech.json is written last:
// a folder without it is not a finished voice.
// Needs ..\engines\edge-tts-venv (edge-tts 7.4.2).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {safeExec} from '../tools/proc6.mjs';
import {loadScenes, scriptText} from './scenes.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PYTHON = path.resolve(here, '../../../engines/edge-tts-venv/Scripts/python.exe');

async function edgeSynth(textFile, mp3Out, wordsOut, voice) {
  if (!fs.existsSync(PYTHON)) throw Error(`the voice tool is not installed (${PYTHON})`);
  execFileSync(PYTHON, [path.join(here, 'tts_edge.py'), textFile, mp3Out, wordsOut, voice.id, voice.rate, voice.pitch], {timeout: 300000, stdio: ['ignore', 'pipe', 'pipe']});
}

export async function makeVoice({scenesFile, outDir, synth = edgeSynth}) {
  const list = loadScenes(scenesFile), text = scriptText(list);
  fs.mkdirSync(outDir, {recursive: true});
  const txt = path.join(outDir, 'narration.txt'), mp3 = path.join(outDir, 'service.mp3'), wordsFile = path.join(outDir, 'words.json');
  const wav = path.join(outDir, 'narration.wav'), speech = path.join(outDir, 'speech.json');
  fs.writeFileSync(txt, text);
  try {await synth(txt, mp3, wordsFile, list.voice);}
  catch (e) {throw Error(`the voice could not be made. Check the internet connection and try again.\n  ${String(e.stderr || e.message).trim().split('\n').slice(-3).join('\n  ')}`);}
  const words = fs.existsSync(wordsFile) ? JSON.parse(fs.readFileSync(wordsFile, 'utf8')) : [];
  if (!words.length) throw Error('the voice service returned no word timings, so captions and scenes cannot be timed. Try again in a few minutes.');
  safeExec('ffmpeg', ['-v', 'error', '-y', '-i', mp3, '-ar', '44100', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
  const seconds = +String(safeExec('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', wav])).trim();
  fs.writeFileSync(speech, JSON.stringify({ready: true, duration: seconds, words, language: 'tl', model: `edge-tts ${list.voice.id} rate ${list.voice.rate} pitch ${list.voice.pitch}`}, null, 1));
  return {wav, speech, seconds};
}
