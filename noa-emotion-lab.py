import json, random
from pathlib import Path
import numpy as np
import torch
import torchaudio
from chatterbox.tts import ChatterboxTTS

root = Path(__file__).resolve().parent
out = root / 'public' / 'noa-emotion-lab'
out.mkdir(parents=True, exist_ok=True)
reference = root / 'public' / 'emotion-dramatic.wav'
if not reference.is_file():
    raise SystemExit('Missing public/emotion-dramatic.wav. Generate your approved sample first.')
presets = {
 'neutral': (.5,.5,'Today, I want to tell you a story.'),
 'curiosity': (.85,.4,'But wait... why does this keep happening?'),
 'sadness': (.65,.35,'After everything he tried, he slowly began to lose hope.'),
 'anger': (1.2,.3,'How many more broken promises are we supposed to accept?'),
 'fear': (1.1,.3,'Something feels wrong. What if it happens again?'),
 'shock': (1.3,.25,'Wait! All of that money... and nothing was built?'),
 'happiness': (.95,.4,'We finally did it! Everything is starting to change.'),
 'hope': (.8,.45,'Maybe tomorrow really can be different.'),
 'suspense': (1.,.3,'But then... something unexpected happened.'),
 'empathy': (.55,.45,'I know how exhausting it can feel to keep trying.')}
profile = {'engine':'chatterbox','device':'cpu','reference':'public/emotion-dramatic.wav','accent_target':'California American English','default_exaggeration':1.2,'default_cfg_weight':.3,'backup_voice':'am_michael','backup_speed':1.05,'presets':{k:{'exaggeration':v[0],'cfg_weight':v[1]} for k,v in presets.items()}}
(out/'voice-profile-candidate.json').write_text(json.dumps(profile,indent=2),encoding='utf-8')
model=ChatterboxTTS.from_pretrained(device='cpu')
for name,(e,c,line) in presets.items():
    print('Generating:',name,flush=True)
    random.seed(42); np.random.seed(42); torch.manual_seed(42)
    wav=model.generate(line,audio_prompt_path=str(reference),exaggeration=e,cfg_weight=c)
    torchaudio.save(str(out/f'{name}.wav'),wav.detach().cpu(),model.sr)
print('Preview files:',out,flush=True)
