# NOA Stickman Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render the debt story as a 1080x1920 video with Noa as a big-head stickman, a new Filipino voice, moving camera, captions, money cards, effects and music.

**Architecture:** A new self-contained pipeline in `v58-phase7/stick/`, chosen by `--scenes`: scene list + voice word timings -> per-frame state (pure TypeScript) -> new Remotion composition. It reuses the existing 3D sets (`v54/env/EnvSet`, the `@4e` environments), the walk/pose system (`v55/rig/performer55.ts`), the voice approval register, and `tools/proc6.mjs`. The old planner and renderer are not changed.

**Tech Stack:** Node 26 (`--experimental-strip-types`), Remotion 4.0.300 + @remotion/three (from `..\noa-engine\node_modules`), FFmpeg 9.1, Chrome, Python 3.12 venv with `edge-tts`.

**Spec:** `docs/superpowers/specs/2026-12-10-noa-stickman-upgrade-design.md`. Style measurements: `..\style-study\STICKMAN-STYLE-GUIDE.md`.

## Global Constraints

- Work on git branch `v5.9-stickman`; `v5.8` stays as it is. Commit locally; push only when the user asks.
- Edit only under `v58-phase7/` plus docs. Never edit `..\noa-engine`, `v57/`, other `v58-*` folders, approved narration, approved character assets. Never delete earlier outputs.
- Composition 540x960, 30 fps, rendered at scale 2 = 1080x1920. H.264 / AAC.
- Narration WAV: 16-bit PCM, mono, 44100 Hz. A WAV is publishable only if its sha256 is in `v58-phase7/approvals/voices.json`; otherwise `--test-voice` is required and outputs are named `TEST-VOICE-...` (exit 6 without it).
- Voice: young male Filipino Microsoft voice `fil-PH-AngeloNeural`, rate and pitch adjustable. No voice cloning of anyone.
- Final audio: -14 LUFS integrated (tolerance ±1), true peak <= -1.5 dB.
- Captions: 2-4 words, heavy white text with black outline, centre at 73% of frame height.
- Nothing from the reference page is copied: no character, watermark, catchphrase, voice, scripts or audio. No watermark at all for now.
- Music is synthesized locally; no downloaded tracks.
- New tests: `v58-phase7/stick/tests/*.test.mjs`. Run with `node --no-warnings --test --experimental-strip-types "v58-phase7/stick/tests/*.test.mjs"` (called STICK-TESTS below).
- Pure logic goes in `.ts` / `.mjs` files with no React so Node can test it; `.tsx` files only draw.
- Every commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- **USER CHECK** steps stop the work until the user answers.

## Review Focus

1. Scene text edited after the voice was made: refuse and name the first scene that no longer matches (Task 2).
2. No internet, or the voice service returns no word timings: clear message, no half-made voice folder that looks ready (Task 3).
3. A very short line ("Oo."): transitions and caption pops fit inside the shot, no negative or zero-length shot (Tasks 2, 5).
4. A long Tagalog word or phrase ("nakatuon", "mag-subscribe"): the caption shrinks to stay inside the frame (Task 6).
5. A path with spaces, typed relative to the caller's folder: resolves through `NOA_CWD` like the existing launcher (Task 6).

## Files (all new unless marked)

| File (under `v58-phase7/stick/`) | Responsibility |
|---|---|
| `noa.ts` | Noa drawing as an SVG string |
| `scenes.mjs` | scene list loading, validation, timing |
| `voice.mjs`, `tts_edge.py` | script -> WAV + word timings |
| `motion.ts` | scene entry -> performer scene |
| `camera.ts` | camera and transition per frame |
| `captions.ts` | word grouping and pop timing |
| `cards.ts` | money card values and layout data |
| `state.ts` | one function: everything visible at frame f |
| `StickScene.tsx`, `Overlays.tsx`, `index.tsx` | drawing |
| `music.mjs`, `mix.mjs` | background music, final audio |
| `run.mjs`, `qc.mjs` | the command and its checks |
| `stories/debt-noa.json` | the debt story scene list |
| Modify `v58-phase7/make7.mjs` | hand `--scenes` and `stick-voice` to `run.mjs` |

