import asyncio, json, shutil, inspect
from pathlib import Path
from datetime import datetime
import edge_tts

TEXT = "Another storm. Another flooded street. But the sign says the flood-control project is complete. When broken promises become normal, people can begin to believe that nothing will ever change. Psychologists call a related pattern learned helplessness. But accepting reality doesn't mean accepting injustice. Change begins when we stop treating broken promises as normal."

async def main():
    root = Path.cwd()
    public = root / 'public'
    speech = root / 'src' / 'speech.json'
    if not speech.exists() or not public.is_dir():
        raise SystemExit('Run this script from the noa-engine project folder.')
    temp = public / 'flood-narration-temp.mp3'
    words = []
    options = {'voice': 'en-US-GuyNeural', 'rate': '-5%'}
    if 'boundary' in inspect.signature(edge_tts.Communicate).parameters:
        options['boundary'] = 'WordBoundary'
    with temp.open('wb') as out:
        async for event in edge_tts.Communicate(TEXT, **options).stream():
            if event['type'] == 'audio':
                out.write(event['data'])
            elif event['type'] == 'WordBoundary':
                words.append({'text': event['text'], 'start': event['offset']/10000000, 'end': (event['offset']+event['duration'])/10000000})
    if not words or not temp.stat().st_size:
        raise SystemExit('No audio or word timings received. Existing files unchanged.')
    if words[-1]['end'] > 28:
        raise SystemExit('Narration exceeds 28 seconds. Existing files unchanged; increase rate in script.')
    backup = root / ('backup-flood-audio-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
    backup.mkdir()
    target = public / 'narration.mp3'
    shutil.copy2(speech, backup / 'speech.json')
    if target.exists(): shutil.copy2(target, backup / 'narration.mp3')
    data = json.loads(speech.read_text(encoding='utf-8-sig'))
    data.update(ready=True, words=words)
    temp.replace(target)
    speech.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
    print(f'Narration generated. {len(words)} words; last word ends at {words[-1]["end"]:.2f}s. Backup: {backup.name}')

asyncio.run(main())
