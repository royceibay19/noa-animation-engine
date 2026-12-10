# M7 narration: Chatterbox with the APPROVED Noa settings, read from V4's profile (read-only).
# Writes only into the given output folder (V4's own preview file is never touched).
# usage: python m7_voice.py <narration.txt> <out_dir> <v4_profile.json>
# The text is generated in sentence groups (<= ~28 words) and joined, to avoid long-generation truncation and
# the repeated-speech glitch seen in long single takes; the approved speed is then applied to the whole take.
import sys, json, re, subprocess, hashlib
from pathlib import Path
text_file, out_dir, profile_file = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
profile = json.loads(profile_file.read_text(encoding='utf-8'))
APPROVED = {'exaggeration': 1.1, 'cfg_weight': 0.4, 'speed': 0.75}
for k, v in APPROVED.items():
    if abs(float(profile[k]) - v) > 1e-9: raise SystemExit(f'voice profile {k}={profile[k]} differs from the approved {v}; refusing to generate')
text = text_file.read_text(encoding='utf-8-sig').strip()
sentences = [s.strip() for s in re.split(r'(?<=[.!?])\s+', re.sub(r'\s+', ' ', text)) if s.strip()]
chunks, cur = [], []
for s in sentences:
    if cur and len(' '.join(cur + [s]).split()) > 28: chunks.append(' '.join(cur)); cur = []
    cur.append(s)
if cur: chunks.append(' '.join(cur))
import torch, torchaudio, imageio_ffmpeg
from chatterbox.tts import ChatterboxTTS
torch.manual_seed(1234)
model = ChatterboxTTS.from_pretrained(device='cpu')
parts = []
gap = torch.zeros(1, int(model.sr * 0.22))
with torch.inference_mode():
    for i, c in enumerate(chunks):
        print(f'  chunk {i + 1}/{len(chunks)}: {len(c.split())} words', flush=True)
        wav = model.generate(c, exaggeration=profile['exaggeration'], cfg_weight=profile['cfg_weight']).cpu()
        parts += [wav, gap]
raw = out_dir / 'voice-raw.wav'
torchaudio.save(str(raw), torch.cat(parts[:-1], dim=1), model.sr)
final = out_dir / 'narration.wav'
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-v', 'error', '-y', '-i', str(raw), '-af', 'atempo=' + str(profile['speed']), str(final)], check=True)
info = {'settings': {k: profile[k] for k in APPROVED}, 'profile': str(profile_file), 'chunks': chunks, 'seed': 1234, 'sampleRate': model.sr,
        'sha256': hashlib.sha256(final.read_bytes()).hexdigest()}
(out_dir / 'voice.json').write_text(json.dumps(info, indent=2), encoding='utf-8')
print('Saved:', final)