---

### Task 1: Branch and three Noa designs

**Files:** Create `v58-phase7/stick/noa.ts`, `stick/tools/design-sheet.mjs`, `stick/tests/noa.test.mjs`.

**Interfaces:**
- Produces: `type DesignId = 'a'|'b'|'c'`; `type Face = 'neutral'|'happy'|'sad'|'worried'|'shocked'|'angry'`; `type View = 'front'|'side'|'back'`; `noaSvg(o: {design: DesignId; view: View; face: Face; pose?: Pose; mouthOpen?: number; facing?: 1|-1}): string` returning a `<svg viewBox="0 0 400 600" width="800" height="1200">`. `Pose` is the type from `v55/rig/performer55.ts`; without it, draw the rest pose from `REST` in `m3/rig/skeleton.ts`.

- [ ] **Step 1:** `git checkout -b v5.9-stickman`, then commit the spec and this plan.
- [ ] **Step 2:** Record the baseline: run `node --no-warnings --test --test-timeout=900000 --experimental-strip-types "v58-phase7/tests/*.test.mjs"`. Expected: 76 pass. Note any failure now so it is not blamed on this work.
- [ ] **Step 3:** Write failing tests in `noa.test.mjs`:
  - `each design draws a distinct front view`: the three strings for `view:'front', face:'neutral'` are all different and each starts with `<svg`.
  - `each face is distinct`: six faces of design `a` give six different strings.
  - `no NaN`: no output for any design x view x face contains `NaN` or `undefined`.
- [ ] **Step 4:** Run STICK-TESTS. Expected: FAIL, cannot find `noa.ts`.
- [ ] **Step 5:** Implement `noaSvg`, front view first (side and back may return the front until Task 4). Proportions: head 30% of figure height, torso 33%, legs 37%. Rounded-square head, thick dark outline, soft gradient shading, one rim-light stroke; small oval eyes, thick brows, tiny mouth; small bell torso; line limbs, dot hands. Brand carried from the current Noa in `m3/render/RigSvg.tsx`: white head, the swept hair tuft, star pocket, shirt colours from `noaDesign.wardrobe`. `a` = current tuft and star tee; `b` = bigger side-swept hair and hoodie with star; `c` = shorter tuft, open overshirt over a star tee.
- [ ] **Step 6:** `design-sheet.mjs` writes `out/stick-designs-<timestamp>/sheet.html` (three designs side by side, labelled A B C, each with the six faces below) and a PNG screenshot of it using installed Chrome in headless mode.
- [ ] **Step 7:** Run STICK-TESTS. Expected: PASS. Look at the PNG yourself and fix overlaps before showing it.
- [ ] **Step 8:** Commit `feat: Noa stickman design options`.
- [ ] **Step 9: USER CHECK.** Send the PNG; ask which design (and any changes). Record the answer as `export const NOA_DESIGN: DesignId` in `noa.ts`; commit.

### Task 2: Scene list

**Files:** Create `stick/scenes.mjs`, `stick/tests/scenes.test.mjs`.

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `loadScenes(file): {title, voice: {id, rate, pitch}, scenes: Scene[]}`; throws `SceneError` (message only, no stack needed).
  - `scriptText(list): string` = every `say` joined with a newline.
  - `timeScenes(list, words: {text,start,end}[], duration: number): Timed[]` where `Timed = Scene & {from: number; to: number; words: {text,start,end}[]}` in frames (`from`/`to`) and seconds (`words`).
- Scene fields and allowed values (first = default; only `say` and `place` are required):

