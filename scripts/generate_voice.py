import asyncio, json, re, tempfile
from pathlib import Path
import edge_tts
from mutagen.mp3 import MP3
ROOT=Path(__file__).resolve().parents[1]
VOICE='en-US-GuyNeural'
async def main():
    text=' '.join((ROOT/'narration.txt').read_text(encoding='utf-8').split())
    with tempfile.TemporaryDirectory() as tmp:
        audio=Path(tmp)/'voice.mp3'
        for rate in ['-5%','+5%','+15%','+25%','+35%','+45%']:
            words=[]
            with audio.open('wb') as f:
                async for event in edge_tts.Communicate(text,VOICE,rate=rate,pitch='-10Hz',boundary='WordBoundary').stream():
                    if event['type']=='audio': f.write(event['data'])
                    elif event['type']=='WordBoundary':
                        start=event['offset']/10_000_000
                        words.append(dict(text=event['text'],start=start,end=start+event['duration']/10_000_000))
            duration=MP3(audio).info.length
            print(f'Rate {rate}: {duration:.2f}s, {len(words)} words')
            if not words: raise RuntimeError('No word timestamps received; existing files unchanged.')
            if duration<=27.8 and max(w['end'] for w in words)<=28: break
        else: raise RuntimeError('Narration too long. Shorten narration.txt and retry.')
        # Keep each word visible until the next word starts, except long pauses.
        for i,w in enumerate(words[:-1]): w['end']=min(words[i+1]['start'],max(w['end'],w['start']+0.12)+0.18)
        (ROOT/'public').mkdir(exist_ok=True)
        (ROOT/'public/narration.mp3').write_bytes(audio.read_bytes())
        (ROOT/'src/speech.json').write_text(json.dumps(dict(ready=True,words=words,duration=duration),indent=2),encoding='utf-8')
        print('Audio and timestamps saved. Restart Remotion Studio.')
asyncio.run(main())
