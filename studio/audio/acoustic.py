# A second music set in an acoustic, kundiman-leaning style: nylon guitar, violin, cello, piano and rondalla,
# mostly in three-time. Still original and synthesized here. Run after synth.py:  python acoustic.py
import json, os
import numpy as np
import synth as S
from synth import SR, hz, add, stereo, reverb, env, filt, times, rng

def bowed(n, dur, vel=1.0, body=(300, 2800), vib_depth=.006):
    """A bowed string: rich harmonics, vibrato that arrives late, a breath of bow noise, a wooden body."""
    t, f = times(dur + .25), hz(n)
    vib = 1 + vib_depth * np.sin(2 * np.pi * 5.4 * t + n) * np.clip((t - .25) / .5, 0, 1)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    x = np.zeros_like(t)
    for k in range(1, 24):
        if f * k > 9000:
            break
        fk = f * k
        shape = 1 + 1.6 * np.exp(-((fk - 500) / 250) ** 2) + 1.1 * np.exp(-((fk - 2500) / 700) ** 2)
        x += np.sin(ph * k + k * .7) * shape / k ** 1.25
    x = filt(x + filt(rng.standard_normal(len(t)), 1800, 6000) * .12, body[0] * .5, body[1] * 2)
    swell = .75 + .25 * np.sin(np.pi * np.clip(t / max(dur, .1), 0, 1))
    return x * env(len(t), min(.18, dur * .3), .22) * swell * vel * .13

violin = lambda n, d, v=1.0: bowed(n, d, v, (400, 3600), .007)
cello = lambda n, d, v=1.0: bowed(n, d, v, (160, 1700), .005)

def guitar(n, dur, vel=1.0):
    x = S.pluck(n, max(dur, 1.2), vel, .28)
    return x + filt(x, 90, 240) * .9          # the warmth of the box

def rondalla(n, dur, vel=1.0):
    """A mandolin tremolo: the same string picked about eleven times a second."""
    out = np.zeros(int((dur + .4) * SR))
    for i in range(max(1, int(dur * 11))):
        x = S.pluck(n, .14, vel * (.7 + .3 * rng.random()), .75)
        a = int(i / 11 * SR)
        m = min(len(x), len(out) - a)
        out[a:a + m] += x[:m]
    return out * env(len(out), .08, .2) * .7

def piece(bars, beats, bpm, chords, parts, wet=.3):
    beat = 60 / bpm
    out = stereo(bars * beats * beat + 2.0)
    for b in range(bars):
        for part in parts:
            part(out, b * beats * beat, beat, chords[b % len(chords)], b)
    return reverb(out, 2.0, wet, 5500)