| Field | Values |
|---|---|
| `say` | non-empty text |
| `place` | `work`, `home`, `store`, `street`, `office`, `mind` |
| `time` | `day`, `evening`, `night` |
| `action` | `idle`, `walk-in`, `walk-out`, `walk-across`, `point`, `shrug`, `slump`, `jump`, `count`, `hold`, `give`, `sit` |
| `view` | `front`, `side`, `back` |
| `face` | `neutral`, `happy`, `sad`, `worried`, `shocked`, `angry` |
| `prop` | `null`, `envelope`, `wallet`, `bill`, `paper`, `coin` |
| `camera` | `push-in`, `pull-out`, `drift-left`, `drift-right` |
| `transition` | `cut`, `whip`, `dissolve` |
| `effects` | list of `sweat`, `tears`, `bulb`, `question`, `exclaim`, `coins`, `calendar`, `anger` |
| `card` | `null`, or `{type:'money', label, from, to, tone:'plain'|'loss'|'gain'}`, `{type:'ledger', rows:[{label, amount}]}`, `{type:'compare', before:{label, amount}, after:{label, amount}}` |
| `split` | `null`, or `{place, face, action}` for a second panel |

- [ ] **Step 1:** Write failing tests:
  - `defaults are filled`: `{say:'Oo.', place:'home'}` loads with `action 'idle'`, `camera 'push-in'`, `effects []`, `card null`.
  - `unknown value names scene, field and choices`: `place:'beach'` in scene 2 throws a message matching `/scene 2.*place.*beach.*work, home/`.
  - `unknown field is refused`: `{colour:'red'}` throws, naming `colour`.
  - `missing say is refused`.
  - `scenes tile the video`: with synthetic words, `timed[0].from === 0`, each `to === next.from`, last `to === Math.ceil((duration + .5) * 30)`, every `to - from >= 1`.
  - `splitting differences are tolerated`: script `Araw-araw siyang` matches words `Araw`, `-araw`, `siyang`.
  - `edited text is caught`: words for the old text, scene 3 `say` changed, throws `/scene 3 .*does not match the voice/`.
- [ ] **Step 2:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 3:** Implement. Timing match: compare lowercase letters and digits only; consume words until their joined characters equal the scene's; any mismatch throws for that scene. A scene starts at its first word's frame (scene 1 at 0).
- [ ] **Step 4:** Run STICK-TESTS. Expected: PASS.
- [ ] **Step 5:** Commit `feat: scene list format and timing`.

### Task 3: New voice and the debt scene list

**Files:** Create `stick/tts_edge.py`, `stick/voice.mjs`, `stick/stories/debt-noa.json`, `stick/tests/voice.test.mjs`.

**Interfaces:**
- Consumes: `loadScenes`, `scriptText`, `timeScenes` (Task 2).
- Produces: `makeVoice({scenesFile, outDir, synth?}): Promise<{wav, speech, seconds}>` writing `narration.wav`, `speech.json` (`{ready: true, duration, words:[{text,start,end}], language:'tl', model}`) and `narration.txt` into `outDir`. `synth(textFile, mp3Out, wordsOut, voice)` is injectable for tests; default runs `tts_edge.py`.

- [ ] **Step 1:** Install into a new venv (needs internet; this is the only new dependency):
  `..\engines\zonos3-venv\Scripts\python.exe -m venv ..\engines\edge-tts-venv` then `..\engines\edge-tts-venv\Scripts\python.exe -m pip install edge-tts`. Expected: `Successfully installed edge-tts-...`. Record the version in `voice.mjs` as a comment.
- [ ] **Step 2:** Write `debt-noa.json` with `voice {id:'fil-PH-AngeloNeural', rate:'+8%', pitch:'+0Hz'}` and these scenes:

