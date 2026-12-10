// Small sound effects made from maths (nothing downloaded): a "pop" for each new card, a "whoosh" into each new place.
// They are added on top of the voice; the voice itself is never turned up or down.
const TAU = Math.PI * 2;

function pop(rate) {
  let phase = 0;
  return Float32Array.from({length: Math.round(.14 * rate)}, (_, i) => {
    const t = i / rate;
    phase += TAU * (420 + 520 * Math.min(1, t / .05)) / rate;
    return Math.sin(phase) * Math.min(1, t / .004) * Math.exp(-t * 32) * 4200;
  });
}
function whoosh(rate) {
  const n = Math.round(.38 * rate);
  let seed = 12345, low = 0;
  return Float32Array.from({length: n}, (_, i) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    const u = i / n, noise = seed / 1073741824 - 1;
    low += (noise - low) * (.03 + .22 * Math.sin(Math.PI * u));
    return low * Math.sin(Math.PI * u) ** 2 * 5200;
  });
}

/** @returns {Int16Array} a new track: the voice plus a sound at each cue. */
export function mixSounds(voice, cues, rate) {
  const out = Int16Array.from(voice), sounds = {pop: pop(rate), whoosh: whoosh(rate)};
  for (const c of cues) {
    const s = sounds[c.kind], start = Math.round(c.at * rate);
    for (let i = 0; i < s.length && start + i < out.length; i++) out[start + i] = Math.max(-32768, Math.min(32767, Math.round(out[start + i] + s[i])));
  }
  return out;
}