def figure(make, hits, up=0, vel=1.0, pan=0.0):
    """hits: (beat, chord note number, length in beats)."""
    def part(o, t, bt, c, b):
        for q, k, d in hits:
            add(o, make(c[k % len(c)] + up + 12 * (k // len(c)), d * bt, vel * rng.uniform(.85, 1)), t + q * bt + rng.uniform(-.008, .008), 1, pan)
    return part

def root(make, beats_len, vel=1.0, up=-12):
    return lambda o, t, bt, c, b: add(o, make(c[0] + up, beats_len * bt, vel), t)

def tune(make, lines, vel=1.0, pan=0.0, start=0):
    def part(o, t, bt, c, b):
        if b < start:
            return
        for q, n, d in lines[(b - start) % len(lines)]:
            add(o, make(n, d * bt, vel), t + q * bt + rng.uniform(-.006, .006), 1, pan)
    return part

Am, F, C, G, Dm, E, Bb, Gm, A = [57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [50, 53, 57], [52, 56, 59], [58, 62, 65], [55, 58, 62], [57, 61, 64]
WALTZ = [(0, 0, 1.6), (1, 1, 1), (1.5, 2, 1), (2, 3, 1)]
ARP = [(0, 0, 1.5), (.5, 1, 1), (1, 2, 1), (1.5, 3, 1), (2, 2, 1), (2.5, 1, 1)]

TRACKS = {
    'kundiman_sad': ('emotional_sad', ['sad', 'loss', 'lonely'], lambda: piece(14, 3, 72, [Am, Am, Dm, Am, E, E, Am, Am], [
        figure(guitar, WALTZ, 0, .8, -.3),
        tune(violin, [[(0, 76, 2), (2, 77, 1)], [(0, 76, 3)], [(0, 74, 1.5), (1.5, 77, .5), (2, 81, 1)], [(0, 76, 3)], [(0, 74, 1), (1, 72, 1), (2, 71, 1)], [(0, 68, 2), (2, 71, 1)], [(0, 72, 3)], [(0, 69, 3)]], .9, .2, 1)])),
    'rondalla_warm': ('heartwarming', ['warm', 'care', 'family'], lambda: piece(18, 3, 96, [F, F, Bb, F, C, C, F, C], [
        figure(guitar, [(0, 0, 1.5), (1, 1, .8), (1, 2, .8), (2, 1, .8), (2, 2, .8)], 0, .7, -.35), root(guitar, 2.5, .8),
        tune(rondalla, [[(0, 69, 2), (2, 72, 1)], [(0, 77, 3)], [(0, 74, 2), (2, 77, 1)], [(0, 72, 3)], [(0, 70, 2), (2, 74, 1)], [(0, 76, 3)], [(0, 77, 2), (2, 72, 1)], [(0, 67, 3)]], .75, .3, 1)], .24)),
    'strings_mystery': ('suspense_mystery', ['mystery', 'question'], lambda: piece(10, 4, 70, [Am, Am, F, E], [
        root(cello, 4, .8), figure(guitar, [(0, 0, 1), (1.5, 2, 1), (2.5, 1, 1)], 0, .55, .3),
        tune(violin, [[(2, 81, 2)], [(0, 80, 4)], [(2, 77, 2)], [(0, 76, 4)]], .4, -.2, 1)], .45)),
    'guitar_suspense': ('suspense_mystery', ['mystery', 'suspense', 'anticipation'], lambda: piece(10, 4, 84, [Dm, Dm, Bb, A], [
        figure(guitar, [(q / 2, 0 if q % 4 else 2, .4) for q in range(8)], 0, .8, 0), root(cello, 4, .9),
        figure(violin, [(0, 1, 4)], 12, .28, .3)], .3)),
    'cello_mocked': ('betrayal_anger', ['mocked', 'betrayal'], lambda: piece(12, 3, 66, [Dm, Dm, Gm, Dm, Bb, A, Dm, A], [
        figure(S.piano, [(0, 0, 3), (1, 1, 2), (2, 2, 1)], 0, .55, -.2), root(cello, 3, .55, -24),
        tune(cello, [[(0, 62, 2), (2, 65, 1)], [(0, 69, 3)], [(0, 67, 2), (2, 62, 1)], [(0, 65, 3)], [(0, 65, 2), (2, 62, 1)], [(0, 61, 3)], [(0, 62, 3)], [(0, 57, 3)]], 1.0, .15)], .34)),
    'piano_mocked': ('betrayal_anger', ['mocked', 'betrayal'], lambda: piece(16, 3, 76, [Am, Am, Dm, E, F, Dm, E, Am], [
        figure(S.piano, ARP, -12, .65, -.15), figure(S.piano, ARP, 0, .25, .2), root(cello, 3, .7),
        tune(violin, [[(0, 72, 3)], [(0, 71, 1), (1, 69, 2)], [(0, 74, 3)], [(0, 71, 3)], [(0, 72, 2), (2, 76, 1)], [(0, 74, 3)], [(0, 71, 3)], [(0, 69, 3)]], .7, .2, 2)], .32)),
    'dawn_reveal': ('dramatic_revelation', ['revelation', 'wonder'], lambda: piece(8, 3, 60, [F, C, Dm, Bb, F, C, F, F], [
        figure(guitar, ARP, 0, .7, -.3), root(cello, 3, .9), figure(violin, [(0, 1, 3)], 12, .45, -.2), figure(violin, [(0, 2, 3)], 12, .35, .2),
        tune(S.piano, [[(0, 81, 3)], [(0, 79, 3)], [(0, 77, 2), (2, 81, 1)], [(0, 82, 3)], [(0, 84, 3)], [(0, 79, 3)], [(0, 81, 3)], [(0, 77, 3)]], .7, 0)], .48)),
    'piano_memory': ('dramatic_revelation', ['revelation', 'memory'], lambda: piece(8, 3, 58, [Am, F, C, G, Am, F, E, E], [
        figure(S.piano, ARP, 0, .5, -.2), root(cello, 3, .65),
        tune(S.piano, [[(0, 76, 2), (2, 72, 1)], [(0, 77, 3)], [(0, 79, 2), (2, 76, 1)], [(0, 74, 3)]], .75, .1)], .5)),
}

if __name__ == '__main__':
    S.MUSIC.update(TRACKS)
    S.build(set(TRACKS))
    path = os.path.join(S.LIB, 'catalog.json')
    cat = json.load(open(path))
    for name in TRACKS:
        cat[name].update(style='acoustic', licence='original, synthesized by studio/audio/acoustic.py')
    json.dump(cat, open(path, 'w'), indent=1)
