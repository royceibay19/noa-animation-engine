# V5.2 Tagalog voice AUDITIONS (test only; nothing becomes permanent). Engine: Meta MMS-TTS Tagalog
# (facebook/mms-tts-tgl, VITS, licence CC-BY-NC 4.0 = NON-COMMERCIAL: non-monetised tests only, approved by the user).
# Variant A = the engine's own voice (NOT Noa). Variant B = A converted to Noa's timbre with the installed Chatterbox
# voice conversion (MIT) using the approved Noa reference take - "Noa-style", not identical to Noa.
# usage: python tl_audition.py <out_dir> <lines.json> <noa_reference.wav>     (models offline; runs in .venv-chatterbox)
import sys, json, re, time, hashlib
from pathlib import Path
import torch, torchaudio
out, lines_file, ref = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
lines = json.loads(lines_file.read_text(encoding='utf-8'))          # [{id, text (shown), tts (reading form)}]
from transformers import VitsModel, AutoTokenizer
tok = AutoTokenizer.from_pretrained('facebook/mms-tts-tgl', local_files_only=True)
mms = VitsModel.from_pretrained('facebook/mms-tts-tgl', local_files_only=True).eval()
SR = mms.config.sampling_rate
from chatterbox.vc import ChatterboxVC
vc = ChatterboxVC.from_pretrained('cpu')
info = {'engine': 'facebook/mms-tts-tgl', 'licence': 'CC-BY-NC 4.0 (non-commercial)', 'vc': 'Chatterbox VC (MIT)', 'reference': str(ref),
        'referenceSha256': hashlib.sha256(ref.read_bytes()).hexdigest(), 'seed': 1234, 'lines': []}
def clauses(t):  # MMS has no punctuation tokens: synthesise per clause, pause by punctuation
    parts = [p for p in re.split(r'(?<=[,.;:?!])\s+', t.strip()) if p]
    return [(re.sub(r'[^\w\s\'ñÑ-]', '', p, flags=re.U).lower(), 0.38 if re.search(r'[.?!]$', p) else 0.2) for p in parts]
allA, allB = [], []
for ln in lines:
    torch.manual_seed(1234)
    t0 = time.time(); segs = []
    for text, pause in clauses(ln['tts']):
        with torch.inference_mode():
            w = mms(**tok(text, return_tensors='pt')).waveform  # (1, n)
        segs += [w, torch.zeros(1, int(SR * pause))]
    a = torch.cat(segs[:-1], dim=1); ta = time.time() - t0
    fa = out / f"{ln['id']}-A-engine-voice.wav"; torchaudio.save(str(fa), a, SR)
    t1 = time.time()
    with torch.inference_mode():
        b = vc.generate(str(fa), target_voice_path=str(ref))
    tb = time.time() - t1
    fb = out / f"{ln['id']}-B-noa-timbre.wav"; torchaudio.save(str(fb), b, vc.sr)
    allA.append((a, SR)); allB.append((b, vc.sr))
    dur = a.shape[1] / SR
    info['lines'].append({'id': ln['id'], 'text': ln['text'], 'ttsText': ln['tts'], 'A': fa.name, 'B': fb.name, 'seconds': round(dur, 2),
                          'secondsToGenerate': {'A': round(ta, 1), 'B': round(tb, 1)}, 'rtf': {'A': round(ta / dur, 2), 'B': round(tb / dur, 2)}})
    print(f"  {ln['id']}: {dur:.1f} s audio; engine {ta:.1f} s, timbre conversion {tb:.1f} s", flush=True)
for name, items in (('ALL-A-engine-voice.wav', allA), ('ALL-B-noa-timbre.wav', allB)):
    sr = items[0][1]; gap = torch.zeros(1, int(sr * 0.8))
    torchaudio.save(str(out / name), torch.cat([x for a, _ in items for x in (a, gap)][:-1], dim=1), sr)
(out / 'auditions.json').write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
print('saved', out)
