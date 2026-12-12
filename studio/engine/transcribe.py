# V5.8 Phase 7 copy of v52/voice/v52_transcribe.py (logic unchanged; v52 untouched). Runs in V4's .venv-sync (read-only use), models offline.
# V5.2 multilingual transcription (faster-whisper MEDIUM, multilingual; runs in V4's .venv-sync, models offline).
# usage: python v52_transcribe.py <audio.wav> <out speech.json> <lang en|tl> [--detect-only]
# Writes {ready, duration, words[{text,start,end}], language, languageProbability, model}. Exit 3 if the model is not
# available locally (no download is attempted: HF_HUB_OFFLINE=1 is set by the caller). Exit 4 if the detected
# language of the recording does not match <lang> (a recording in the wrong language is never used).
import sys, json, os
audio, out, lang = sys.argv[1], sys.argv[2], sys.argv[3]
detect_only = '--detect-only' in sys.argv
MODEL = os.environ.get('NOA_V52_WHISPER', 'medium')
try:
    from faster_whisper import WhisperModel
    model = WhisperModel(MODEL, device='cpu', compute_type='int8', local_files_only=True)
except Exception as e:
    print(f'MISSING MODEL: faster-whisper "{MODEL}" is not available offline ({type(e).__name__}: {str(e)[:160]})', file=sys.stderr)
    sys.exit(3)
# language check on the recording itself (no forced language)
_, info = model.transcribe(audio, language=None, beam_size=1, without_timestamps=True)
probs = dict(info.all_language_probs or [])
# Whisper labels Tagalog "tl"; Taglish narration can be detected as "en" - accept when tl is still well supported
p_lang = probs.get(lang, 0.0)
ok = info.language == lang or (lang == 'tl' and p_lang >= 0.25)
result = {'detected': info.language, 'detectedProbability': round(info.language_probability, 3), 'requested': lang, 'requestedProbability': round(p_lang, 3), 'ok': ok}
if detect_only or not ok:
    print(json.dumps(result))
    sys.exit(0 if ok else 4)
segments, info2 = model.transcribe(audio, language=lang, word_timestamps=True, beam_size=5, vad_filter=False,
                                   condition_on_previous_text=False)
words = []
for s in segments:
    for w in (s.words or []):
        t = w.word.strip()
        if t: words.append({'text': t, 'start': round(w.start, 3), 'end': round(w.end, 3)})
data = {'ready': True, 'duration': info2.duration, 'words': words, 'language': lang, 'languageCheck': result, 'model': f'faster-whisper-{MODEL}'}
with open(out, 'w', encoding='utf-8') as f: json.dump(data, f, ensure_ascii=False, indent=1)
print(f'words: {len(words)} duration: {info2.duration:.1f} detected: {info.language} ({info.language_probability:.2f})')
