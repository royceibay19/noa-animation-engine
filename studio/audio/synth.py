# The NOA sound library, made from maths on this PC: nothing is downloaded or sampled, so there is no
# third-party licence to honour. Run once; `catalog.json` lists every asset.
#   python synth.py [--only name,name]
import json, os, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, 'library')
rng = np.random.default_rng(7)
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
times = lambda s: np.arange(int(s * SR)) / SR

# ------------------------------------------------------------------ building blocks
def filt(x, lo=0, hi=SR / 2, soft=.3):
    """Band limit with soft edges, done in the frequency domain."""
    n = len(x)
    size = 1 << int(np.ceil(np.log2(n + SR // 4)))
    f = np.fft.rfftfreq(size, 1 / SR)
    g = np.ones_like(f)
    if lo > 0:
        g *= np.clip((f - lo * (1 - soft)) / (lo * 2 * soft + 1e-9), 0, 1)
    if hi < SR / 2:
        g *= np.clip((hi * (1 + soft) - f) / (hi * 2 * soft + 1e-9), 0, 1)
    return np.fft.irfft(np.fft.rfft(x, size) * g, size)[:n]

noise = lambda s: rng.standard_normal(int(s * SR))

def env(n, attack, release, decay=0.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(attack, 1e-4)) * np.minimum(1, (n / SR - t) / max(release, 1e-4))
    return np.clip(e, 0, 1) * np.exp(-t * decay)

def add(out, x, at, gain=1.0, pan=0.0):
    a = int(at * SR)
    if a >= out.shape[0] or a + len(x) <= 0:
        return
    skip = max(0, -a)
    a = max(0, a)
    n = min(len(x) - skip, out.shape[0] - a)
    part = x[skip:skip + n] * gain
    out[a:a + n, 0] += part * np.cos((pan + 1) * np.pi / 4) * 1.414
    out[a:a + n, 1] += part * np.sin((pan + 1) * np.pi / 4) * 1.414

stereo = lambda s: np.zeros((int(s * SR), 2))

def reverb(x, seconds=1.8, wet=.25, tone=4500):
    n = int(seconds * SR)
    out = x.copy()
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    for c in range(2):
        ir = filt(rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / seconds), 200, tone)
        ir /= np.sqrt((ir ** 2).sum())
        out[:, c] += wet * np.fft.irfft(np.fft.rfft(x[:, c], size) * np.fft.rfft(ir, size), size)[:len(x)]
    return out

# ------------------------------------------------------------------ instruments
def piano(n, dur, vel=1.0):
    t, f = times(dur + .6), hz(n)
    x = np.zeros_like(t)
    for k in range(1, 9):
        fk = f * k * np.sqrt(1 + .0004 * k * k)
        if fk > 9000:
            break
        for detune in (.9995, 1.0006):
            x += np.sin(2 * np.pi * fk * detune * t + k) * np.exp(-t * (1.1 + .65 * k) * (f / 260) ** .4) / k ** 1.6
    thump = filt(noise(.03), 100, 2500) * np.exp(-times(.03) * 160)
    x[:len(thump)] += thump * .12
    return x * env(len(t), .004, .5) * vel * .35

def pluck(n, dur, vel=1.0, bright=.5):
    """A plucked string (Karplus-Strong): guitar, or rondalla when repeated fast."""
    period = max(2, int(round(SR / hz(n))))
    total = int((dur + .3) * SR)
    out = np.zeros(total + period)
    burst = filt(rng.uniform(-1, 1, max(period, 256)), 0, 1500 + 6000 * bright)[:period]
    out[:period] = burst - burst.mean()
    for i in range(period, total, period):
        prev = out[i - period:i]
        out[i:i + period] = .996 * (.5 * prev + .5 * np.roll(prev, 1))
    return out[:total] * env(total, .002, .2) * vel * .55

def pad(notes, dur, vel=1.0, tone=1800, attack=.9, voices=3):
    t = times(dur + 1.0)
    x = np.zeros_like(t)
    for n in notes:
        for v in range(voices):
            f = hz(n) * (1 + (v - (voices - 1) / 2) * .0045)
            vib = 1 + .003 * np.sin(2 * np.pi * (4.6 + v * .4) * t + v)
            ph = 2 * np.pi * f * np.cumsum(vib) / SR + v * 2.1
            for k in range(1, 14):
                if f * k > tone * 2:
                    break
                x += np.sin(ph * k) / k * np.exp(-max(0, f * k - tone) / tone * 2)
    return x * env(len(t), attack, 1.0) * vel * .11 / max(1, len(notes)) ** .5

def bell(n, dur, vel=1.0):
    t, f = times(dur), hz(n)
    x = sum(np.sin(2 * np.pi * f * r * t) * a * np.exp(-t * d) for r, a, d in ((1, 1, 3.0), (2.76, .5, 5), (5.4, .25, 9), (8.9, .12, 14)))
    return x * env(len(t), .002, .1) * vel * .25

def bass(n, dur, vel=1.0):
    t, f = times(dur), hz(n)
    return (np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4)) * env(len(t), .012, .12, 1.1) * vel * .4

def kick(vel=1.0):
    t = times(.45)
    return np.sin(2 * np.pi * (48 * t + 70 / 30 * (1 - np.exp(-t * 30)))) * np.exp(-t * 9) * vel * .7

shaker = lambda vel=1.0: filt(noise(.09), 5000, 11000) * env(int(.09 * SR), .02, .05, 30) * vel * .1
block = lambda f, vel=1.0: np.sin(2 * np.pi * f * times(.12)) * np.exp(-times(.12) * 45) * vel * .4

# ------------------------------------------------------------------ music
def song(bars, bpm, chords, parts, wet=.28, tail=2.0):
    beat = 60 / bpm
    out = stereo(bars * 4 * beat + tail)
    for b in range(bars):
        for part in parts:
            part(out, b * 4 * beat, beat, chords[b % len(chords)], b)
    return reverb(out, 2.2, wet)

def hold(vel=1.0, tone=1800, up=0, attack=.9):
    return lambda o, t, bt, c, b: add(o, pad([n + up for n in c], bt * 4, vel, tone, attack), t)

def arp(make, pattern, step=.5, up=12, vel=1.0, pan=.15, start=0):
    def part(o, t, bt, c, b):
        if b < start:
            return
        for i, k in enumerate(pattern):
            if k is None:
                continue
            n = c[k % len(c)] + up + 12 * (k // len(c))
            human = rng.uniform(-.008, .008)
            add(o, make(n, bt * step * 2.2, vel * rng.uniform(.82, 1.0)), t + i * step * bt + human, 1, pan * np.sin(i))
    return part

def low(beats, vel=1.0):
    return lambda o, t, bt, c, b: [add(o, bass(c[0] - 24, bt * 1.8, vel), t + q * bt) for q in beats]

def drums(kicks=(), shakes=(), clicks=(), vel=1.0, start=0):
    def part(o, t, bt, c, b):
        if b < start:
            return
        for q in kicks:
            add(o, kick(vel), t + q * bt)
        for q in shakes:
            add(o, shaker(vel), t + q * bt, 1, .35)
        for q in clicks:
            add(o, block(880 + 220 * (int(q * 2) % 2), vel * .6), t + q * bt, 1, -.3)
    return part

def melody(make, line, up=12, vel=1.0, pan=-.1, start=0):
    """line: per bar, a list of (beat, midi note, length in beats)."""
    def part(o, t, bt, c, b):
        if b < start:
            return
        for q, n, d in line[b % len(line)]:
            add(o, make(n + up, d * bt, vel), t + q * bt + rng.uniform(-.006, .006), 1, pan)
    return part

Am, F, C, G, Dm, E, Em, Cm, Ab, Bb, Fm, D = ([57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [50, 53, 57], [52, 56, 59],
                                             [52, 55, 59], [48, 51, 55], [56, 60, 63], [58, 62, 65], [53, 56, 60], [50, 54, 57])

MUSIC = {
    # name: (category, moods, builder)
    'sad_piano': ('emotional_sad', ['sad', 'loss'], lambda: song(10, 66, [Am, F, C, G, Am, F, Dm, E], [
        arp(piano, [0, 1, 2, 3, 2, 1, 2, 1], .5, 0, .8), low([0], .6), hold(.45, 1100),
        melody(piano, [[(0, 76, 2), (2, 74, 2)], [(0, 72, 3)], [(0, 76, 2), (2, 79, 2)], [(0, 74, 4)]], 0, .9, start=2)])),
    'sad_strings': ('emotional_sad', ['sad', 'lonely'], lambda: song(8, 56, [Dm, Bb, F, C], [
        hold(1.25, 1500, 0, 1.4), low([0], .55), melody(piano, [[(0, 69, 2), (2.5, 72, 1.5)], [(0, 70, 4)], [(1, 69, 1), (2, 65, 2)], [(0, 67, 4)]], 0, .75)], .4)),
    'warm_guitar': ('heartwarming', ['warm', 'care', 'family'], lambda: song(10, 76, [F, C, Dm, Bb, F, Am, Bb, C], [
        arp(pluck, [0, 2, 3, 2, 4, 2, 3, 2], .5, 0, .85), low([0, 2], .6), hold(.4, 1300),
        melody(piano, [[(0, 72, 1.5), (1.5, 74, .5), (2, 77, 2)], [(0, 76, 3)], [(0, 74, 1.5), (2, 72, 2)], [(0, 70, 3)]], 0, .6, start=2)])),
    'warm_piano': ('heartwarming', ['warm', 'memory'], lambda: song(9, 70, [C, G, Am, F], [
        arp(piano, [0, 2, 1, 2, 3, 2, 1, 2], .5, 0, .75), low([0], .55), hold(.55, 1400),
        melody(bell, [[(0, 79, 2), (2, 76, 2)], [(0, 74, 4)], [(0, 72, 2), (2, 76, 2)], [(0, 77, 4)]], 0, .45, start=1)], .34)),
    'comedy_pizz': ('comedy', ['comedy', 'tease'], lambda: song(10, 112, [C, Am, F, G], [
        arp(lambda n, d, v: pluck(n, .18, v, .8), [0, None, 2, None, 1, None, 2, 1], .5, 0, .9), low([0, 2], .8),
        drums(clicks=(1, 3, 3.5), shakes=(.5, 1.5, 2.5, 3.5), vel=.8),
        melody(lambda n, d, v: bell(n, .25, v), [[(0, 84, .5), (.5, 83, .5), (1, 84, 1)], [(2, 81, .5), (2.5, 79, .5)]], 0, .6)], .15)),
    'comedy_marimba': ('comedy', ['comedy', 'light'], lambda: song(10, 104, [F, Bb, C, F], [
        arp(lambda n, d, v: bell(n, .22, v), [0, 1, 2, 1, 3, None, 2, None], .5, 12, .8), low([0, 1.5, 2], .7), drums(shakes=(0, 1, 2, 3), clicks=(2.5,), vel=.7)], .12)),
    'mystery_celesta': ('suspense_mystery', ['mystery', 'question'], lambda: song(9, 68, [Am, Fm, Am, E], [
        hold(.7, 700, -12, 1.6), arp(bell, [0, None, None, 2, None, 1, None, None], .5, 12, .55),
        melody(piano, [[(3, 68, 1)], [], [(1, 71, 1), (2, 72, 2)], []], 0, .55)], .45)),
    'suspense_pulse': ('suspense_mystery', ['suspense', 'anticipation'], lambda: song(10, 92, [Am, Am, F, E], [
        arp(lambda n, d, v: pluck(n, .14, v, .25), [0, 0, 0, 0, 0, 0, 0, 0], .5, -12, .9, 0),
        hold(.5, 900), drums(kicks=(0, .5), vel=.45), hold(.28, 3000, 12, 2.5)], .25)),
    'tension_dark': ('horror_tension', ['fear', 'tension'], lambda: song(7, 54, [[45, 46, 52], [44, 45, 51]], [
        hold(1.3, 650, 0, 2.0), drums(kicks=(0, .45, 2, 2.45), vel=.55), arp(bell, [None, None, None, None, None, None, 1, None], .5, 24, .25)], .5)),
    'betrayal_low': ('betrayal_anger', ['betrayal', 'anger', 'mocked'], lambda: song(10, 72, [Cm, Cm, Ab, G], [
        arp(lambda n, d, v: pluck(n, .3, v, .15), [0, None, 0, 1, 0, None, 2, 1], .5, -12, 1.0, 0), hold(.85, 1000, 0, .5),
        drums(kicks=(0,), vel=.55), melody(piano, [[(0, 67, 4)], [(0, 68, 2), (2, 67, 2)], [(0, 63, 4)], [(0, 62, 4)]], 0, .7, start=1)], .3)),
    'anger_drive': ('betrayal_anger', ['anger'], lambda: song(10, 100, [Dm, Dm, Bb, E], [
        arp(lambda n, d, v: pluck(n, .16, v, .5), [0, 0, 1, 0, 0, 2, 0, 1], .5, -12, 1.0, 0), hold(.7, 1400, 0, .3), low([0, 1, 2, 3], .6),
        drums(kicks=(0, 2), shakes=(1, 3), vel=.8)], .2)),
    'rise_up': ('inspirational', ['hope', 'resolve'], lambda: song(10, 84, [C, G, Am, F], [
        arp(piano, [0, 1, 2, 3, 2, 3, 4, 3], .5, 0, .8), low([0, 2], .7), hold(.75, 2200, 0, .6), drums(kicks=(0, 2), shakes=(1, 3), vel=.45, start=3),
        melody(piano, [[(0, 72, 2), (2, 76, 2)], [(0, 79, 4)], [(0, 81, 2), (2, 79, 2)], [(0, 77, 4)]], 0, .8, start=2)], .32)),
    'work_hope': ('inspirational', ['work', 'resolve'], lambda: song(11, 96, [G, D, Em, C], [
        arp(pluck, [0, 2, 3, 2, 1, 2, 3, 2], .5, 0, .9), low([0, 2], .75), drums(shakes=(.5, 1.5, 2.5, 3.5), kicks=(0, 2), vel=.6, start=1), hold(.35, 1500)], .22)),
    'reveal_swell': ('dramatic_revelation', ['revelation', 'wonder'], lambda: song(5, 60, [F, C, G, Am, F], [
        hold(1.3, 3000, 0, 1.8), hold(.6, 3500, 12, 2.6), low([0], .8), arp(bell, [0, 1, 2, 3, 4, 5, 6, 7], .5, 12, .45),
        melody(piano, [[(0, 77, 4)], [(0, 79, 4)], [(0, 83, 4)], [(0, 84, 4)]], 0, .7)], .5)),
    'reveal_quiet': ('dramatic_revelation', ['revelation', 'memory'], lambda: song(5, 64, [Am, F, C, G], [
        hold(.75, 2000, 0, 1.6), arp(bell, [0, None, 2, None, 4, None, 3, None], .5, 12, .5), low([0], .5)], .55)),
}

# ------------------------------------------------------------------ one-shot sounds
def shape(x, attack=.005, release=.05, decay=0.0):
    return x * env(len(x), attack, release, decay)

def st(x, wet=0.0, seconds=1.0, pan=0.0, pad_s=.0):
    o = stereo(len(x) / SR + pad_s + (seconds if wet else 0))
    add(o, x, 0, 1, pan)
    return reverb(o, seconds, wet) if wet else o

def ring(freqs, dur, decay, hit=0.0):
    t = times(dur)
    x = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * decay * (1 + i * .35)) / (1 + i * .5) for i, f in enumerate(freqs))
    if hit:
        x[:int(.012 * SR)] += filt(noise(.012), 800, 9000) * hit
    return x * env(len(t), .001, .05)

def seq(dur, events):
    o = np.zeros(int(dur * SR))
    for at, x, g in events:
        a = int(at * SR)
        n = min(len(x), len(o) - a)
        if n > 0:
            o[a:a + n] += x[:n] * g
    return o

def sweep(dur, f0, f1, width=.6, grain=0):
    """Noise whose colour moves from f0 to f1: whooshes, risers, paper."""
    x, step = noise(dur), int(.02 * SR)
    out = np.zeros(len(x) + step * 2)
    w = np.hanning(step * 2)
    for i in range(0, len(x) - step * 2, step):
        u = i / len(x)
        f = f0 * (f1 / f0) ** u
        out[i:i + step * 2] += filt(x[i:i + step * 2], f * (1 - width / 2), f * (1 + width / 2)) * w
    return out[:len(x)]

def formant(dur, f0, forms, breath=.05):
    t = times(dur)
    f = f0 * (1 + .03 * np.sin(2 * np.pi * 5 * t)) * (1 - .12 * t / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = sum(np.sin(ph * k) / k for k in range(1, 28)) + noise(dur) * breath * 8
    return sum(filt(src, c - w, c + w, .5) * g for c, w, g in forms)

AH = [(750, 120, 1.0), (1200, 150, .6), (2600, 250, .2)]

def chuckle(pitch, count, rate):
    return seq(count / rate + .3, [(i / rate, shape(formant(.11, pitch * (1 - i * .025), AH, .12), .015, .05), 1 - i * .07) for i in range(count)])

def laugh_pair():
    o = stereo(2.4)
    add(o, chuckle(155, 9, 5.6), .0, .9, -.45)
    add(o, chuckle(285, 10, 6.4), .12, .7, .45)
    return reverb(o, .7, .14)

def coins(n=26, dur=1.2):
    ev = []
    for i in range(n):
        at = (rng.random() ** 1.6) * (dur - .3)
        base = rng.uniform(2300, 5200)
        ev.append((at, ring([base, base * 1.47, base * 2.09], .22, 26, .4), rng.uniform(.2, .6)))
    return seq(dur, ev)

def tin_hit(deep=1.0):
    return ring([410 * deep, 667 * deep, 1130 * deep, 1745 * deep, 2630 * deep], .9, 7, .9)

def paper(dur=.7):
    ev = [(rng.random() * (dur - .08), shape(filt(noise(rng.uniform(.015, .06)), 1800, 9000), .002, .01, 30), rng.uniform(.2, 1)) for _ in range(34)]
    return seq(dur, ev)

def step_slipper():
    return seq(.25, [(0, shape(filt(noise(.05), 300, 3500), .001, .02, 60), 1), (.09, shape(filt(noise(.04), 900, 6000), .001, .02, 80), .6)])

def step_leather():
    return seq(.22, [(0, shape(filt(noise(.06), 80, 1400), .001, .02, 45), 1), (0, block(190), .5), (.05, shape(filt(noise(.03), 1500, 5000), .001, .01, 90), .3)])

def impact(f=55, dur=2.2, air=.5):
    t = times(dur)
    boom = np.sin(2 * np.pi * (f * t - f * .12 * t * t / dur)) * np.exp(-t * 2.6)
    crack = shape(filt(noise(.5), 60, 2500), .001, .3, 9)
    return seq(dur, [(0, boom, 1.0), (0, crack, air)])

def riser(dur=2.5):
    x = sweep(dur, 200, 6000, .7) * np.linspace(0, 1, int(dur * SR)) ** 2
    t = times(dur)
    tone = np.sin(2 * np.pi * np.cumsum(180 * (4 ** (t / dur))) / SR) * (t / dur) ** 3 * .4
    return shape(x * 2.2 + tone, .1, .03)

def gliss(notes):
    return seq(2.0, [(i * .06, pluck(n, 1.0, .7, .7), 1) for i, n in enumerate(notes)])

def engine(dur, f=42, doppler=False):
    t = times(dur)
    drift = 1 - .12 * np.tanh((t - dur / 2) * 2) if doppler else np.ones_like(t)
    ph = np.cumsum(f * drift) / SR
    put = np.exp(-((ph % 1) * 6)) - .16
    x = filt(put + noise(dur) * np.exp(-((ph % 1) * 9)) * .8, 60, 1800)
    return x * np.exp(-((t - dur / 2) / (dur * .3)) ** 2) if doppler else x

def horn(dur=.35, f=415):
    t = times(dur)
    x = sum(np.sign(np.sin(2 * np.pi * f * r * t)) for r in (1, 1.26))
    return shape(filt(x, 300, 3200), .01, .05) * .5

def rooster():
    parts = [(.0, .16, 520, 700), (.2, .14, 640, 760), (.4, .2, 700, 880), (.66, .75, 900, 560)]
    out = np.zeros(int(1.6 * SR))
    for at, d, a, b in parts:
        t = times(d)
        ph = 2 * np.pi * np.cumsum(np.linspace(a, b, len(t)) * (1 + .02 * np.sin(2 * np.pi * 27 * t))) / SR
        x = filt(sum(np.sin(ph * k) / k ** .7 for k in range(1, 9)), 500, 4200)
        i = int(at * SR)
        out[i:i + len(t)] += shape(x, .02, .08) * .3
    return out

def chirp(f=3800, n=3):
    ev = []
    for i in range(n):
        t = times(.07)
        ev.append((i * .11, shape(np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 1.35, len(t))) / SR), .008, .02), .25))
    return seq(n * .11 + .1, ev)

