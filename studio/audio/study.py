# Measures how a reference video's sound is put together. It cannot "listen": it reads levels, gaps, sudden
# sounds and the pitch of whatever plays while nobody is talking.
#   python study.py <audio.wav> <heard.json with word times> <out.json>
import json, sys, wave
import numpy as np

def read(path):
    w = wave.open(path, 'rb')
    a = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').astype(np.float32) / 32768
    if w.getnchannels() > 1:
        a = a.reshape(-1, w.getnchannels()).mean(1)
    return a, w.getframerate()

def words_of(node, out):
    """Any nesting of dicts and lists that holds entries with start and end."""
    if isinstance(node, dict):
        if isinstance(node.get('start'), (int, float)) and isinstance(node.get('end'), (int, float)) and ('text' in node or 'word' in node) and 'words' not in node:
            out.append((node['start'], node['end']))
        for v in node.values():
            words_of(v, out)
    elif isinstance(node, list):
        for v in node:
            words_of(v, out)
    return out

db = lambda x: float(20 * np.log10(x + 1e-9))

def study(audio, rate, words):
    hop = int(rate * .05)
    n = len(audio) // hop
    frames = audio[:n * hop].reshape(n, hop)
    rms = np.sqrt((frames ** 2).mean(1))
    t = np.arange(n) * .05
    talking = np.zeros(n, bool)
    for a, b in words:
        talking[(t >= a - .03) & (t < b + .03)] = True
    spec = np.abs(np.fft.rfft(frames * np.hanning(hop), axis=1))
    freq = np.fft.rfftfreq(hop, 1 / rate)
    band = lambda lo, hi: np.sqrt((spec[:, (freq >= lo) & (freq < hi)] ** 2).sum(1))
    low, high = band(20, 200), band(4000, 12000)
    flux = np.maximum(0, np.diff(spec, axis=0, prepend=spec[:1])).sum(1)
    hits = [round(float(t[i]), 2) for i in range(2, n - 2) if flux[i] > np.median(flux) * 4 and flux[i] == flux[i - 2:i + 3].max() and not talking[i]]
    silences, i = [], 0
    floor = np.percentile(rms, 2)
    while i < n:
        j = i
        while j < n and rms[j] < max(.004, floor * 2):
            j += 1
        if j - i >= 5:
            silences.append([round(float(t[i]), 2), round(float(t[min(j, n - 1)]), 2)])
        i = j + 1
    sections = []
    for s in range(0, int(t[-1]) + 1, 10):
        m = (t >= s) & (t < s + 10)
        gap = m & ~talking
        sections.append({'from': s, 'voice_db': round(db(rms[m & talking].mean()), 1) if (m & talking).any() else None,
                         'bed_db': round(db(np.median(rms[gap])), 1) if gap.sum() > 3 else None,
                         'low_share': round(float(low[gap].sum() / (spec[gap].sum() + 1e-9) * 10), 3) if gap.sum() > 3 else None,
                         'bright_share': round(float(high[gap].sum() / (spec[gap].sum() + 1e-9) * 10), 3) if gap.sum() > 3 else None})
    voice = db(rms[talking].mean()) if talking.any() else None
    bed = db(np.median(rms[~talking])) if (~talking).any() else None
    return {'seconds': round(len(audio) / rate, 2), 'voice_db': voice and round(voice, 1), 'between_words_db': bed and round(bed, 1),
            'voice_above_bed_db': voice and bed and round(voice - bed, 1), 'silences': silences, 'sudden_sounds_between_words': hits, 'every_10s': sections}

if __name__ == '__main__':
    audio, rate = read(sys.argv[1])
    words = words_of(json.load(open(sys.argv[2], encoding='utf-8')), [])
    result = study(audio, rate, words)
    json.dump(result, open(sys.argv[3], 'w'), indent=1)
    print(json.dumps({k: v for k, v in result.items() if k not in ('every_10s', 'sudden_sounds_between_words')}))
    print('words', len(words), 'sudden', len(result['sudden_sounds_between_words']), result['sudden_sounds_between_words'][:40])
    for s in result['every_10s']:
        print(s)
