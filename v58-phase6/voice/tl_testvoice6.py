# V5.8 Phase 6 - TEST-ONLY Tagalog narration for cross-story validation (NOT an approved voice, NOT Noa's voice).
# ZONOS3-Mini (weights Apache-2.0, code MIT), installed locally 2026-11-27 in the isolated env engines\zonos3-venv; CPU f32;
# native voice (no speaker reference), language tl, fixed seed. One line per sentence, leading / trailing silence trimmed,
# 0.35 s pause between sentences, 44.1 kHz mono 16-bit. usage: python tl_testvoice6.py <script.txt> <out_dir> [seed]
import sys, json, time, hashlib, wave
from pathlib import Path
import numpy as np, torch
from zonos3.generation import SAMPLE_RATE
from zonos3.reference.lm import Zonos3LM
from zonos3.reference.synth import ReferenceAssets, synthesize
from zonos3.utils import release
from zonos3.models.text_extra import TextExtraRows

script, out = Path(sys.argv[1]), Path(sys.argv[2]); seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1234
out.mkdir(parents=True, exist_ok=True)
lines = [l.strip() for l in script.read_text(encoding='utf-8').splitlines() if l.strip()]
torch.set_num_threads(10)
t0 = time.time()
lm = Zonos3LM.load(release.RELEASE_LM, device=torch.device('cpu'), dtype=torch.float32)
assets = ReferenceAssets.load(steer_bundle=None, accent_adapters=None, laci_heads={}); assets.grow(lm)
lm.append_text_rows(TextExtraRows.load(release.RELEASE_TEXT_ROWS))
print(f'model loaded in {time.time() - t0:.1f} s', flush=True)
def trim(x, thr=10 ** (-45 / 20), pad=int(.06 * SAMPLE_RATE)):
    a = np.abs(x); idx = np.where(a > thr)[0]
    return x if not len(idx) else x[max(0, idx[0] - pad): min(len(x), idx[-1] + pad)]
parts, info = [], {'engine': 'ZONOS3-Mini native voice (no reference), CPU f32', 'licence': 'weights Apache-2.0, code MIT', 'status': 'TEST ASSET ONLY - not approved, not Noa', 'seed': seed, 'lines': []}
for i, text in enumerate(lines):
    t1 = time.time()
    for k in range(4):   # truncated take (shorter than ~22 characters per second) -> deterministic retry with seed + k
        res = synthesize(lm, {'text': text, 'language': 'tl', 'seed': seed + k, 'stream': False, 'format': 'wav'}, assets=assets, device=torch.device('cpu'), dtype=torch.float32)
        x = trim(np.asarray(res.pcm, dtype=np.float32).reshape(-1))
        if len(x) / SAMPLE_RATE >= len(text) / 22: break
        print(f'  {i:02d} take with seed {seed + k} truncated ({len(x) / SAMPLE_RATE:.1f} s), retrying', flush=True)
    dt = time.time() - t1
    parts.append(x); parts.append(np.zeros(int(.35 * SAMPLE_RATE), np.float32))
    info['lines'].append({'i': i, 'seed': seed + k, 'text': text, 'seconds': round(len(x) / SAMPLE_RATE, 2), 'secondsToGenerate': round(dt, 1)})
    print(f'  {i:02d} {len(x) / SAMPLE_RATE:.1f} s in {dt:.1f} s: {text}', flush=True)
y = np.concatenate([np.zeros(int(.25 * SAMPLE_RATE), np.float32)] + parts)
y = y / max(1e-6, np.abs(y).max()) * 10 ** (-3 / 20)   # peak -3 dBFS
raw = out / 'narration-zonos3.wav'
with wave.open(str(raw), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SAMPLE_RATE); w.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
info['sampleRate'] = SAMPLE_RATE; info['seconds'] = round(len(y) / SAMPLE_RATE, 2); info['sha256'] = hashlib.sha256(raw.read_bytes()).hexdigest()
(out / 'voice.json').write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
print('done', info['seconds'], 's')
