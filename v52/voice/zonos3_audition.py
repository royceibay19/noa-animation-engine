# V5.2 Tagalog auditions with ZONOS3-Mini (weights Apache-2.0, code MIT; approved by the user 2026-11-27).
# Runs in the ISOLATED env D:\noa-animation-engine-28sec\engines\zonos3-venv (Python 3.12, CPU torch), plain-PyTorch
# reference implementation (python -m zonos3.reference), language "tl", voice from an approved Noa clip via the SPEAKER
# EMBEDDING mode (the raw-reference / dual-codec mode needs CUDA in the PyTorch code).
# usage: python zonos3_audition.py <out_dir> <lines.json> <ref.wav> <tag> [seed]
# Nothing here is permanent: these are auditions for the user's listening approval.
import sys, json, time, base64, hashlib
from pathlib import Path
import torch
from zonos3.generation import SAMPLE_RATE
from zonos3.tts.audio import write_pcm16_wav
from zonos3.reference.lm import Zonos3LM
from zonos3.reference.synth import ReferenceAssets, synthesize
from zonos3.utils import release
from zonos3.models.text_extra import TextExtraRows

out, lines, ref, tag = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding='utf-8')), Path(sys.argv[3]), sys.argv[4]
seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1234
torch.set_num_threads(12)
t0 = time.time()
lm = Zonos3LM.load(release.RELEASE_LM, device=torch.device('cpu'), dtype=torch.float32)
assets = ReferenceAssets.load(steer_bundle=None, accent_adapters=None, laci_heads={})
assets.grow(lm)
lm.append_text_rows(TextExtraRows.load(release.RELEASE_TEXT_ROWS))
load_s = time.time() - t0
print(f'model loaded in {load_s:.1f} s', flush=True)
ref_b64 = base64.b64encode(ref.read_bytes()).decode()
info = {'engine': 'ZONOS3-Mini (Zyphra) plain-PyTorch reference, CPU f32', 'licence': 'weights Apache-2.0, code MIT', 'language': 'tl',
        'reference': str(ref), 'referenceSha256': hashlib.sha256(ref.read_bytes()).hexdigest(), 'seed': seed, 'loadSeconds': round(load_s, 1), 'lines': []}
for ln in lines:
    # the display text (with digits / ₱) goes in: ZONOS3's own Tagalog text normalisation verbalises numbers
    req = {'text': ln['text'], 'language': 'tl', 'speaker_audio_base64': ref_b64, 'speaker_mode': 'embedding', 'seed': seed, 'stream': False, 'format': 'wav'}
    t1 = time.time()
    res = synthesize(lm, req, assets=assets, device=torch.device('cpu'), dtype=torch.float32)
    dt = time.time() - t1
    f = out / f"{ln['id']}-{tag}.wav"
    write_pcm16_wav(str(f), res.pcm, SAMPLE_RATE)
    sec = len(res.pcm) / SAMPLE_RATE
    info['lines'].append({'id': ln['id'], 'text': ln['text'], 'file': f.name, 'seconds': round(sec, 2), 'secondsToGenerate': round(dt, 1), 'rtf': round(dt / max(sec, 1e-6), 2), 'eosFrame': res.eos_frame})
    print(f"  {ln['id']}: {sec:.1f} s audio in {dt:.1f} s (RTF {dt / max(sec, 1e-6):.2f}), eos {res.eos_frame}", flush=True)
(out / f'auditions-{tag}.json').write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
