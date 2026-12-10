# NOA Animation Engine V5.8 - making a video

Version **5.8.0** (see `VERSION`, `RELEASE-NOTES-V58.md`). Release approval: **PENDING** (no human has watched + listened to the
V5.8 full-HD videos and approved them yet).

One command turns a **narration you recorded and approved** into a finished vertical video: 1080x1920, 30 fps, H.264 + AAC, in two
versions (narration only; narration + sound effects), plus a small 540x960 preview copy. Everything runs locally on this PC: no
internet, no paid services, no Claude Code needed.

## 0. Open Command Prompt in the project folder
Press Start, type `cmd`, press Enter, then paste:
```
cd /d D:\noa-animation-engine-28sec\noa-v5-storyboard
make-video-v58.cmd --help
```
All commands below are for **Command Prompt (cmd)**, typed from this folder. Put paths in "quotes". Paths may be relative to the folder
you are in, or absolute.
- If cmd says `'make-video-v58.cmd' is not recognized`, type `.\make-video-v58.cmd` instead (some tools disable running programs from
  the current folder by default).
- In **PowerShell** write `& .\make-video-v58.cmd ...` instead of `make-video-v58.cmd ...`.

What must be installed (already installed on this PC; checked by `node --no-warnings release-v58\manifest-v58.mjs`): Node.js 22.6 or
newer, FFmpeg + ffprobe on PATH, Google Chrome in `C:\Program Files\Google\Chrome\Application\`, the V4 folder `..\noa-engine`
(its `node_modules` = Remotion 4.0.300, and its `.venv-sync` = faster-whisper with the offline `medium` model). See the manifest.

## 1. Prepare a story folder
Make a folder for the story, e.g. `stories-mine\my-story-tl` (any name), with three files:

| file | what it is |
|---|---|
| `script.txt` | the exact text that is spoken, UTF-8 (save from Notepad as UTF-8) |
| `narration.wav` | the recorded narration: **WAV, 16-bit PCM** (mono, 44.1 kHz recommended). It is **never changed** |
| `cast.json` | who is in the story (below) |

```
mkdir "stories-mine\my-story-tl"
notepad "stories-mine\my-story-tl\script.txt"
```

**cast.json** - copy an example and edit it:
```
copy "v58-phase7\stories\lola-ben-tl.cast.json" "stories-mine\my-story-tl\cast.json"
copy "v58-phase7\stories\unseen\leo-mangoes-en.cast.json" "stories-mine\my-story-en\cast.json"
notepad "stories-mine\my-story-tl\cast.json"
```
Example: `{"lang": "tl", "names": ["Ben"], "cast": [{"role": "ben", "character": "ben"}, {"role": "tindera", "character": "ate-joy", "aliases": ["tindera"]}]}`.
`names` = the lead's name as written in the script; `role` = the word the script uses for that person; `character` = one of the
approved characters: `noa, sam, mia, alex, emma, james, ate-joy, ben, dr-reyes, liza, lola-ising, mang-tonyo, maria, mayor-santos, officer-dela-cruz`.

### The narration (voice) - manual step
**Automatic voice generation is NOT part of production.** There is no approved synthetic Noa voice and the launcher never generates or
substitutes one. Record the narration yourself (phone, Audacity, any recorder), listen to it, and save it into the story folder.

If your recording is not a 16-bit WAV (e.g. `.m4a`, `.mp3`, 24-bit or 32-bit float WAV), convert it locally with FFmpeg (the original
file is not changed):
```
ffmpeg -i "stories-mine\my-story-tl\recording.m4a" -ac 1 -ar 44100 -c:a pcm_s16le "stories-mine\my-story-tl\narration.wav"
```

**Test voice (Tagalog only, labelled tests only, NOT Noa, never publishable):** a local ZONOS3 test voice exists. It is slow (CPU) and
its videos are always named `TEST-VOICE-...`:
```
..\engines\zonos3-venv\Scripts\python.exe v58-phase6\voice\tl_testvoice6.py "stories-mine\my-story-tl\script.txt" "stories-mine\my-story-tl\testvoice"
```
It writes `testvoice\narration.wav` (+ `narration.txt`). There is **no local English voice generator** integrated (English needs a
recording).

## 2. Approve the narration (once per WAV)
Listen to the whole WAV first. Then (put your own name after `--by`):
```
make-video-v58.cmd approve-voice --wav "stories-mine\my-story-tl\narration.wav" --script "stories-mine\my-story-tl\script.txt" --lang=tl --by "Your Name" --yes
make-video-v58.cmd list-voices
```
English: the same with `--lang=en`. Without `--yes` nothing is recorded (exit 6). Approval stores the WAV's fingerprint (sha256) in
`v58-phase7\approvals\voices.json`; the WAV is not modified. If the file changes later (even one sample) it is no longer approved.
The approved debt narration (Noa, Tagalog, V5.7) is already listed.

A WAV that is not approved stops the command with exit 6. To make a clearly labelled **test** video with it anyway add `--test-voice`
(outputs named `TEST-VOICE-...`, `publishable: false`).

## 3. Make the video
Each command creates a NEW folder `out\v58-phase7-<name>-<plan|preview|fullhd>-<number>`; nothing earlier is overwritten or deleted.
Without `--speech`, the words are timed locally (faster-whisper medium, offline, about 1-2 minutes); a script that does not match the
recording (character match below 0.80) stops with exit 2.

**Tagalog** - check only (all planning + checks, no video, about 1-3 minutes):
```
make-video-v58.cmd --script "stories-mine\my-story-tl\script.txt" --wav "stories-mine\my-story-tl\narration.wav" --cast "stories-mine\my-story-tl\cast.json" --lang=tl --name my-story-tl --plan-only
```
**Tagalog** - preview (540x960, about 3-5 minutes):
```
make-video-v58.cmd --script "stories-mine\my-story-tl\script.txt" --wav "stories-mine\my-story-tl\narration.wav" --cast "stories-mine\my-story-tl\cast.json" --lang=tl --name my-story-tl --preview
```
**Tagalog** - Full HD export (1080x1920 + 540x960 preview copy, about 5-8 minutes):
```
make-video-v58.cmd --script "stories-mine\my-story-tl\script.txt" --wav "stories-mine\my-story-tl\narration.wav" --cast "stories-mine\my-story-tl\cast.json" --lang=tl --name my-story-tl
```
**English** - the same with `--lang=en`:
```
make-video-v58.cmd --script "stories-mine\my-story-en\script.txt" --wav "stories-mine\my-story-en\narration.wav" --cast "stories-mine\my-story-en\cast.json" --lang=en --name my-story-en --preview
make-video-v58.cmd --script "stories-mine\my-story-en\script.txt" --wav "stories-mine\my-story-en\narration.wav" --cast "stories-mine\my-story-en\cast.json" --lang=en --name my-story-en
```
**The approved debt story** (already prepared; the only story with an approved narration):
```
make-video-v58.cmd --story "out\v57-escape-debt-tl-tl-20261130-103720" --name debt-tl --preview
make-video-v58.cmd --story "out\v57-escape-debt-tl-tl-20261130-103720" --name debt-tl
```
Options (only these exist): `--speech "<speech.json>"` (use existing timed words, skip the local timing), `--no-foley` (narration only,
no sound effects), `--quality off|low|high` (cinematic look, default high), `--concurrency N` (fewer = less memory; 1-4),
`--test-voice`, `--before "<earlier run folder>"` (adds before / after anchor sheets), `--no-repair` (skip the automatic sync repair;
for diagnosis only). Run `make-video-v58.cmd --help` for the full list.

## 4. Open the results
List the run folders, newest first, and open one in Explorer:
```
dir /b /o-d /ad "out\v58-phase7-*"
explorer "out\v58-phase7-my-story-tl-fullhd-1796280000000"
```
(replace the folder name with one from the list; `explorer out` opens the whole output folder). The last lines printed by a finished
run are the full paths of the videos.

| file in the run folder | what |
|---|---|
| `<name>-1080x1920-narration.mp4` | the video with the narration only |
| `<name>-1080x1920-mix.mp4` | narration + sound effects (effects stay well under the voice) |
| `<name>-540x960-preview-mix.mp4` | small copy for phones / quick review (full HD mode) |
| `COMPLETE.json` | written last, only if every check passed; lists the videos with their fingerprints and `publishable` |
| `summary-7.json` | short report: beats in sync, exceptions (frames and ms), unsupported meanings, time, memory |
| `qa-report-7.json` | all checks: blocking / warnings / not applicable / unsupported / needs human review |
| `contact-sheet-*.png`, `contact-frames-*.png`, `filmstrip-*.png`, `anchors\anchors-*.png`, `hd-frames\*.jpg` | pictures to look at |

Videos named `*.unverified.mp4` did **not** pass the checks: never publish those. Videos named `TEST-VOICE-...` are never publishable.
Even a COMPLETE run with an approved voice still needs a person to **watch and listen** before it is published.

## 5. If something goes wrong
| exit code | meaning | what to do |
|---|---|---|
| 0 | done | watch AND listen to the videos |
| 2 | an input is missing or wrong | read the message; fix the path / --lang / cast / script |
| 3 | a blocking check failed before rendering | read `qa-report-7.json` (`blocking`) |
| 4 | the render or encoding failed, or another render is running | see `FAILED.json`; then resume (below) |
| 5 | a video failed its final checks | see `FAILED.json` / `qa-report-7.json`; the videos stay `*.unverified.mp4` |
| 6 | the voice is not approved / no narration | approve it (step 2) or use `--test-voice` for a test |
| 130 | you pressed Ctrl+C | resume (below) |

**Resume** a stopped or failed run (finished steps are checked by fingerprint and skipped; nothing is deleted; a changed input refuses
the resume):
```
make-video-v58.cmd --resume "out\v58-phase7-my-story-tl-fullhd-1796280000000"
make-video-v58.cmd --resume "out\v58-phase7-my-story-tl-fullhd-1796280000000" --concurrency 1
```
If the PC was switched off during a render, the next run of the command marks that folder `INTERRUPTED.json` and prints the resume
line. Only one video renders at a time: a second command started during a render stops with "another render is running" (exit 4).
Run stories one after another. If memory is low, close other programs or use `--concurrency 1`.
Every FFmpeg / ffprobe step has a time limit (full HD: 20 / 5 minutes); a stuck step becomes `FAILED.json`, never an endless wait.

## 6. Limits (honest)
- The planner understands common actions (walk, buy / give / hand over, write, stamp, cook, talk, decide, feelings, concepts, questions)
  in English and Tagalog. It is **not** universal: unusual sentences become neutral beats, listed as uncertain or unsupported, and it
  makes mistakes (see `RELEASE-NOTES-V58.md`, "Known planner errors"). Read `summary-7.json` and the human-review list.
- Not shown (reported instead): rain / weather, vehicles, phones, eating, crowds, animals, beds. Missing places use a stand-in set.
- Noa appears only as a small round inset (not inside the scene, gaze not directed). Lip sync is approximate (letter shapes on word
  timings), never exact.
- No depth of field, motion blur, slow motion or 3D characters (the approved flat style is kept). Full HD is the 540x960 composition
  rendered at 2x: sharper, same layout, no new detail.
- Rendering is not real time. Measured on this PC (Ryzen 5 5500, 16 GB) for a ~1 minute story in full HD: about 2.5-4.5 min rendering
  plus 0.2-2 min planning and ~1 min checks; about 1.5 GB of RAM for the renderer.
