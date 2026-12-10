# Noa V5 — Autonomous Story Creation Engine (M1: storyboard planning)

Separate sibling project. **V4 (`../noa-engine`, tag `v4.2.1`) is never modified**: V5 only reads its
planner (`noa-plan-scenes.cjs`) for comparison and copies narration timings from V4 `out/` folders.
Noa's voice (Chatterbox, exaggeration 1.10, cfg 0.40, speed 0.75) is untouched; M1 generates no audio
and renders nothing.

No dependencies. Node 20+.

```powershell
npm test                       # 28 tests: real plans + injected failures
npm run report                 # writes reports/*.md, reports/SUMMARY.md, reports/results.json
node src/cli.cjs check vote-selling
node src/cli.cjs request vote-selling   # planner request package -> reports/requests/
```

## How planning works

```
original script ──► analyzer (deterministic facts: negation, claim type, qualifiers, fiction, hypotheticals)
       │                     │
       │                     ▼
       └──────────► planner request (rules + script + analysis + V4 capability inventory + schema)
                             │
                             ▼
              SEMANTIC PLANNER = creative director (M1: Claude-written JSON in plans/;
              later: optional local LLM - disabled, needs approval for any download)
                             │  storyboard JSON (shots anchored to script words, never frames)
                             ▼
real narration timing ─► aligner (script ↔ Whisper words; detects unscripted speech)
                             │
                             ▼
                  validator (deterministic gatekeeper)
                  schema · timing · capabilities · continuity · negation · claims · hook · repetition
                             │
                             ▼
              report: shot plan, errors, unsupported assets, V5-vs-V4 metrics
```

Deterministic code **never chooses creative content**: it checks it and reports what V4 cannot render.
Nothing silently falls back to the living room — a placeholder location is an error, and the living room
raises a warning when the narration has no home cue.

| File | Role |
|---|---|
| `schema/storyboard.schema.json` | Storyboard schema: purpose, location (id, layout, time, weather, reason), cast, prop state, timed actions with effects, emotional beat, camera (size, angle, move, subject, framing), lighting, sound, transition, overlay, continuity, hook |
| `capabilities/v4-capabilities.json` | What V4 can actually render, with honest fidelity ratings and source files |
| `src/analyzer.cjs` | Sentence facts from the **original script** |
| `src/timing.cjs` | Script ↔ narration alignment (number words, fuzzy matches); estimated timing only when no narration exists, clearly flagged |
| `src/validate.cjs` | All checks; compiles word anchors to real frames |
| `src/signatures.cjs` | Visual + semantic shot signatures, repetition metrics |
| `src/v4-baseline.cjs` | Runs V4's real planner on the same narration for comparison |
| `src/planner-interface.cjs` | Planner providers (`claude-json` on, `local-llm` off) and request builder |
| `plans/*.plan.json` | Six Claude-written storyboards |
| `stories/`, `timing/` | Test scripts and copied V4 narration timings (`stories/stories.json` lists sources) |

### Key rules enforced
- **Negation:** a sentence with a negation or deficit must state how it is depicted (`negationHandling`);
  a negated place ("poorly equipped hospitals") must not be shown positively.
- **Claims:** factual claims need `sourceNeeded:true`; "allegedly" must survive as a qualifier or overlay;
  fiction (named illustrative characters) and hypotheticals (imagine/would/could) may not be labelled factual.
- **Continuity:** prop holders and location state (layout, time of day, weather) carry across shots unless an
  action, `timeJump` or stated change explains the difference. Staying in one location is allowed.
- **Repetition:** compares visual signatures (location, layout, size, angle, move, framing, subject, pose,
  light, time, weather) **and** semantic signatures (purpose, claim, polarity, verbs, cast, props, emotion).
  The same picture with a different meaning is an error; `continuity.callbackOf` marks an intentional callback.
- **Hook:** shot 1 needs a declared event, a non-idle action in its first 20%, and a visual change.

## Milestones

| | Status |
|---|---|
| M0 V4 freeze | Done: verified backup `../noa-v4-backup-20261126`, local commit + tag `v4.2.1`, not pushed |
| **M1 storyboard planning** | **Done (this folder), JSON only** |
| M2 two proof-of-concept clips | **Done**: `out/m2-1795706108698/` — vote-selling and flood-story, 8 s each, 1080×1920. See "M2" below. |
| M3 rigging, actions, sound | **Done**: `out/m3-1795712475769/` — 9.8 s and 8.2 s. See "M3" below. M4 awaiting approval. |
| M3+ | Action library, procedural locations, hook/caption engine, SFX, post-render QA — only after M2 is reviewed |
| **Future: rigged 3D characters** | Replace the 2D billboard Noa with a rigged 3D model (free tools, e.g. Blender → GLB) to unlock true side/back views, hand–prop contact and orbit shots. **Noa's new appearance must be approved by you (turnaround sheet + test render) before any replacement**; the approved 2D Noa stays the default until then. |

