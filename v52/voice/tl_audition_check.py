# Objective checks of the auditions (no listening): (1) speaker similarity of each clip to the Noa reference with the
# Chatterbox voice encoder (cosine of utterance embeddings); also the approved English Noa take as a yardstick.
# usage: python tl_audition_check.py <audition_dir> <noa_reference.wav> <approved English narration.wav>
import sys, json
from pathlib import Path
import numpy as np, librosa, torch
from chatterbox.models.voice_encoder import VoiceEncoder
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
d, ref, eng = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
ve = VoiceEncoder(); ve.load_state_dict(load_file(hf_hub_download('ResembleAI/chatterbox', 've.safetensors'))); ve.eval()
emb = lambda f: ve.embeds_from_wavs([librosa.load(f, sr=16000)[0]], sample_rate=16000, as_spk=True)
r = emb(ref)
cos = lambda a, b: float(np.dot(a.ravel(), b.ravel()) / (np.linalg.norm(a) * np.linalg.norm(b)))
res = {'yardstick_approved_english_noa_take': round(cos(r, emb(eng)), 3)}
for f in sorted(d.glob('0*-*.wav')): res[f.name] = round(cos(r, emb(str(f))), 3)
(d / 'speaker-similarity.json').write_text(json.dumps(res, indent=1)); print(json.dumps(res, indent=1))
