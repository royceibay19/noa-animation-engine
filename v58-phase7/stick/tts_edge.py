"""Text to speech with Microsoft's online voices (edge-tts). Writes an MP3 and the time of every spoken word.

usage: tts_edge.py <textFile> <mp3Out> <wordsOut> <voice> <rate> <pitch>
The text is sent to Microsoft's service; an internet connection is needed.
"""
import asyncio
import json
import sys

import edge_tts

TICKS_PER_SECOND = 10_000_000  # offsets and durations arrive in 100 ns units


async def main(text_file, mp3_out, words_out, voice, rate, pitch):
    with open(text_file, encoding="utf-8") as f:
        text = f.read()
    words = []
    speech = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary")
    with open(mp3_out, "wb") as audio:
        async for chunk in speech.stream():
            if chunk["type"] == "audio":
                audio.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / TICKS_PER_SECOND
                words.append({"text": chunk["text"], "start": round(start, 3),
                              "end": round(start + chunk["duration"] / TICKS_PER_SECOND, 3)})
    with open(words_out, "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    asyncio.run(main(*sys.argv[1:7]))