## M2 — rendered proof of concept

```powershell
node m2/build-clips.cjs              # 8 s windows from validated plans + real timing
node m2/render-m2.cjs [--stills-only] # stills for QA + MP4s into out/m2-<time>/
```
- Remotion, React and three are loaded **read-only from `../noa-engine/node_modules`** (bundle cache off,
  bundle in OS temp). Nothing installed; V4 components imported only via `m2/render/v4.ts`.
- Narration = the approved 0.75 takes copied byte-identical from V4 `out/`, cut at the last complete
  sentence inside 8 s. No voice regenerated.
- New: procedural seeded `BarangayStreet` and `FamilyKitchen`, envelope/bills/coins/rice/calendar/billboard/stakes
  props, insert-hand convention, camera director (size→distance, angle→height, push-in, pull-out, track, orbit,
  tilt+zoom reveal, pan), kinetic-title and label overlays, fade/flash transitions.
- Plan change for M2: in vote-selling Noa plays the voter (only Noa has a pose/expression/hand rig in V4).
- Staging is per-location hand-tuned for these two clips; it is not yet a general action library.

## M3 — rigged cast, reusable actions, CC0 sound

```powershell
node --test m3/tests/m3.test.ts     # 11 physical-correctness tests (every actor, every frame)
node m3/audio/synth.mjs             # regenerate the CC0 sound library (45 files)
node m3/build-clips.mjs             # narration windows ending on complete sentences
node m3/render-m3.mjs --identity    # V4 vs V5 character identity (SSIM/PSNR)
node m3/render-m3.mjs               # stills + videos -> out/m3-<time>/
```
- **Rig** (`m3/rig/skeleton.ts`, `render/RigSvg.tsx`): exact port of V4 Noa / cast drawing on a shared two-bone
  skeleton (bones derived from V4's own limb curves). Identity at rest vs V4: Noa SSIM 0.999999, Sam 0.999998,
  Mia 1.0, Alex 0.999993. Cast now have Noa's full expression system (brows, eyes, blinks, gaze, mouth, lip sync).
- **Actions** (`m3/rig/performer.ts`, all reusable, data-driven): walk/run (integrated gait phase, planted feet),
  sit/stand, point, reach/grab, place, give/receive, offer, refuse, hesitate, count (bills/coins), move/carry,
  tap, flip, holdHigh, look, react (shock/joy/sad/fear/shrug). Hands swing on shoulder arcs, actions start from
  the actual current pose, chained actions flow without returning, held props follow the hand socket exactly.
- **Sound**: 45 procedurally synthesized CC0 files (`m3/public/sfx/manifest.json`), cued from action contacts
  and footsteps (surface-aware), plus ambience beds.
- **Captions**: balanced phrase grouping (`m3/rig/captions.ts`), never splits number phrases or ends on a function word.
- **Narration**: windows end on a complete sentence (6–10.5 s) + 0.8 s tail; no dead air.
- **Performance** (measured, 60 frames, Ryzen 5 5500 / RX 580): default 9.9 s, `--gl=angle` 9.7 s, concurrency 3
  9.7 s → no meaningful gain; default settings kept (bottleneck is per-frame SVG rasterization, not 3D).

## Limitations (honest)
- No pixels were produced. Nothing here says anything about visual quality.
- Plans were written by Claude in-session; a local LLM planner is not yet built or evaluated.
- The analyzer is English-only and lexicon-based; negation scope and fiction detection are heuristics
  (e.g. "money runs out" relies on a special case). It catches the known failure classes; it cannot understand meaning by itself.
- `timeOfDay`/`weather` lists and camera vocabulary are V4's; richer vocab is reported as unsupported.
- Visual similarity is computed from planned attributes, not from rendered frames.
- `TEST-loss-aversion` has estimated timing (no narration was generated, by design).

## M4 — automatic staging (no hand-written scenes)
`node m4/build.mjs <storyId> ...` compiles any validated M1 plan into performer scenes using only
`m4/rig/locations.ts` (marks, surfaces + access points, paths, dressing), `m4/rig/propLibrary.ts` and the verb rules
in `m4/rig/stage.ts` (props placed within reach, approach walks, hand-overs brought within reach, minimum action
durations, look-ahead placement). Unknown locations/props/verbs are reported, never guessed.
`m4/rig/performer.ts` is a fork of M3's performer with gait fixes (true foot planting, mid-stance start,
finishing the step on stop, hip drop for side steps, smoothed walk weight). M3's copy is untouched.
Tests: `node --test m4/tests/m4.test.ts` (10, every actor/frame of every story, incl. a no-story-ids guard).

