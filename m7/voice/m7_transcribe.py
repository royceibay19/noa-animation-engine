# M7 word timing: same recognizer and settings as V4 (faster-whisper small.en, int8, word timestamps).
# usage: python m7_transcribe.py <narration.wav> <speech.json>
import sys, json, wave
from faster_whisper import WhisperModel
audio, output = sys.argv[1:3]
with wave.open(audio, 'rb') as w: duration = w.getnframes() / w.getframerate()
model = WhisperModel('small.en', device='cpu', compute_type='int8')
segments, _ = model.transcribe(audio, language='en', word_timestamps=True, beam_size=5)
words = []
for segment in segments:
    for w in segment.words or []:
        end = min(duration, max(0, float(w.end))); start = min(end, max(0, float(w.start)))
        if end <= start: start = max(0, end - 0.08)
        if w.word.strip(): words.append(dict(text=w.word.strip(), start=start, end=end))
if not words: raise SystemExit('No speech detected')
with open(output, 'w', encoding='utf-8') as f: json.dump(dict(ready=True, duration=duration, words=words), f, indent=2)
print('words:', len(words), 'duration:', round(duration, 2))
