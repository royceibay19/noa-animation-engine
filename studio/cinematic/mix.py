# Mixes the sound of a scene file: python mix.py <plan.json> <out.wav>. Prints a short report.
# Uses the recipe of studio/audio/mix.py (levels, music making way for the voice, loudness, limiter), so scenes sound like the finished videos.
import json, os, re, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'audio'))
from mix import SR, LIB, amp, ffmpeg, loud, read, segment, speaking, write

VOICE, MUSIC, AMBIENCE, EFFECT, MASTER = -18, -28, -37, -12, -15

def main(plan_file, out):
    plan = json.load(open(plan_file, encoding='utf-8'))
    n = int(round(plan['seconds'] * SR))
    lv, clips = plan['levels'], {}

    def recording(path):
        tmp = f'{out}.{len(clips)}.tmp.wav'
        try:
            ffmpeg('-i', path, '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', tmp, timeout=60)
            return read(tmp)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)

    def clip(name):
        if name not in clips:
            clips[name] = read(os.path.join(LIB, name + '.wav'))
        return clips[name]

    def put(bus, x, at, gain):
        a = int(round(at * SR))
        m = min(len(x), n - a)
        if m > 0:
            bus[a:a + m] += x[:m] * gain

    raw = np.zeros((n, 2))
    if plan['voice']:
        put(raw, recording(plan['voice']), 0, 1)
    weather = np.zeros((n, 2))
    if any(w for _, w in plan['wet']):
        rain = recording(plan['rain'])
        level = np.zeros(n)
        for t, w in plan['wet']:
            level[int(round(t * SR)):] = .55 * w
        weather += np.tile(rain, (n // len(rain) + 1, 1))[:n] * level[:, None]
        for t in plan['storms']:
            put(weather, recording(plan['thunder'])[:4 * SR], t, .4)

    if lv is None:
        total = raw + weather
        write(out, total)
        print(json.dumps({'peak': round(float(np.abs(total).max()), 3)}))
        return

    base = amp(VOICE) / loud(raw) if plan['voice'] and np.abs(raw).max() > 1e-4 else 1
    on = lambda bus: 0 if lv[bus] is None else amp(lv[bus])
    voice = raw * base * on('voice')
    beds = {}
    for bus, usual in (('music', MUSIC), ('ambience', AMBIENCE)):
        beds[bus] = np.zeros((n, 2))
        for c in plan[bus]:
            x = clip(c['sound'])
            skip = int(c['skip'] * SR) % len(x)
            # segment() lays a fade half before its mark; here a sound begins and ends exactly where its block does
            segment(beds[bus], np.roll(x, -skip, 0) if skip else x, c['from'] + c['fadeIn'] / 2, c['to'] - c['fadeOut'] / 2, c['fadeIn'], c['fadeOut'], amp(usual + c['gain']) / loud(x))
    beds['ambience'] += weather * base
    talk = speaking(voice) if on('voice') and np.abs(voice).max() > 1e-4 else np.zeros(n)
    beds['music'] *= ((1 - (1 - amp(-lv['duck'])) * talk) * on('music'))[:, None]
    beds['ambience'] *= ((1 - (1 - amp(-lv['duck'] / 2)) * talk) * on('ambience'))[:, None]
    effects = np.zeros((n, 2))
    for c in plan['effects']:
        put(effects, clip(c['sound']), c['at'], amp(EFFECT + c['gain']) * on('effects'))

    total = voice + beds['music'] + beds['ambience'] + effects
    peak = float(np.abs(total).max())
    if peak < 1e-4:
        write(out, total)
        print(json.dumps({'peak': 0}))
        return
    # as loud as a finished video should be; the limiter only catches peaks
    first = f'{out}.first.tmp.wav'
    try:
        half = min(.7, .98 / peak)
        write(first, total * half)
        said = ffmpeg('-i', first, '-af', 'ebur128', '-f', 'null', '-', timeout=60)
        before = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
        # nearly silent sound is not blown up into noise
        lift = min(24, MASTER - before)
        ffmpeg('-i', first, '-af', f'volume={lift:.2f}dB,alimiter=limit=0.84:level=false:attack=3:release=60', '-ar', str(SR), '-c:a', 'pcm_s16le', out, timeout=60)
    finally:
        if os.path.exists(first):
            os.remove(first)
    words, bed = talk > .8, beds['music'] + beds['ambience']
    rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    print(json.dumps({'peak': round(peak, 3), 'lufs': round(before + lift, 1), 'voice_over_bed_db': round(rms(voice[words]) - rms(bed[words]), 1) if words.any() and np.abs(bed).max() > 1e-6 else None}))

main(*sys.argv[1:3])