| # | say | place / time | action | face | extra |
|---|---|---|---|---|---|
| 1 | Naranasan mo na bang sumahod, | work / day | hold envelope | happy | |
| 2 | pero parang wala agad na tira? | home / evening | hold wallet | shocked | effects question; whip |
| 3 | Ito ang kwento ni Noa. | street / day | walk-in, side | neutral | whip |
| 4 | Araw-araw siyang nagtatrabaho, | work / day | walk-across, side | neutral | effects sweat |
| 5 | pero tuwing sumasahod siya, puro utang ang binabayaran. | store / day | give bill | sad | card ledger: Sahod 12000, Utang -11500, Natira 500 |
| 6 | At kapag naubos ang pera, | home / evening | hold wallet | worried | card money: Natira 500 -> 0, loss |
| 7 | uutang na naman siya. | store / evening | point | worried | effects coins |
| 8 | Paulit-ulit, parang walang katapusan. | mind / day | walk-across, side | sad | effects calendar; dissolve |
| 9 | Sa sikolohiya, may tinatawag na scarcity mindset. | mind / day | point | neutral | effects bulb |
| 10 | Kapag kapos tayo sa pera, mas nakatuon ang isip natin sa kung paano makakaraos ngayon, | home / evening | count bill | worried | |
| 11 | kaysa sa paghahanda para sa kinabukasan. | mind / day | idle, back | neutral | card compare: Ngayon 500, Bukas 0 |
| 12 | Hindi lahat ng taong may utang ay irresponsable. | street / day | idle | neutral | dissolve |
| 13 | Minsan, kahit gaano ka kasipag, hindi talaga sapat ang kinikita mo. | work / evening | slump | sad | effects sweat |
| 14 | Ang masakit, nagtatrabaho ka para mabuhay. | work / night | idle, side | sad | |
| 15 | Pero parang nabubuhay ka na lang para magbayad ng utang. | home / night | sit | sad | effects tears |
| 16 | Ikaw, naranasan mo na rin ba ito? | street / day | point | neutral | effects question; whip |
| 17 | Ibahagi ang kwento mo sa comments at mag-subscribe para sa iba pang kwento tungkol sa sikolohiya ng buhay. | home / day | idle | happy | |

  Cameras alternate `push-in`, `drift-left`, `push-in`, `drift-right`; scene 17 is `pull-out`. Peso amounts are examples, not claims.
- [ ] **Step 3:** Write failing tests with a fake `synth` (writes a 2 s tone via ffmpeg and a words file):
  - `voice folder has 16-bit mono 44100 wav` (ffprobe: `pcm_s16le`, `1`, `44100`).
  - `no word timings fails and leaves no speech.json`: fake returns `[]`; rejects with `/no word timings/`; `speech.json` absent.
  - `service failure is explained`: fake throws; rejects with `/internet/`.
  - `debt list loads`: `loadScenes('…/debt-noa.json').scenes.length === 17`.
- [ ] **Step 4:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 5:** Implement. `tts_edge.py <textFile> <mp3Out> <wordsOut> <voice> <rate> <pitch>` uses `edge_tts.Communicate(..., boundary="WordBoundary")`, writes audio chunks, converts `offset`/`duration` from 100 ns units to seconds. `voice.mjs` converts with `safeExec('ffmpeg', ...)`, and writes `speech.json` last.
- [ ] **Step 6:** Run STICK-TESTS. Expected: PASS.
- [ ] **Step 7:** Make a real sample into `out/stick-voice-<timestamp>/`. Confirm `timeScenes` accepts the real word timings for all 17 scenes; if not, fix the matching and add the failing case as a test.
- [ ] **Step 8:** Commit `feat: new voice and debt scene list`.
- [ ] **Step 9: USER CHECK.** Send the WAV. Offer faster/slower, higher/lower, or the female Filipino voice. After "yes", register it with the existing `approve-voice` command, using the user's name as given by them, and commit `voices.json`.

### Task 4: Noa moves

**Files:** Modify `stick/noa.ts`; create `stick/motion.ts`, `stick/StickScene.tsx`, `stick/index.tsx`, `stick/state.ts`, `stick/tests/motion.test.mjs`.

