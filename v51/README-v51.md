# Noa V5.1 — cinematic camera engine

Separate, non-destructive fork in `v51/` with its own entrypoint `make-video-v51.cmd`. `make-video-v5.cmd`, V4, M0–M7
sources and all earlier outputs are unchanged (checked against SHA-256 baselines recorded before any V5.1 work:
`v51/verify/baseline-project-sha256.txt` = 1,362 project files incl. `out/`, `v51/verify/baseline-v4-sha256.txt` = V4
voice profile, voice script and approved reference take). Voice generation and the approved voice profile are not
touched: V5.1 calls the unchanged M7 voice/transcription scripts.

## Commands

```powershell
make-video-v51.cmd story.txt                                  # automatic camera (default)  -> out\v51-<story>-<time>\
make-video-v51.cmd story.txt --camera=legacy                  # V5 camera, everything else identical (A/B comparisons)
make-video-v51.cmd story.txt --camera=hold                    # every shot static
make-video-v51.cmd story.txt --camera=P01:dolly-in@0.8,P05:hold   # explicit per-shot overrides on top of auto
make-video-v51.cmd story.txt --camera-intensity=0.7           # scale every automatic move (0.3-1.5)
make-video-v51.cmd story.txt --no-history                     # do not append hook/visual history (comparison renders)
make-video-v51.cmd story.txt --voice-from=out\m7-...          # reuse the approved voice of an earlier run of the SAME text
make-video-v51.cmd story.txt --voice-wav=x.wav --voice-speech=x.speech.json   # reuse an existing approved recording
# all M7 options still work: --hook-seconds=auto|3..9, --plan-only
node v51/demo51.mjs                                           # labeled eight-move demo from existing approved assets
node --test v51/tests/v51.test.ts                             # V5.1 tests (run from v51/: cd v51; node --test tests/v51.test.ts)
node v51/verify51.mjs                                         # all suites M1-M7 + V5.1, type checks, baseline hashes, V4 state
```
Families for overrides: `dolly-in dolly-out truck pan tilt pedestal arc crane hold`. Shot ids are the storyboard's
(`P01`, `P02`, … — printed in the log and `plan.json`). Unknown shots/families or out-of-range intensities are rejected
before anything is written.

## Camera families (`v51/rig/camera51.ts`)
All moves are pure functions of shot-local progress, in world coordinates, starting from exactly the V5 static framing
(size → distance, angle → height, thirds, QC corrections). Motion profile: quintic minimum-jerk (zero velocity and
acceleration at both ends) inside a shot-local window; amplitude capped so peak speed ≤ 0.20 framing-distances/s,
acceleration ≤ 0.30 /s², rotation ≤ 9°/s and 14°/s². Shots under 1.0 s always hold. No random shake.

| family | what moves | invariant (tested) |
|---|---|---|
| dolly-in / dolly-out | camera translates along its view axis (1.14→0.90 / 0.92→1.18 × distance at intensity 1) | fov constant (dolly ≠ zoom), direction constant, monotonic distance |
| truck | camera + aim translate along the camera right vector (0.24 screen widths) | orientation constant |
| pan | aim rotates about world vertical (10°, cap 16°), ends on the subject | position fixed, pitch constant |
| tilt | aim rotates about camera right axis (9°, cap 14°), ends on the subject | position fixed, yaw constant |
| pedestal | camera + aim translate vertically (0.16 screen heights) | orientation constant |
| arc | camera on a horizontal arc around the subject (±0.15 rad, cap ±0.26) | radius + height constant, aim locked; flat faces stay < 25° off-axis |
| crane / jib | rise/descend + sideways swing + ease back, aim locked | aim constant on the subject |
| hold | nothing | static |
| legacy | the V5 (M6/M7) director | bit-identical to V5 on every frame (tested) |

