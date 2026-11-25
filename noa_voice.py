import argparse, pathlib, wave, json, re
import numpy as np
from kokoro import KPipeline
p=argparse.ArgumentParser(); p.add_argument('--script',default='narration-final.txt'); p.add_argument('--voice',default='am_michael'); p.add_argument('--speed',type=float,default=1.0); p.add_argument('--output',default='public/narration-final.wav'); a=p.parse_args()
text=pathlib.Path(a.script).read_text(encoding='utf-8-sig').strip()
if not text: raise SystemExit('Script is empty')
pipe=KPipeline(lang_code='a'); chunks=[]
for _,_,audio in pipe(text,voice=a.voice,speed=a.speed):
    if audio is not None: chunks.append(np.asarray(audio,dtype=np.float32))
if not chunks: raise SystemExit('No audio generated')
y=np.concatenate(chunks); out=pathlib.Path(a.output); out.parent.mkdir(parents=True,exist_ok=True)
with wave.open(str(out),'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
print(f'Generated {out}: {len(y)/24000:.2f} seconds')
print('Listen and verify accent and timing before integration.')
