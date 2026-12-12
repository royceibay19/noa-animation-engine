# NOA Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, inline in this session. Steps use checkbox syntax.

**Goal:** One command turns a video folder (script + scenes) and a voice recording into a finished video in the approved turon style.

**Architecture:** `studio/lib` (plain code), `studio/parts` (drawings and 3D), `studio/engine` (timeline, voice timing, sound, render), `studio/videos/<name>` (one story). The renderer picks the story with a webpack alias `@video`, and gets the word times as input props.

**Tech Stack:** Node 26 type stripping, Remotion 4 + three (from `../noa-engine/node_modules`), FFmpeg, faster-whisper in `../noa-engine/.venv-sync` (offline).

**Spec:** `docs/superpowers/specs/2026-12-12-noa-studio-design.md`

## Global Constraints

- `studio/` imports nothing from `v5*`, `v4*`, `m*` or `noa-engine/src`. Only installed tools.
- Older folders and outputs are read, never edited or deleted.
- Voice: the user's recording only. Pipeline WAV is 16-bit; AAC 128k; `volume=6dB,alimiter=limit=0.87:level=false`.
- Script match below 0.80 stops the run. A missing opening or cue phrase stops the run and names the phrase.
- Output: a new folder `out/studio-<name>-<preview|hd>-<time>`; HD is 1080x1920, small copy 720x1280.

## Review Focus

- A recording of a different script: stop with a clear message, no video (test in Task 2).
- A video name that does not exist: stop, list the names that do (Task 3).
- A phrase the recording never says: the message names the phrase (Task 2).
- A voice path with spaces (Task 3, run with such a path).
- A second video folder must not pick up the first one's key words or sounds (Task 2: keywords come from the story).

### Task 1: Shared parts

**Files:** Create `studio/lib/*`, `studio/parts/*`, `studio/tests/standalone.test.mjs`.

**Produces:** `parts/kit.tsx` (Fly, cut, shaken, Banner, Sticker, Pop, go, jump, grip, here, types P/Stop/Key/V), `parts/set.tsx` (Person, Light, Floor, Wall, Shaft, Lantern, Sparks, Card, Glow, Block), `parts/base3d.tsx` (Box, Rod, ease, mix, ramp, Puffs, Heap, Camera), `parts/stage.tsx` (Stage), `parts/props/*`, `parts/food/*`.

- [ ] Write `standalone.test.mjs`: every relative import under `studio/` resolves inside `studio/`; fails with no files.
- [ ] Run it: FAIL.
- [ ] Copy the files (one-off script in the scratchpad) and rewrite their import paths; extract only the used pieces from `world.tsx`, `kit.tsx`, `StickScene.tsx`, turon `scenes.tsx` / `shots.tsx`.
- [ ] Run it: PASS. Commit.

### Task 2: Story engine

**Files:** Create `studio/engine/{timeline.ts,keywords.ts,align.mjs,sound.mjs,transcribe.py}`, `studio/videos/turon/{story.ts,script.txt,speech.json,sfx.mjs}`, `studio/tests/{timeline,keywords,sound,align}.test.mjs`.

**Produces:**
- `type Story = {keywords: string[]; scenes: {id: string; opens: string; grade: string; mood: 'happy'|'hopeful'|'worried'; hard?: boolean; flash?: [cue: string, color: string]; cues: Record<string,string>}[]}`
- `buildTimeline(story, speech): {seconds, words, scenes: {id,from,to}[], cues}`
- `isKey(story, word)`, `keyTimes(story, words, gap = 1.2)`
- `align(scriptText, whisperWords, duration): speech` (throws below 0.80)
- `buildSound(story, timeline, voice: Int16Array, rate, sfx?): Int16Array`

- [ ] Tests: turon scene times equal the ones from the approved `v59-turon` timing (literal numbers in the test); unknown phrase throws with the phrase in the message; key words come from the story; a different script throws "does not match"; track length = video length and never clips.
- [ ] Run: FAIL. Implement. Run: PASS. Commit.

### Task 3: Render and the one command

**Files:** Create `studio/engine/{index.tsx,video.tsx,render.mjs,run.mjs}`, `studio/make.mjs`, `studio/sheet.mjs`, `studio/videos/turon/scenes.tsx`, `studio/tests/make.test.mjs`.

**Produces:**
- `videos/<name>/scenes.tsx` exports `WORLDS: Record<id, (p: P) => ReactNode>`.
- `node studio/make.mjs <name> "<voice>" [--hd] [--speech <speech.json>]`
- `node studio/sheet.mjs <name> <speech.json> <folder> [seconds,...]`

- [ ] Test: an unknown video name exits 2 and lists `turon`; a missing voice file exits 2.
- [ ] Run: FAIL. Implement. Run: PASS. Commit.

### Task 4: Proof on turon, and the catalog

**Files:** Create `studio/CATALOG.md`, `studio/README.md`.

- [ ] Run `make.mjs turon "<original.mp3>" --hd` (no `--speech`): it must finish; compare its word times with the approved `speech.json` (scene starts within 0.15 s).
- [ ] Run it with `--speech` of the approved video: frames match the approved `out/turon3d-hd-1797003146429/turon.mp4` (SSIM >= 0.97), 79.4 s, about -14.5 LUFS.
- [ ] Write the catalog and the short how-to. Full test run. Commit.
