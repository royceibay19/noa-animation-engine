// Background music made from maths (nothing downloaded, so nothing to license): soft chords, a bass note and a
// plucked tune. It follows the story's mood and turns itself down while the voice is talking.
const TAU = Math.PI * 2;
const hz = n => 440 * 2 ** ((n - 69) / 12);   // n = piano key number as in MIDI (60 = middle C)

// chords as notes; `beat` = seconds per beat; `tune` = which chord note is plucked on each half beat (null = rest)
const MOODS = {
  happy: {beat: .6, chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], tune: [0, 1, 2, 1, 3, 2, 1, 2], pluck: 1},
  worried: {beat: .86, chords: [[57, 60, 64], [53, 57, 60], [50, 53, 57], [52, 56, 59]], tune: [0, null, 2, null, 1, null, null, null], pluck: .7},
  hopeful: {beat: .74, chords: [[53, 57, 60], [60, 64, 67], [55, 59, 62], [57, 60, 64]], tune: [0, null, 1, 2, 3, null, 2, null], pluck: .85},
};
const BY_TIME = {sunny: 'happy', evening: 'worried', night: 'hopeful'};

export function moodSections(story) {
  const out = [];
  for (const s of story.scenes) {
    const mood = BY_TIME[s.time] ?? 'happy', last = out[out.length - 1];
    if (last?.mood === mood) last.to = s.to; else out.push({from: s.from, to: s.to, mood});
  }
  return out;
}

/** Adds one section's notes into `track`, fading across the joins. */
function play(track, {from, to, mood}, rate) {
  const m = MOODS[mood], bar = m.beat * 4, CROSS = .6;
  const start = Math.max(0, from - CROSS / 2), end = Math.min(track.length / rate, to + CROSS / 2);
  const note = (at, length, freq, level, attack, decay) => {
    const a = Math.round(at * rate), n = Math.round(length * rate);
    for (let i = 0; i < n; i++) {
      const j = a + i, now = j / rate;
      if (now >= end || j >= track.length) break;
      if (now < start) continue;
      const t = i / rate;
      const shape = Math.min(1, t / attack) * Math.min(1, (length - t) / .08) * Math.exp(-t * decay);
      const edge = Math.min(1, (now - start) / CROSS, (end - now) / CROSS);
      const p = TAU * freq * t;
      track[j] += (Math.sin(p) + .22 * Math.sin(2 * p) + .08 * Math.sin(3 * p)) * level * shape * edge;
    }
  };
  for (let b = 0; start + b * bar < end; b++) {
    const at = start + b * bar, chord = m.chords[b % m.chords.length];
    for (const n of chord) note(at, bar, hz(n), 330, .25, .25);          // soft held chord
    note(at, m.beat * 2, hz(chord[0] - 24), 620, .02, 1.6);              // bass
    note(at + m.beat * 2, m.beat * 2, hz(chord[0] - 24), 480, .02, 1.6);
    m.tune.forEach((k, i) => {if (k !== null) note(at + i * m.beat / 2, .55, hz((chord[k] ?? chord[0] + 12) + 12), 620 * m.pluck, .006, 7);});
  }
}

/** How loud the voice is around each moment, 0 (quiet) to 1 (talking). Rises fast, falls slowly. */
function talking(voice, rate) {
  const step = Math.round(rate / 100), env = new Float32Array(Math.ceil(voice.length / step));
  for (let k = 0; k < env.length; k++) {
    let peak = 0;
    for (let i = k * step; i < Math.min(voice.length, (k + 1) * step); i++) peak = Math.max(peak, Math.abs(voice[i]));
    env[k] = peak > 700 ? 1 : 0;
  }
  let level = 0;
  for (let k = 0; k < env.length; k++) {
    level += (env[k] - level) * (env[k] > level ? .2 : .025);
    env[k] = level;
  }
  return i => env[Math.floor(i / step)];
}

/** @returns {Int16Array} a new track: the voice, untouched, with the music added underneath. */
export function addMusic(voice, sections, rate) {
  const track = new Float32Array(voice.length), seconds = voice.length / rate;
  for (const s of sections) play(track, s, rate);
  const speaking = talking(voice, rate);
  return Int16Array.from(voice, (v, i) => {
    const now = i / rate, fade = Math.min(1, now / 1.2, (seconds - now) / 2);
    const duck = 1 - .5 * speaking(i);
    return Math.max(-32768, Math.min(32767, Math.round(v + track[i] * 1.5 * duck * Math.max(0, fade))));
  });
}
