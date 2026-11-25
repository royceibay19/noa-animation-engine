import argparse, json, re, random
from pathlib import Path
ROOT=Path(__file__).resolve().parent
RULES={'anger':r'giving up|injustice|never built|unfair|broken promises.*accept', 'sadness':r'lose hope|lost|lonely|grief|heartbroken', 'fear':r'afraid|terrified|danger|scared', 'shock':r'wait!|unbelievable|nothing was built', 'happiness':r'finally did it|celebrate|wonderful|joy', 'hope':r'tomorrow|can change|share this|keep trying|different', 'empathy':r'i know how|exhausting|you are not alone', 'suspense':r'next rainy season|unexpected|but then|we.ll ask again', 'curiosity':r'\bwhy\b|\bwonder\b|\?'}

def classify(text):
    return next((k for k,v in RULES.items() if re.search(v,text,re.I)), 'neutral')

def main():
    p=argparse.ArgumentParser(); p.add_argument('script',nargs='?',default='narration-final.txt'); p.add_argument('--plan-only',action='store_true'); a=p.parse_args()
    profile=json.loads((ROOT/'public/noa-emotion-lab/voice-profile-candidate.json').read_text(encoding='utf-8'))
    text=(ROOT/a.script).read_text(encoding='utf-8-sig').strip()
    lines=[s.strip() for s in re.split(r'\n+|(?<=[.!?])\s+',text) if s.strip()]
    if not lines: raise SystemExit('Empty script')
    out=ROOT/'public/noa-directed-preview'; out.mkdir(parents=True,exist_ok=True)
    plan=[dict(text=s,emotion=classify(s),**profile['presets'][classify(s)]) for s in lines]
    (out/'emotion-plan.json').write_text(json.dumps(plan,indent=2,ensure_ascii=False),encoding='utf-8')
    for i,s in enumerate(plan,1): print(i,s['emotion'],s['text'],flush=True)
    if a.plan_only:return
    import numpy as np
    import torch, torchaudio
    from chatterbox.tts import ChatterboxTTS
    ref=ROOT/profile['reference']; assert ref.is_file(),f'Missing {ref}'
    model=ChatterboxTTS.from_pretrained(device='cpu'); chunks=[]; cursor=0
    for i,s in enumerate(plan,1):
        print(f'Generating {i}/{len(plan)}',flush=True)
        random.seed(42+i); np.random.seed(42+i); torch.manual_seed(42+i)
        wav=model.generate(s['text'],audio_prompt_path=str(ref),exaggeration=s['exaggeration'],cfg_weight=s['cfg_weight']).detach().cpu()
        if wav.ndim==1:wav=wav.unsqueeze(0)
        s['start']=cursor/model.sr; cursor+=wav.shape[-1]; s['end']=cursor/model.sr
        chunks.append(wav)
        if i<len(plan):
            pause=round(model.sr*.18); chunks.append(torch.zeros((wav.shape[0],pause),dtype=wav.dtype)); cursor+=pause
    torchaudio.save(str(out/'narration.wav'),torch.cat(chunks,dim=-1),model.sr)
    (out/'emotion-plan.json').write_text(json.dumps(plan,indent=2,ensure_ascii=False),encoding='utf-8')
    print(f'Preview duration: {cursor/model.sr:.2f}s. Existing production unchanged.')
if __name__=='__main__':main()