## Automatic selection (`v51/rig/select51.ts`) — rule-based
Honest label: this is a deterministic **rule-based** scorer, like the M7 planner; no model is involved. Per shot it
reads the existing storyboard (purpose/hook, beat emotion + intensity, actions, subject, location run, duration, size,
overlay, narration sentence) and scores every family. Preferences are bonuses (hook → dolly-in; establishing → pan /
crane; walking → truck in the walk's screen direction; object/sign reveal → tilt / pan; emotional realisation → slow
dolly-in / arc; loneliness words or a sad lone character → dolly-out; ending → crane or hold). Penalties: repeating the
previous move (−0.4), same move in the last 3 shots, moving after two moving shots, hand-object interactions (hold gets
+0.35), readable signs (no arc), short shots, tight CU/INSERT framings, several characters for arcs. The storyboard's
own V5 move adds +0.1. Ties break in a fixed order → deterministic. Nothing narrative is invented; unsupported places
still stop the run (M7 planner, unchanged).

## Safety QC (`v51/qc/plan51.ts`, `framing51.ts`, `continuity51.ts`)
QC uses `frameState51` — the same function the renderer (`v51/render/Scene51.tsx`) uses — so every check runs on the
rendered camera, on every frame. For each moving shot: a hold baseline is solved first; the requested move is then
solved (M6/M7 automatic pedestal/truck/pull-back correction) and checked on every frame for faces/signs under captions,
hook banner or CTA; faces cut; subject off screen; camera inside a character; furniture occlusion (ray test); and new
V5.1 checks: camera envelope (floor, ceiling, back wall, inside furniture — only for sets whose geometry is described),
near plane (< 0.30 m), flat-face angle (> 25° sideways / 40° vertical), characters swapping sides inside the shot, and
hand-object props leaving the frame during grab/place/give/count. The move is accepted only if it is no worse than the
hold on every measure; otherwise intensity ×0.6, ×0.35, then a hold — each with the reason in `camera-qc.json` and the log.

## V5.1 report (2026-11-27)

### Verification — `node v51/verify51.mjs` → VERIFY OK
M1 28/28 · M3 11/11 · M4 10/10 · M5 12/12 · M6 17/17 · M7 14/14 · **V5.1 23/23**; `tsc` clean for m3–m7 and v51;
baseline 1,366/1,366 files byte-identical (whole project incl. `out/`, `make-video-v5.cmd`
sha256 `5e879f1d…f257e`, V4 profile/voice script/approved take); V4 at tag `v4.2.1`, only its 3 untracked instruction .txt files.
V5.1 tests cover: geometry of all eight families (distance/direction/fov for dollies, orientation for truck/pedestal,
fixed position + single-axis rotation for pan/tilt, constant radius/height + bounded sweep for arc, aim lock for crane),
finite values over sizes/angles/intensities/directions/degenerate windows, end velocities and peak speed/acceleration,
sub-second shots, deterministic selection + story preferences + repeat penalty, overrides and rejected input (before any
output folder), QC camera == renderer camera on every frame, reduce/fallback with reasons, caption/banner/CTA safety,
envelope/near-plane detection, the counter-occlusion regression, continuity (no new screen-direction swaps, 3 stories),
legacy == V5 (camera on every frame + M7 framing corrections, 2 stories in tests, 3 checked with `v51/tools/legacy-eq.mjs`), preservation.