def phone_ring():
    t = times(.4)
    tone = shape((np.sin(2 * np.pi * 1320 * t) + np.sin(2 * np.pi * 1760 * t)) * (np.sin(2 * np.pi * 18 * t) > 0), .005, .02)
    return seq(1.2, [(0, tone, .35), (.6, tone, .35)])

def sizzle(dur):
    x = filt(noise(dur), 3000, 10000) * .05
    pops = np.zeros(len(x))
    for i in rng.integers(0, len(x) - 200, int(dur * 25)):
        pops[i:i + 120] += filt(rng.standard_normal(120), 2000, 9000) * rng.uniform(.05, .3) * np.exp(-np.arange(120) / 25)
    return x + pops

def murmur(dur):
    """People talking a few tables away: no words, only the shape of speech."""
    out = np.zeros(int(dur * SR))
    for v in range(7):
        f0, at = rng.uniform(110, 260), rng.uniform(0, 1.5)
        while at < dur - .4:
            d = rng.uniform(.09, .24)
            forms = [(rng.uniform(350, 800), 120, 1), (rng.uniform(1000, 2000), 180, .5)]
            x = shape(formant(d, f0 * rng.uniform(.9, 1.2), forms, .05), .03, .05)
            a = int(at * SR)
            out[a:a + len(x)] += x[:len(out) - a] * rng.uniform(.3, 1)
            at += d + (rng.uniform(.6, 1.8) if rng.random() < .12 else .02)
    return filt(out, 150, 2200) * .02