**Interfaces:**
- Consumes: `noaSvg` (Task 1), `Timed` (Task 2), `bake`, `poseAt`, `type Scene` from `v55/rig/performer55.ts`, `blinkAt`, `lipAt` as used there.
- Produces:
  - `performerScene(t: Timed): PerfScene` (one actor `id:'noa'`, `turn: true`, frames = `t.to - t.from`).
  - `stateAt(video: Video, f: number): FrameState` where `Video = {scenes: Timed[]; frames: number}` and `FrameState = {index, local, scene: Timed, pose, view, facing: 1|-1, face, mouthOpen}`. Later tasks add fields to `FrameState`.
  - Composition id `NOA-Stick`, 540x960, input props `{video: Video, audio: string | null}`.

- [ ] **Step 1:** Write failing tests:
  - `walk-in starts off to the side and ends centred`: root x at frame 0 has `Math.abs(x) > 1`, at the last frame `< .15`.
  - `walking moves the feet`: over a `walk-across` scene, `pose.feet.L.lift` is above 0 on some frames and 0 on others.
  - `every action bakes without diagnostics`: all 12 actions at 90 frames and at 12 frames: `bake(...).diagnostics.length === 0`, and no pose number is `NaN`.
  - `state matches the scene list`: for every scene of a 3-scene fixture, `stateAt` mid-scene returns that scene's `face`, `place`, `view`.
- [ ] **Step 2:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 3:** Implement `motion.ts` with the performer's own actions: walk-* = `path` keyframes; `point`, `give` -> `offer`, `count`, `sit` map directly; `shrug` -> `react shrug`; `slump` -> `react sad` + `tired` gait; `jump` -> `react joy`; `hold` = prop in `heldBy`.
- [ ] **Step 4:** Draw side and back views in `noaSvg`: side = profile head with one eye and nose bump, hair silhouette from the side, narrower torso, mirrored by `facing`; back = hair covering the head back, plain shirt, no face. Add test `side, back and front differ`.
- [ ] **Step 5:** `StickScene.tsx`: `ThreeCanvas`, `EnvSet` with the `@4e` key for the place (`work` flood_control_site/default@4e, `home` family_kitchen/table@4e, `store` sari_sari_store/default@4e, `street` barangay_street/doorstep@4e, `mind` mind_space/stage@4e, `office` the V5.4 gov_office family; call `register4e()` first), and a billboard of `noaSvg` following `RigBillboard53` in `v53/render/Character53.tsx:228` (`delayRender` until the image is drawn).
- [ ] **Step 6:** Run STICK-TESTS (expected PASS), then render a 10 s test clip of walk-in, turn to front, six faces into `out/stick-motion-<timestamp>/`. Pull frames with ffmpeg and look at them: feet on the ground, head not clipped, not hidden behind furniture. Move Noa's spot per place until true.
- [ ] **Step 7:** Commit `feat: Noa walks, turns and emotes`.
- [ ] **Step 8: USER CHECK.** Send the clip.

### Task 5: Light, camera and transitions

**Files:** Create `stick/camera.ts`, `stick/tests/camera.test.mjs`; modify `StickScene.tsx`, `state.ts`.