### Outputs (all new folders; nothing earlier touched)
| run | command | result | render | total |
|---|---|---|---|---|
| eight-move demo | `node v51/demo51.mjs` | `out/v51-demo-20261127-030240/camera-demo.mp4` (+ `camera-demo-sheet.png`, `demo-report.json`), 32.36 s 1080×1920 | 108.5 s | ~2 min |
| unpaid-fee, V5 camera | `make-video-v51.cmd m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history --camera=legacy` | `out/v51-unpaid-fee-20261127-022644-legacycam/unpaid-fee.mp4` — **qc-failed: 2 silences** (see below) | 132.1 s | 240.7 s |
| unpaid-fee, V5.1 camera | same without `--camera=legacy` | `out/v51-unpaid-fee-20261127-030440/unpaid-fee.mp4` + `compare-v5-vs-v51.png` — **qc-failed: same 2 silences** | 132.2 s | 266.8 s |
| flood-story, V5 camera | `make-video-v51.cmd stories\flood-story.txt --voice-wav=..\noa-engine\out\flood-story-1795637538330\narration.wav --voice-speech=timing\flood-story.speech.json --no-history --camera=legacy` | `out/v51-flood-story-20261127-023454-legacycam/flood-story.mp4` — rendered, QC pass | 85.7 s | 187.3 s |
| flood-story, V5.1 camera | same without `--camera=legacy` | `out/v51-flood-story-20261127-030907/flood-story.mp4` + `compare-v5-vs-v51.png` — rendered, QC pass | 85.6 s | 192.5 s |
| new story, fresh voice | `make-video-v51.cmd v51\input\unfinished-bridge.txt` | `out/v51-unfinished-bridge-20261127-024152/` (voice 189.9 s, 100 % word match) — qc-failed: 1 silence; rendered with the pre-fix QC, superseded | 126.9 s | 450.8 s |
| new story, final QC | `make-video-v51.cmd v51\input\unfinished-bridge.txt --voice-from=out\v51-unfinished-bridge-20261127-024152` | `out/v51-unfinished-bridge-20261127-031219/unfinished-bridge.mp4` (+ sheet, `shots-start-end.png`) — **qc-failed: 1 silence** | 127.0 s | 249.1 s |
Every run: 1080×1920, audio sync measured 40 ms late → M7 re-mux correction → 0 ms (r 0.95–0.97), peak ≤ −0.6 dB,
captions/hook/CTA/TheQuietWhy outro present. Superseded intermediate folders: `out/v51-demo-20261127-021755`,
`out/v51-demo-20261127-022352`, `out/v51-unpaid-fee-20261127-023045`, `out/v51-flood-story-20261127-023801` (rendered
before the QC fixes below). V5.1 history (`v51/history`) is still an unchanged copy of M7's (no run passed with history on).

### Issues found and fixed during V5.1 (by inspecting contact sheets)
1. Counter occlusion missed: the QC box used the counter's prop-surface anchor (0.80 m) while the rendered top slab is
   0.825 m and overhangs; a descending crane hid the clerk's mouth with QC "pass". V5.1 boxes are inflated 4 cm (test added).
2. Invented ceilings: my first envelope used ceiling heights that the sets do not have. Replaced with the real geometry
   only (open-topped walls: kitchen 3.2 m, office 3.4 m) and a `set-edge` warning when a wall's top edge is in frame.
3. Legacy drift: the stricter V5.1 checks changed framing corrections in `--camera=legacy` on one shot; legacy now runs
   exactly M7's checks, so legacy == V5 (verified on 3 stories).

### Open warnings / failures (not fixed — your decision)
- **Silence QC failures (3 of 5 final production renders)**: the M7 `music_tense` bed has a quiet passage (−30…−37 dB
  RMS) about 16.3–16.8 s into its 19.2 s loop. With the narration starting at 0.6 s, a ~36–38 s video puts that passage
  on the post-narration end card, where it drops below the −40 dB silence threshold. Identical with the V5 camera
  (`--camera=legacy`), so it is preserved M7 hook/music behaviour, not the camera. V5.1's history copy contains M7's
  earlier unpaid-fee hook, so the repetition logic chose `question_card` + `music_tense` instead of M7's `character_intro`
  + `music_suspense`. The QC check was not weakened. Options: rotate the music start offset, raise the outro music floor,
  or exclude `music_tense` when the end card would land on that passage.
- `set-edge` warning on unpaid-fee P06 (low-angle office shot): the void above the 3.4 m back wall shows as a dark strip
  at the top. Present in the V5 framing too; the bounded M7 solver (±0.3 screen) cannot remove it.
- Sign shots (unpaid-fee P08, new story P04/P09): the sign is framed but a character's face is half outside the frame
  edge. QC allows it because the eyes are fully outside (M7 rule). Pre-existing framing, not caused by the moves.

### Limitations (honest)
- Selection is **rule-based** scoring, not learned. Moves are deliberately restrained (default intensity 0.4–1.0);
  pedestal and arc are subtle on screen.