def bed(dur, base, events):
    """An ambience: a steady floor plus things that happen at their own times."""
    o = stereo(dur)
    for x, gain, pan in base:
        add(o, x, 0, gain, pan)
    for make, every, gain in events:
        at = rng.uniform(.3, every)
        while at < dur - 1.8:
            add(o, make(), at, gain * rng.uniform(.6, 1.0), rng.uniform(-.7, .7))
            at += every * rng.uniform(.6, 1.5)
    return reverb(o, 1.0, .12)

air = lambda dur, hi=900, g=.03: filt(noise(dur), 50, hi) * g

def crickets(dur):
    t = times(dur)
    pulse = (np.sin(2 * np.pi * 34 * t) > 0) * (np.sin(2 * np.pi * 1.7 * t) > .25)
    return filt(np.sin(2 * np.pi * 4300 * t) * pulse, 3500, 5500) * .05

def fan_hum(dur):
    t = times(dur)
    return (np.sin(2 * np.pi * 100 * t) * .004 + filt(noise(dur), 80, 700) * .03) * (1 + .12 * np.sin(2 * np.pi * 5.5 * t))

clink = lambda: ring([rng.uniform(2400, 3600), rng.uniform(5200, 6400)], .25, 24, .2)

SOUNDS = {
    # ambience
    'amb_karinderya': ('ambience', lambda: bed(30, [(sizzle(30), .7, -.3), (murmur(30), 1.0, .3), (air(30), .6, 0)], [(clink, 2.2, .16), (lambda: ring([310, 520, 880], .5, 9, .4), 7, .1)])),
    'amb_barangay': ('ambience', lambda: bed(30, [(fan_hum(30), .9, -.4), (air(30, 1500), .8, 0)], [(rooster, 14, .12), (lambda: engine(3.0, 38, True), 11, .2), (chirp, 4, .2), (lambda: paper(.4), 8, .12)])),
    'amb_street': ('ambience', lambda: bed(30, [(air(30, 2500), .8, 0), (murmur(30), .5, -.5)], [(lambda: engine(3.5, 40, True), 6, .35), (chirp, 3.5, .25), (lambda: horn(.25, 520), 12, .08), (lambda: ring([1900, 2850], .6, 6), 10, .2)])),
    'amb_room_night': ('ambience', lambda: bed(30, [(crickets(30), .8, .5), (fan_hum(30), .7, -.5), (air(30, 500), .7, 0)], [(lambda: chirp(5200, 2), 9, .1), (lambda: engine(3.0, 34, True), 17, .08)])),
    # objects
    'tin_tap': ('object', lambda: st(tin_hit(), .18, .7)),
    'tin_lid': ('object', lambda: st(seq(1.4, [(0, shape(sweep(.25, 900, 3000), .02, .05), .5), (.22, tin_hit(1.25), .9), (.3, ring([2900, 4100], .5, 10, .5), .3)]), .2, .8)),
    'coins_rattle': ('object', lambda: st(seq(1.6, [(0, tin_hit(.9), .35), (.05, coins(), .8)]), .2, .9)),
    'spoon_clink': ('object', lambda: st(seq(.7, [(0, ring([2650, 4390, 6800], .5, 11, .25), .5), (.17, ring([2900, 4700], .4, 16, .1), .25)]), .12, .6)),
    'paper': ('object', lambda: st(paper(), .1, .5)),
    'phone_ring': ('object', lambda: st(phone_ring(), .1, .5)),
    'camera_beep': ('object', lambda: st(seq(.5, [(0, ring([1568], .12, 12), .5), (.16, ring([2093], .25, 10), .5)]))),
    'pot_stir': ('object', lambda: st(seq(1.6, [(0, sizzle(1.5), 2.0), (.2, ring([330, 540, 910], .5, 8, .5), .3), (.8, clink(), .3)]), .12, .6)),
    'cart_roll': ('object', lambda: st(shape(seq(2.6, [(0, filt(noise(2.5), 60, 500), .12)] + [(i * .21, block(170 + 30 * (i % 2)), .35) for i in range(11)] + [(.9, ring([2100, 3150], .7, 5), .2), (1.15, ring([2100, 3150], .7, 5), .16)]), .3, .5), .12, .7)),
    'jeep_pass': ('object', lambda: (lambda o: (add(o, engine(3.6, 52, True), 0, 1.2, 0), add(o, horn(.22), 1.0, .5, -.4), add(o, horn(.4), 1.3, .5, -.2), reverb(o, 1.0, .15))[-1])(stereo(4.2))),
    'shutter_down': ('object', lambda: st(seq(2.2, [(i * .055, ring([rng.uniform(300, 420), 900, 1500], .12, 40, .8), .35 + .02 * i) for i in range(22)] + [(1.3, impact(90, .8, .9), .8)]), .25, 1.0)),
    'calendar_flip': ('object', lambda: st(seq(.8, [(0, shape(sweep(.25, 1500, 5000), .02, .05), 1.2), (.3, shape(sweep(.2, 1500, 4500), .02, .05), .8)]))),
    # movement
    'step_tsinelas': ('footsteps', lambda: st(step_slipper(), .08, .4)),
    'step_leather': ('footsteps', lambda: st(step_leather(), .1, .4)),
    'sit_creak': ('footsteps', lambda: st(seq(.9, [(0, shape(filt(noise(.2), 80, 700), .02, .1, 12), 1), (.12, shape(formant(.35, 90, [(900, 200, 1), (2100, 300, .5)], .02), .05, .1), .25)]), .1, .5)),
    'cloth_move': ('footsteps', lambda: st(shape(sweep(.45, 500, 1800, 1.0), .15, .2) * .9)),
    # reactions
    'laugh_pair': ('reaction', laugh_pair),
    'sigh': ('reaction', lambda: st(shape(sweep(1.1, 1100, 500, .9), .3, .5) * .8, .15, .8)),
    'gasp': ('reaction', lambda: st(shape(sweep(.45, 700, 2400, .8), .3, .04) * 1.2, .15, .6)),
    'tear_drop': ('reaction', lambda: st(shape(np.sin(2 * np.pi * np.cumsum(np.linspace(1400, 2500, int(.09 * SR))) / SR), .003, .05) * .5, .5, 1.6)),
    'heartbeat': ('reaction', lambda: st(seq(2.0, [(0, kick(1), 1), (.22, kick(.7), 1), (1.0, kick(1), 1), (1.22, kick(.7), 1)]))),
    # cinematic
    'impact_deep': ('impact', lambda: st(impact(48, 2.6, .5), .3, 1.8)),
    'impact_soft': ('impact', lambda: st(impact(70, 1.6, .2) * .8, .4, 1.6)),
    'sting_low': ('impact', lambda: st(seq(2.4, [(0, pad([36, 39, 42], 1.4, 2.0, 900, .02), 1), (0, impact(60, 1.2, .3), .5)]), .35, 1.6)),
    'riser': ('transition', lambda: st(riser(2.5))),
    'riser_short': ('transition', lambda: st(riser(1.2))),
    'whoosh': ('transition', lambda: st(shape(sweep(.6, 250, 3500, .9), .3, .2) * 1.3, .15, .8)),
    'cymbal_swell': ('transition', lambda: st(filt(noise(1.8), 3500, 12000) * np.linspace(0, 1, int(1.8 * SR)) ** 3 * .4, .3, 1.2)),
    'harp_gliss': ('transition', lambda: st(gliss([60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 88]), .35, 1.6)),
    'wah_fail': ('transition', lambda: st(seq(1.3, [(0, pad([58], .2, 3.5, 1400, .02, 1)[:int(.3 * SR)], 1), (.32, pad([57], .2, 3.5, 1200, .02, 1)[:int(.3 * SR)], 1), (.64, pad([56], .5, 3.5, 900, .02, 1)[:int(.6 * SR)], 1)]), .15, .8)),
}

def write(name, x):
    peak = np.abs(x).max()
    x = x / peak * .89
    with wave.open(os.path.join(LIB, name + '.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())
    return round(len(x) / SR, 2)

def build(only=None):
    os.makedirs(LIB, exist_ok=True)
    path = os.path.join(LIB, 'catalog.json')
    cat = json.load(open(path)) if os.path.exists(path) else {}
    items = [(n, c, m, f) for n, (c, m, f) in MUSIC.items()] + [(n, c, [], f) for n, (c, f) in SOUNDS.items()]
    for i, (name, category, moods, make) in enumerate(items):
        if only and name not in only:
            continue
        rng.bit_generator.state = np.random.default_rng(1000 + i).bit_generator.state   # same asset every build
        seconds = write(name, make())
        cat[name] = {'category': category, 'moods': moods, 'seconds': seconds, 'kind': 'music' if moods else 'sound',
                     'licence': 'original, synthesized by studio/audio/synth.py'}
        json.dump(cat, open(path, 'w'), indent=1)
        print(name, category, seconds, flush=True)
    json.dump(cat, open(path, 'w'), indent=1)

if __name__ == '__main__':
    build(sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None)