## M5 — reusable attention trap
`m5/rig/hook.ts`: 5 templates (flash-forward, claim-vs-reality split, number slam, character intro, question card),
automatic selection (story fit − repetition penalties), hook history `m5/history/hooks.json`, repetition detection,
music rotation (3 CC0 beds from `m5/audio/music.mjs`), comment CTA inside 5 s, subscribe end card, karaoke captions.
`node m5/render-m5.mjs [--dry] [--m4] [--identity] [--stills-only] [storyId...]` (history appended only after success).
Tests: `node --test m5/tests/m5.test.ts` (12).

## M6 — automatic quality control, framing, lighting, repetition; TheQuietWhy outro
`node m6/render-m6.mjs [storyId...] [--hook-seconds=auto|3..6] [--dry] [--stills-only] [--no-history]`
- **Pre-render QC** (`m6/qc/framing.ts`, `continuity.ts`, `plan.ts`; same camera math as the renderer, `m6/rig/camera.ts`):
  every frame is checked for faces under on-screen text that is visible at that frame (captions, hook title/banner,
  comment CTA), faces cut through the eyes by a frame edge, oversized faces, subject off screen, camera inside a
  character. Each shot gets an automatic pedestal/truck/pull-back correction from a search that minimises problem
  frames while keeping the subject near the middle. Continuity: location state, cast drawing, 180° screen direction,
  prop holder/position across cuts, jump cuts, lighting-preset changes inside a scene.
- **Pixel QC** (`m6/qc/pixels.ts`) on rendered QC stills: exposure, contrast, crushed/clipped pixels → per-shot
  brightness/contrast corrections, lighting jumps inside one scene, visual repetition (64-bit dHash) inside the video
  and against other stories (`m6/history/visual.json`); a hook picture that repeats another video's is re-selected.
- **Post-render QC** on the MP4: duration, black frames (planned fades excepted), frozen picture, per-shot lighting,
  repetition, silence ≥ 0.3 s, clipping. Report: `out/m6-*/qc-report.md`. History is written only with 0 errors.
- **Hooks 3–6 s** (`m6/rig/hook6.ts`): pre-roll teaser + opening narration under a hook banner, ending on a sentence or
  caption-phrase end (auto, or `--hook-seconds`). **Comment CTA near the end** (last ~2.5 s, stays on the end card).
  **TheQuietWhy** branded end card (`m6/render/Brand.tsx`). Tests: `node --test m6/tests/m6.test.ts` (17).

## M7 — one-command production from raw narration text
```powershell
make-video-v5.cmd path\to\narration.txt                 # -> out\m7-<name>-<time>\<name>.mp4 (+ log.txt, report.json, plan.json, sheet)
make-video-v5.cmd story.txt --hook-seconds=6            # force a hook length (3-9 s); default: adaptive
make-video-v5.cmd story.txt --plan-only                 # voice + timing + storyboard only, no render
node m7/bench.mjs                                       # render benchmark on this PC (writes m7/bench/bench.json)
node m7/verify.mjs                                      # all test suites + type checks + preserved-file hashes + V4 state
```
Pipeline (`m7/produce.mjs`): input validation → **voice** (`m7/voice/m7_voice.py`, Chatterbox via V4's `.venv-chatterbox`,
approved settings read from V4's profile and enforced, models offline, written only into the run folder) →
**transcription** (`m7_transcribe.py`, faster-whisper small.en via V4's `.venv-sync`) → M1 analysis + alignment →
**automatic storyboard** (`m7/planner/`, rule-based; checked by the unchanged M1 validator) → **full-length staging** (M4) →
**adaptive hook** 3–9 s with history (`m7/rig/hook7.ts`) → **QC** (M6 framing/continuity + M7 sign framing, sign/caption
overlap, furniture occlusion: `m7/qc/`) → pixel QC → render (M6 player, TheQuietWhy end card) → post-render QC +
**audio-sync** measurement/correction (`m7/render7.mjs`). Unsupported places/characters stop the run with a clear
error; nothing falls back to an unrelated scene. Tests: `node --test m7/tests/m7.test.ts`.
