// The sound of a video: its own effects, a soft hit on every key word, music under the voice.
import {addMusic} from '../lib/music.mjs';
import {keyTimes} from './keywords.ts';

const TAU = Math.PI * 2;

/** `sfx(timeline, rate)` is the video's own effects; without one there are only the key-word hits. */
export function effects(story, tl, rate, words, sfx) {
  const out = sfx ? sfx(tl, rate) : new Int16Array(Math.round(tl.seconds * rate));
  for (const t of keyTimes(story, words)) {
    const a = Math.round(t * rate), n = Math.round(.14 * rate);
    for (let i = 0; i < n && a + i < out.length; i++) {
      const x = i / rate, hit = Math.sin(TAU * 95 * x) * Math.exp(-x * 22) * 1500 + Math.sin(TAU * 1320 * x) * Math.exp(-x * 40) * 700;
      out[a + i] = Math.max(-30000, Math.min(30000, out[a + i] + Math.round(hit)));
    }
  }
  return out;
}

export function buildSound(story, tl, voice, rate, words, sfx) {
  const length = Math.round(tl.seconds * rate), base = new Int16Array(length);
  base.set(voice.subarray(0, length));
  const mood = Object.fromEntries(story.scenes.map(s => [s.id, s.mood]));
  const withMusic = addMusic(base, tl.scenes.map(s => ({from: s.from, to: s.to, mood: mood[s.id]})), rate), fx = effects(story, tl, rate, words, sfx);
  return Int16Array.from(withMusic, (v, i) => Math.max(-31900, Math.min(31900, Math.round(v + fx[i] * .6))));
}
