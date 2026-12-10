# DIAGNOSTIC ONLY: transcribe with language forced to tl (no language gate). usage: python force_tl_transcribe.py <wav>...
import sys, json
from faster_whisper import WhisperModel
m = WhisperModel('medium', device='cpu', compute_type='int8', local_files_only=True)
for f in sys.argv[1:]:
    segs, info = m.transcribe(f, language='tl', word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    words = [{'text': w.word.strip(), 'start': round(w.start, 3), 'end': round(w.end, 3)} for s in segs for w in (s.words or []) if w.word.strip()]
    json.dump({'ready': True, 'duration': info.duration, 'words': words, 'language': 'tl', 'forced': True}, open(f[:-4] + '.speech.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(f.split('/')[-1], '|', ' '.join(w['text'] for w in words))
