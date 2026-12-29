# Mixes a cue sheet with the narration into four independent stems and a master.
#   python mix.py <audio-cues.json> <narration.mp3|wav> <out folder>
# Writes voice.wav, music.wav, ambience.wav, sfx.wav (they sum to the pre-master), mix.wav, mix.mp3, mix-report.json.
import json, os, re, subprocess, sys, wave
import numpy as np

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.join(HERE, 'library')
amp = lambda db: 10 ** (db / 20)

def ffmpeg(*args, timeout=300):
    return subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-y', *args], check=True, capture_output=True, timeout=timeout).stderr.decode('utf-8', 'replace')

def read(path):
    with wave.open(path, 'rb') as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float64) / 32768
        return a.reshape(-1, w.getnchannels())

def write(path, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())

def loud(x):
    """RMS of the parts that are sounding."""
    m = np.abs(x).max(1)
    on = x[m > max(1e-4, m.max() * .03)]
    return float(np.sqrt((on ** 2).mean())) if len(on) else 1e-6

def stretch(x, n):
    """Loop a bed to n samples with a one-second crossfade."""
    if len(x) >= n:
        return x[:n].copy()
    cross = min(SR, len(x) // 4)
    ramp = np.linspace(0, 1, cross)[:, None]
    out = x.copy()
    while len(out) < n:
        head = x.copy()
        head[:cross] = head[:cross] * ramp + out[-cross:] * (1 - ramp)
        out = np.concatenate([out[:-cross], head])
    return out[:n]

def segment(total, clip, start, end, fade_in, fade_out, gain):
    a = max(0, int((start - fade_in / 2) * SR))
    b = min(len(total), int((end + fade_out / 2) * SR))
    if b <= a:
        return
    part = stretch(clip, b - a)
    n = b - a
    t = np.arange(n) / SR
    g = np.minimum(1, t / max(fade_in, .02)) * np.minimum(1, (n / SR - t) / max(fade_out, .02))
    total[a:b] += part * (np.sin(np.clip(g, 0, 1) * np.pi / 2) * gain)[:, None]

def speaking(voice):
    """1 while the narrator talks, 0 otherwise; opens a little early and closes slowly."""
    step = SR // 100
    k = len(voice) // step
    peak = np.abs(voice[:k * step, 0]).reshape(k, step).max(1)
    on = (peak > max(.02, np.percentile(peak, 95) * .08)).astype(float)
    on = np.maximum(on, np.concatenate([on[8:], np.zeros(8)]))
    level, out = 0.0, np.zeros(k)
    for i in range(k):
        level += (on[i] - level) * (.25 if on[i] > level else .04)
        out[i] = level
    return np.interp(np.arange(len(voice)), np.arange(k) * step, out)

def mix(cue_file, narration, out_dir):
    cues = json.load(open(cue_file, encoding='utf-8'))
    os.makedirs(out_dir, exist_ok=True)
    n = int(cues['seconds'] * SR)
    lv = cues['levels']
    tmp = os.path.join(out_dir, 'narration.wav')
    ffmpeg('-i', narration, '-ar', str(SR), '-ac', '2', '-c:a', 'pcm_s16le', tmp)
    spoken = read(tmp)
    os.remove(tmp)
    voice = np.zeros((n, 2))
    voice[:min(n, len(spoken))] = spoken[:n]
    voice *= amp(lv['voice']) / loud(voice)

    clips = {}
    def clip(name):
        if name not in clips:
            clips[name] = read(os.path.join(LIB, name + '.wav'))
        return clips[name]

    music = np.zeros((n, 2))
    for m in cues['music']:
        c = clip(m['asset'])
        segment(music, c, m['from'], m['to'], m['fadeIn'], m['fadeOut'], amp(lv['music'] + m.get('gain', 0)) / loud(c))
    amb = np.zeros((n, 2))
    for a in cues['ambience']:
        c = clip(a['asset'])
        segment(amb, c, a['from'], a['to'], .8, .8, amp(lv['ambience'] + a.get('gain', 0)) / loud(c))

    talk = speaking(voice)
    music *= (1 - (1 - amp(lv['duck'])) * talk)[:, None]
    amb *= (1 - (1 - amp(lv['duck'] / 2)) * talk)[:, None]
    hush = np.ones(n)
    for s in cues['silences']:
        a, b, r = int(s['from'] * SR), int(s['to'] * SR), int(.08 * SR)
        hush[max(0, a):min(n, b)] = 0
        if a - r >= 0:
            hush[a - r:a] = np.minimum(hush[a - r:a], np.linspace(1, 0, r))
        if b + r <= n:
            hush[b:b + r] = np.minimum(hush[b:b + r], np.linspace(0, 1, r))
    music *= hush[:, None]
    amb *= (.25 + .75 * hush)[:, None]

    sfx = np.zeros((n, 2))
    for e in cues['sfx']:
        c = clip(e['asset'])
        a = int(e['at'] * SR)
        m = min(len(c), n - a)
        if m <= 0:
            continue
        pan = e.get('pan', 0)
        sfx[a:a + m] += c[:m] * amp(e['gain']) * np.array([min(1, 1 - pan), min(1, 1 + pan)])

    stems = {'voice': voice, 'music': music, 'ambience': amb, 'sfx': sfx}
    total = sum(stems.values())
    write(os.path.join(out_dir, 'mix.wav'), total * .7)
    said = ffmpeg('-i', os.path.join(out_dir, 'mix.wav'), '-af', 'ebur128', '-f', 'null', '-')
    before = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1]) - 20 * np.log10(.7)
    gain = amp(lv['master'] - before)
    for name, x in stems.items():
        write(os.path.join(out_dir, name + '.wav'), x * gain)
    write(os.path.join(out_dir, 'premaster.wav'), total * min(gain, .98 / max(1e-6, np.abs(total).max())))
    # the limiter only catches peaks
    write(os.path.join(out_dir, 'mix.wav'), total * .5)
    ffmpeg('-i', os.path.join(out_dir, 'mix.wav'), '-af', f'volume={20 * np.log10(gain / .5):.2f}dB,alimiter=limit=0.84:level=false:attack=3:release=60', '-ar', str(SR), '-c:a', 'pcm_s16le', os.path.join(out_dir, 'master.wav'))
    os.replace(os.path.join(out_dir, 'master.wav'), os.path.join(out_dir, 'mix.wav'))
    os.remove(os.path.join(out_dir, 'premaster.wav'))
    ffmpeg('-i', os.path.join(out_dir, 'mix.wav'), '-c:a', 'libmp3lame', '-b:a', '192k', os.path.join(out_dir, 'mix.mp3'))

    final = read(os.path.join(out_dir, 'mix.wav'))
    said = ffmpeg('-i', os.path.join(out_dir, 'mix.mp3'), '-af', 'ebur128=peak=true', '-f', 'null', '-')
    words_on = talk > .8
    under = (music + amb)
    rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
    report = {'seconds': round(len(final) / SR, 2), 'lufs': float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1]),
              'true_peak_db': float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', said)[-1]), 'clipped_samples': int((np.abs(final) > .999).sum()),
              'voice_over_bed_db': round(rms(voice[words_on]) - rms(under[words_on]), 1),
              'music_in': len(cues['music']), 'effects': len(cues['sfx']), 'silences': len(cues['silences'])}
    json.dump(report, open(os.path.join(out_dir, 'mix-report.json'), 'w'), indent=1)
    return report

if __name__ == '__main__':
    print(json.dumps(mix(*sys.argv[1:4])))
