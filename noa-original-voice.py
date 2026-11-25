from pathlib import Path
import sys
import torch
import torchaudio
from chatterbox.tts import ChatterboxTTS

def main():
    root = Path(__file__).resolve().parent
    script = Path(sys.argv[1]) if len(sys.argv)>1 else root / 'narration-final.txt'
    text = script.read_text(encoding='utf-8-sig').strip()
    if not text: raise ValueError('Narration script is empty')
    out = root / 'public' / 'noa-original-preview'
    out.mkdir(parents=True, exist_ok=True)
    model = ChatterboxTTS.from_pretrained(device='cpu')
    with torch.inference_mode():
        wav = model.generate(text, exaggeration=1.2, cfg_weight=0.3)
    torchaudio.save(str(out / 'narration.wav'), wav.cpu(), model.sr)
    print('Saved:', out / 'narration.wav')
    print('Duration:', wav.shape[-1] / model.sr, 'seconds')

if __name__ == '__main__': main()