**Interfaces:**
- Produces: `cameraAt(scene: Timed, local: number, focusX: number): {pos: [x,y,z]; look: [x,y,z]; fov: number}`; `transitionAt(scene: Timed, local: number): {kind: 'none'|'whip'|'dissolve'; u: number}`. `FrameState` gains `camera`, `transition`, and `previous: FrameState | null` (the outgoing scene's last frame during a dissolve).

- [ ] **Step 1:** Write failing tests:
  - `camera never sits still`: for each of the 4 moves, position at frame 0 differs from frame `len-1`.
  - `push-in gets closer`: distance to `look` ends 6-10% shorter.
  - `no jumps`: consecutive frames differ by < 0.05 m.
  - `Noa stays in frame`: head point (y 1.55) and feet project inside the 9:16 view on every frame of every move.
  - `transitions fit short shots`: whip lasts `min(6, len)` frames, dissolve `min(10, len)`; `u` stays within 0..1 for `len = 3`.
- [ ] **Step 2:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 3:** Implement. Whip: camera slides sideways fast with a horizontal CSS blur peaking at the cut (3 frames each side). Dissolve: cross-fade from `previous`.
- [ ] **Step 4:** Light per time of day: one low warm key (about 25° above the horizon, from the side) with shadow maps so Noa and furniture cast long shadows, hemisphere fill, leaf-shade patches outdoors, vignette, lifted blacks. `day` warm gold, `evening` orange with long shadows, `night` blue with one warm lamp. Noa's billboard casts its silhouette (`alphaTest`).
- [ ] **Step 5:** `split`: two stacked panels with a thin divider, each its own place.
- [ ] **Step 6:** Run STICK-TESTS (expected PASS). Render one still per place x time used by the debt story and check each by eye.
- [ ] **Step 7:** Commit `feat: warm light, moving camera, whip and dissolve`.

### Task 6: Captions, the command, and a 15-second slice

**Files:** Create `stick/captions.ts`, `stick/Overlays.tsx`, `stick/run.mjs`, `stick/tests/captions.test.mjs`, `stick/tests/run.test.mjs`; modify `v58-phase7/make7.mjs` (dispatch before its input checks), `state.ts`.

**Interfaces:**
- Produces:
  - `captionChunks(words): {text: string; start: number; end: number}[]`; `captionSize(text: string): number` (px at 540 wide). `FrameState` gains `caption: {text, size, scale, opacity} | null`.
  - `make-video-v58.cmd stick-voice --scenes <f>` -> voice folder (calls `makeVoice`).
  - `make-video-v58.cmd --scenes <f> --voice <voice folder> [--preview] [--seconds N] [--test-voice] [--name x]` -> `out/stick-<name>-<preview|fullhd>-<timestamp>/`. Exit codes as today: 0, 2 input, 4 render, 5 output check, 6 voice approval, 130 Ctrl+C.

- [ ] **Step 1:** Write failing caption tests:
  - every chunk has 1-4 words; 2-4 unless the sentence has one left over; no chunk crosses `.`, `?`, `!`.
  - chunks keep all words in order.
  - `captionSize('mag-subscribe para sa')` gives estimated width (`size * 0.62 * length`) <= 500, and so does a single 25-letter word; short text gets the full size 52.
  - pop: at the chunk's first frame `scale >= 1.25`, by frame 4 `scale === 1`.
- [ ] **Step 2:** Write failing run tests (spawn `make7.mjs`, no rendering):
  - missing `--voice` -> exit 2 with a message naming `stick-voice`.
  - unapproved WAV without `--test-voice` -> exit 6, no run folder created.
  - bad scene file -> exit 2 showing the `SceneError` message.
  - a relative `--scenes` path inside a folder with a space, with `NOA_CWD` set -> passes input checks.
- [ ] **Step 3:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 4:** Implement captions (Montserrat/Arial Black 900, white, 6 px black stroke, centred at 73% height) and `run.mjs`: check inputs -> voice gate against `approvals/voices.json` -> `timeScenes` -> copy WAV into `v58-phase7/public/narration/` under its sha256 name -> bundle `stick/index.tsx` and `renderMedia` with the same options `make7.mjs` stage 4 uses (scale 2 unless `--preview`, concurrency from free RAM, `.render.lock`) -> mux narration. `--seconds N` renders only the first N seconds.
- [ ] **Step 5:** Run STICK-TESTS (expected PASS), and the 76 baseline tests (expected same result as Task 1 Step 2).
- [ ] **Step 6:** Render `--seconds 15`. Check frames by eye: captions readable, not over Noa's face.
- [ ] **Step 7:** Commit `feat: captions and scene-list rendering command`.
- [ ] **Step 8: USER CHECK.** Send the 15 s slice.

### Task 7: Money cards and emotion effects

**Files:** Create `stick/cards.ts`, `stick/tests/cards.test.mjs`; modify `Overlays.tsx`, `StickScene.tsx`, `state.ts`.

**Interfaces:**
- Produces: `peso(n: number): string` (`₱12,000`, `-₱11,500`); `cardAt(card, local: number): CardView | null`; `FrameState` gains `card: CardView | null`, `effects: string[]`.

- [ ] **Step 1:** Write failing tests:
  - `peso(12000) === '₱12,000'`, `peso(-11500) === '-₱11,500'`, `peso(0) === '₱0'`.
  - money counter: frame 0 shows `from`, frame 15 and later shows exactly `to`, values never overshoot.
  - ledger rows appear one at a time, 6 frames apart.
  - `effects in state equal the scene's list`.
- [ ] **Step 2:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 3:** Implement. Card: navy panel, gold border, upper third, red numbers for loss, green for gain. Effects are looping SVG shapes placed relative to Noa's head: sweat drops, tear streams, idea bulb, `?`, `!`, falling coins, calendar pages flipping, red face with steam.
- [ ] **Step 4:** Run STICK-TESTS (expected PASS); render stills for scenes 2, 4, 5, 6, 8, 9, 11, 15 and check nothing covers the face or caption.
- [ ] **Step 5:** Commit `feat: money cards and emotion effects`.

### Task 8: Music, sound and output checks

**Files:** Create `stick/music.mjs`, `stick/mix.mjs`, `stick/qc.mjs`, `stick/tests/mix.test.mjs`; modify `run.mjs`.

**Interfaces:**
- Produces: `makeMusic(seconds: number, outWav: string): void` (seeded, deterministic); `mixAudio({voice, scenes, outWav}): Promise<{lufs: number; truePeak: number}>`; `checkOutput({mp4, frames, voiceSha, voiceFile}): {name, pass, detail}[]`.

- [ ] **Step 1:** Write failing tests:
  - music is the requested length (±0.05 s) and two runs give identical bytes.
  - mix of a test voice measures -14 ±1 LUFS, true peak <= -1.5.
  - music RMS sits 7-15 dB under voice RMS.
  - `checkOutput` fails on a black video and passes on a test pattern with matching frames.
- [ ] **Step 2:** Run STICK-TESTS. Expected: FAIL.
- [ ] **Step 3:** Implement: soft plucked-chord loop (original); the existing effects in `v58-phase7/public/sfx` for a whoosh on each whip, a soft pop on each card and a coin clink with the `coins` effect; ffmpeg two-pass `loudnorm=I=-14:TP=-1.5`. FFmpeg 9.1's AAC encoder can hang on mono audio with exact digital silence: keep a -60 dB noise floor and encode through `safeExec`.
- [ ] **Step 4:** `qc.mjs` checks: every frame non-blank, frame count, 1080x1920 (or 540x960), audio length within 0.1 s, loudness, voice WAV sha unchanged. Video stays `*.unverified.mp4` until all pass; `COMPLETE.json` written last, `FAILED.json` on error.
- [ ] **Step 5:** Run STICK-TESTS. Expected: PASS.
- [ ] **Step 6:** Commit `feat: music, loudness and output checks`.

### Task 9: The debt video

**Files:** Create `v58-phase7/stick/README.md`; modify `CLAUDE.md`.

- [ ] **Step 1:** Run `.\make-video-v58.cmd --scenes v58-phase7\stick\stories\debt-noa.json --voice <approved voice folder> --name debt-noa`. Expected: exit 0, every check PASS.
- [ ] **Step 2:** Extract one frame per scene into a contact sheet; compare each against its table row (place, action, face, effects, card). Fix mismatches and re-render.
- [ ] **Step 3:** Run STICK-TESTS and the 76 baseline tests; report the real counts.
- [ ] **Step 4:** Write `stick/README.md`: how to write a scene list (the Task 2 table), the two commands, voice rights warning (unofficial free service; use the official Azure service before monetized posting). Add a short V5.9 section to `CLAUDE.md`, including which old V5.8 checks do not apply to this path (camera planner, contact physics, sync anchors, narrator inset) and what replaces them.
- [ ] **Step 5:** Commit `docs: V5.9 stickman engine`.
- [ ] **Step 6: USER CHECK.** Send the video. Done only when the user has watched, listened and said yes.
