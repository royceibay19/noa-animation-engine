// The turon video's sound: the kitchen and street effects of the first version, plus a soft hit on every key word.
import {effects as kitchen} from '../v58-turon/sound.mjs';
import {addMusic} from '../v58-phase7/stick/music.mjs';
import {keyTimes} from './keywords.ts';

const TAU = Math.PI * 2;
const MOOD = {hook: 'happy', meet: 'happy', slice: 'happy', sugar: 'happy', wrap: 'happy', fry: 'happy', name: 'hopeful', lumpia: 'hopeful', names: 'happy', today: 'happy', mystery: 'worried', ask: 'happy'};

export function effects(tl, rate, words = []) {
  const out = kitchen(tl, rate);
  for (const t of keyTimes(words)) {
    const a = Math.round(t * rate), n = Math.round(.14 * rate);
    for (let i = 0; i < n && a + i < out.length; i++) {
      const x = i / rate, hit = Math.sin(TAU * 95 * x) * Math.exp(-x * 22) * 1500 + Math.sin(TAU * 1320 * x) * Math.exp(-x * 40) * 700;
      out[a + i] = Math.max(-30000, Math.min(30000, out[a + i] + Math.round(hit)));
    }
  }
  return out;
}

export function buildSound(tl, voice, rate, words = []) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: MOOD[s.id]})), rate), fx = effects(tl, rate, words);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
