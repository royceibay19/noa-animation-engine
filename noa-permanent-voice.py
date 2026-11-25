from pathlib import Path
import json, sys, subprocess, tempfile
import imageio_ffmpeg
ROOT = Path(__file__).resolve().parent
profile = json.loads((ROOT / 'noa-permanent-profile.json').read_text(encoding='utf-8'))
if sys.argv[1:] == ['--approved']:
    source = ROOT / 'public/noa-110-cfg040.wav'
    if not source.is_file(): raise FileNotFoundError(source)
else:
    import torch, torchaudio
    from chatterbox.tts import ChatterboxTTS
    script = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT / 'narration-final.txt'
    text = script.read_text(encoding='utf-8-sig').strip()
    if not text: raise ValueError('Empty narration')
    model = ChatterboxTTS.from_pretrained(device='cpu')
    with torch.inference_mode():
        wav = model.generate(text, exaggeration=profile['exaggeration'], cfg_weight=profile['cfg_weight'])
    source = None
out = ROOT / 'public/noa-permanent-preview'
out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(dir=out) as temp:
    if source is None:
        source = Path(temp) / 'raw.wav'
        torchaudio.save(str(source), wav.cpu(), model.sr)
    target = Path(temp) / 'narration.wav'
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-i', str(source), '-af', 'atempo='+str(profile['speed']), str(target)], check=True)
    target.replace(out / 'narration.wav')
print('Saved:', out / 'narration.wav')
