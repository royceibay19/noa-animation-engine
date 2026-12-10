# Convert Tagalog speech to Noa's timbre with the installed Chatterbox voice conversion (MIT). Runs in .venv-chatterbox.
# usage: python vc_to_noa.py <noa_reference.wav> <in.wav> <out.wav> [<in.wav> <out.wav> ...]
import sys, time
import torch, torchaudio
from chatterbox.vc import ChatterboxVC
ref = sys.argv[1]; vc = ChatterboxVC.from_pretrained('cpu')
for i in range(2, len(sys.argv), 2):
    t = time.time()
    with torch.inference_mode(): w = vc.generate(sys.argv[i], target_voice_path=ref)
    torchaudio.save(sys.argv[i + 1], w, vc.sr); print(sys.argv[i + 1].split('/')[-1], f'{time.time() - t:.1f} s', flush=True)