- Characters are flat 2D billboards (no 3D rigs): arcs are capped (±0.26 rad max, ±0.15 rad nominal) and a face-angle
  check (> 25°) guards them; there is no true orbit.
- Environment checks cover the floor, real kitchen/office walls, counter/table/nightstand/mirror occluders. V4 sets
  (flooded street, riverbank, bedroom, barangay street) and the explainer space have no wall/house/tree data in V5:
  only the floor check, and occlusion by houses, trees or sign posts **cannot be checked**. Occluders are boxes
  (approximate); set-edge reveal is checked only for those two walled sets.
- Audio was verified by measurement only (sync correlation, silence detection, peaks). I did not and cannot listen.
- The demo is picture + CC0 music only (narration would not match re-ordered shots). Its crane segment re-uses the
  pan's shot (P07) because the office shot fell back to a hold (it would show the wall top) and P03 needed a reduced intensity.
- Benchmark not re-run: render times with V5 and V5.1 cameras are equal within 1 s; concurrency default 2 kept.
  The V5.1 safety pass adds 5–25 s of pre-render QC per video.

### Files
New: `make-video-v51.cmd`; `v51/` — `rig/camera51.ts`, `rig/sceneState51.ts`, `rig/select51.ts`, `qc/framing51.ts`,
`qc/plan51.ts`, `qc/continuity51.ts`, `render/{Scene51,Player51,Demo51,Root}.tsx`, `render/index.ts`, `produce51.mjs`,
`render51.mjs`, `demo51.mjs`, `verify51.mjs`, `tests/v51.test.ts`, `tools/*` (hashcheck, legacy-eq, compare-sheet,
smoke, stress, probe, why, planprobe, run-comparisons.cmd, run-final.cmd), `input/unfinished-bridge.txt`,
`README-v51.md`, `package.json`, `tsconfig.json`, `public/` (copy of M7's non-narration assets + run narrations),
`data/`, `history/` (copy of M7's), `verify/`. Modified existing files: **none**.

## Update: music_tense silence fixed by shifting the music start (2026-11-27)
- `v51/rig/music51.ts` + `render51.mjs` + `render/Player51.tsx` (V5.1 only; M5–M7 untouched). The bed is now played as
  explicit back-to-back segments starting `musicStart` frames into the track. Before the final render, the start is
  picked from the measured 10 ms RMS envelope of the bed: 0 is kept when safe; otherwise the first 0.5 s step where the
  bed never stays below −39 dB RMS for ≥ 0.25 s in time not covered by spoken words or ambience beds (post-render
  QC threshold: −40 dB / 0.3 s). Logged as `music <bed>: start …` and stored in the report (`qc.music`).
- Side effect, intentional: M6/M7 use `<Audio loop>`, and Remotion 4.0.300's default loop behaviour (`'repeat'`)
  restarts the volume-curve frame every 19.2 s loop. After the first loop, ducking repeats the first loop's word
  timing, and the end-card level (×0.75) and final fade are not applied. V5.1 segments evaluate `musicVolume6` on the
  absolute video frame, so the intended curve now applies for the whole video.
- Results (no new voice, no QC threshold changed): unpaid-fee start 0.5 s, 0 silences in both cameras
  (`out/v51-unpaid-fee-20261127-034102-legacycam`, `out/v51-unpaid-fee-20261127-034509`); flood-story start 0, 0 silences
  (`out/v51-flood-story-20261127-034938`); new story start 0, 0 silences, status **rendered**
  (`out/v51-unfinished-bridge-20261127-035252`) — its silence was in the end card, fixed by the end-card level now
  actually applying. Audio sync 0 ms in all (40 ms encoder offset auto-fixed). These supersede the qc-failed folders above.
- Tests 26/26 (+3: segment coverage, start selection on a synthetic quiet hole, the real music_tense bed on the
  failing timing). `verify51`: VERIFY OK, baseline 1,366/1,366 unchanged.
- History: the new story's passing run appended its hook/visual entries to `v51/history` (V5.1's copy; M7's history unchanged).
