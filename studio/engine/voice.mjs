// Turns the recording into a 16-bit WAV and finds the time of every word, offline on this PC.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {safeExec} from '../lib/proc.mjs';
import {align} from './align.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PYTHON = path.resolve(here, '../../../noa-engine/.venv-sync/Scripts/python.exe');

export function toWav(voice, wav, rate) {
  safeExec('ffmpeg', ['-v', 'error', '-i', voice, '-ar', String(rate), '-ac', '1', '-c:a', 'pcm_s16le', wav]);
}
export function samples(wav, out, rate) {
  safeExec('ffmpeg', ['-v', 'error', '-i', wav, '-ar', String(rate), '-ac', '1', '-f', 's16le', out]);
  const b = fs.readFileSync(out);
  return new Int16Array(b.buffer, b.byteOffset, b.length / 2);
}
export function wordTimes(wav, dir, script) {
  const heard = path.join(dir, 'heard.json');
  execFileSync(PYTHON, [path.join(here, 'transcribe.py'), wav, heard, 'tl'], {stdio: ['ignore', 'pipe', 'inherit'], timeout: 30 * 60000, env: {...process.env, HF_HUB_OFFLINE: '1'}});
  const h = JSON.parse(fs.readFileSync(heard, 'utf8'));
  return align(script, h.words, h.duration);
}
