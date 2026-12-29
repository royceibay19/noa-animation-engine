# Cinematic Audio Director 2.0

Rules that read the timed narration and the story, then pick and place sound. It does not listen or "understand"
the way a person does: it works from a word list, the scene list and your directions.

```powershell
python studio\audio\synth.py
```
Builds the library (once). 50 original assets in 14 categories, made from maths: nothing downloaded, no third-party licence.

```powershell
python studio\audio\acoustic.py
```
Adds the acoustic set (guitar, violin, cello, piano, rondalla). A video asks for it with `"style": "acoustic"`.

```powershell
node --no-warnings --experimental-strip-types studio\audio\director.mjs lata --redirect
```
Writes `videos\lata\audio-cues.json` (the editable cue sheet) and `audio-timeline.md`. Without `--redirect` your edits are kept.

```powershell
python studio\audio\mix.py studio\videos\lata\audio-cues.json studio\videos\lata\voice.mp3 out\lata-audio
```
Writes four separate stems (voice, music, ambience, sfx), `mix.wav`, `mix.mp3` and `mix-report.json`.

`make.mjs` uses this mix for any video that has `audio-cues.json` or `audio-direction.json`; other videos are unchanged.

## Editing
- `audio-cues.json`: change an asset, a time, a gain (dB), delete or add a line, then mix again.
- `videos\<name>\audio-direction.json`: `places` (ambience per scene), `moods` (force a sentence's mood),
  `actions` (a sound tied to something seen: word, nth, offset, sound, gain), `quiet` (words with no sound).
- To use bought or licensed audio, put the `.wav` (44.1 kHz stereo) in `audio\library\`, add it to `catalog.json`
  with its licence, and use its name.

## Limits
- Music and effects are synthesized: simpler than produced or recorded audio. Laughs and sighs are the weakest.
- Mood comes from a Tagalog / English word list; irony and subtext need a `moods` entry.
- Levels are measured (narrator above the bed, loudness, peaks); nobody has listened except you.
- `study.py` measures a reference video's sound (levels, pauses, sudden sounds). It cannot identify music.
