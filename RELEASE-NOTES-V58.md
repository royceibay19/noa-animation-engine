# NOA Animation Engine V5.8 - release notes (5.8.0)

Packaged 2026-12-03. The source is the Phase 7 pipeline **unchanged**: release packaging added only documentation, `VERSION`, and
`release-v58/` (manifest + verifier + test log). No code in any `v58-*` folder was edited, nothing was re-rendered, nothing was deleted.

## Approval status: PENDING
| item | status |
|---|---|
| Human visual approval (watching the full-HD videos in motion) | **PENDING** - not given |
| Human audio approval (listening to narration-only and mix) | **PENDING** - not given |
| Debt story V58B-04 work beat 5 frames (-167 ms) early | **PENDING** - needs explicit acceptance or rejection |
| Narration of the debt story (Noa, Tagalog, V5.7) | approved earlier (since V5.7; sha256 b5bd946b0155...) - unchanged |
| Approved character designs (V5.3 library) | approved earlier - unchanged |

Until the first three rows are approved, V5.8 is a packaged release candidate: **do not publish its videos**.
Phases 3C.2 - 6 were approved by the user (see CLAUDE.md); Phase 7 was not.

## What V5.8 does
`make-video-v58.cmd` turns a script + an approved narration WAV + a cast into 1080x1920 30 fps H.264 / AAC videos (narration-only and
narration + local synthetic Foley) plus a 540x960 preview copy, fully offline. Pipeline: semantic planner (EN + TL) -> local word timing
(faster-whisper medium, if no speech.json) -> scene compile -> physical actions / contacts -> camera director -> living environments ->
cinematic look -> narrator inset + lip sync -> bounded sync repair -> QC / QA (blocking gate) -> render -> Foley mix -> audio / video
verification -> sheets. Production safety: voice approval gate, unique run folders, RUNNING / COMPLETE / FAILED / INTERRUPTED markers,
resume by sha256, one render at a time (lock), stall watchdog, FFmpeg / ffprobe timeouts (full HD 20 / 5 min) with one logged 128k AAC
fallback, cleanup limited to the run's own process tree. Guide: `README-V58.md`.

## Test results
| suite | tests | result | when |
|---|---|---|---|
| Phase 7 folder (`v58-phase7\tests\`) | 76 | **76 / 76 pass** (0 fail / cancelled / skipped, 109 s) | **re-run 2026-12-03 during packaging** (log: `release-v58\phase7-tests-20261203.log`) |
| Phase 6 folder | 67 | 67 / 67 pass | 2026-12-03, Phase 7 report (not re-run: folder unchanged) |
| Phase 5 folder | 55 | 55 / 55 pass | as above |
| Phase 4F folder | 44 | 44 / 44 pass | as above |
| 4E, 4D, 4C, 4B, 3C.2 | 85 | 85 / 85 pass | as above |
| **total** | **327** | **327 / 327** | |

Why only Phase 7 was re-run: `v58-phase7\make7.mjs` and `v58-phase7\tools\anchors5.mjs` were last modified 2026-12-03 16:00 (anchor-sheet
fix, after the debt render started); the Phase 7 tests read `make7.mjs`, so they were re-run to confirm the shipped source. The earlier
folders' code is not used by the launcher.

Launcher checks run during packaging (from cmd.exe, no rendering, no run folder created; out folder count 181 before and after):
`--help` 0; no arguments 2; `list-voices` 0 (1 approved voice); `approve-voice` without `--yes` on the approved WAV 0 ("already approved",
register unchanged); no `--wav` 6; unapproved WAV 6 (gate, no folder); `--lang=fr` 2; unknown command 2; `--resume` on a COMPLETE run 0.
Run from a different working folder with absolute paths: works. No network calls / API keys in `v58-phase7` (searched).

## Production outputs (verified by sha256 against each COMPLETE.json during packaging)
| story | voice | folder | QA (blocking) | sync | render |
|---|---|---|---|---|---|
| debt TL | **APPROVED** (Noa V5.7) - publishable only after human approval | `out\v58-phase7-debt-tl-fullhd-1796284343232` | 82/83 (0) | 19 synced (max 2 f), V58B-04 -5 f, 1 merged | 259.1 s |
| bridge EN | **TEST** (V5.4 voice, not Noa) - not publishable | `out\v58-phase7-unfinished-bridge-en-fullhd-1796284809527` | 83/84 (0) | 10 synced, 1 merged | 145.9 s |
| lola-ben TL | **TEST** (ZONOS3 test voice, not Noa) - not publishable | `out\v58-phase7-lola-ben-tl-fullhd-1796285015504` | 84/85 (0) | 13 synced, 1 merged | 219.3 s |

Each holds `<P>-1080x1920-narration.mp4`, `<P>-1080x1920-mix.mp4`, `<P>-540x960-preview-mix.mp4`; every frame non-blank; full-HD parity
SSIM 0.93-0.99; audio offset 0.0 ms; narration hashes unchanged; 0 AAC fallbacks. In every run the non-passing check is non-blocking
(warning / human review). The debt run's anchor sheets failed in-run (before-video lookup bug in anchors5, `anchors-error.txt`); fixed
afterwards and the sheets rebuilt from the verified HD video (`anchors\REBUILT.txt`). The debt video was rendered BEFORE that anchors5 /
make7 fix (16:00); the fix touches only sheet building and its QA classification, not the picture or sound. Bridge and Ben ran on the
current source.

## Test voices vs approved narration
- **Approved narration**: exactly one, the debt story's Tagalog narration (Noa, V5.7), `out\v57-escape-debt-tl-tl-20261130-103720\narration.wav`,
  sha256 `b5bd946b01556dcd819f03972a5cdfb7494b05532f3bfce25a9ca3ac9e65a29b`, registered in `v58-phase7\approvals\voices.json`.
- **Test voices**: the English bridge story uses the V5.4 English voice (not Noa); the Ben story uses the local ZONOS3 Tagalog test voice
  (not Noa). Their files are named `TEST-VOICE-...` and marked `publishable: false`. They exist only to show the pipeline generalizes.
- **No voice generation in production**: the launcher never generates or substitutes a voice; a missing / unapproved WAV stops with exit 6.
  The ZONOS3 script is a manual, test-only step (Tagalog); no English voice generator is integrated.

## Warnings (from the QA reports)
- Office / health-center beats are staged in the V5.4 office layout, not 4E-enriched (bridge 3 beats, Ben 4 beats); the office shows its
  own "PUBLIC SERVICE OFFICE" sign.
- Debt V58C-20: the outer frame of the budget board crosses the title-safe area (text itself readable).
- AAC clipping is advisory: the V5.4 English WAV itself has 41 full-scale samples (encodes 22 / 11); debt and Ben 0.
- Unsupported actions reported, not drawn: drawer / cabinet, phone call, eating, weather, crowd (bridge); waking / bed (Ben).

## Known planner errors (recorded, not fixed)
- Fresh unseen stories (`v58-phase7\stories\unseen\`, plans frozen in `out\v58-phase7-semantic-1796282298934`): "On the way home" -> fallback
  beat; "she laughs" given to Leo (wrong agent); mangoes have no prop; Tagalog "pumupunta" not read as travel; school -> office stand-in.
- Held-out evaluation (13 scripts): rule-backed coverage only 0.686, 33 / 102 fallback beats, 62 uncertain; abstract / essay narration is
  mostly fallback setting beats. The Phase 7 rule change altered 1 of 102 held-out beats (unpaid-fee #5, disclosed).
- Partner choice can carry a cast member who is not named; low-confidence readings (0.38-0.47) are listed for human review in each run.

## Known limitations
- **V58B-04** (debt work beat "nagtatrabaho"): picture 5 frames (-167 ms; -173 ms by word time) early - a reported exception; any later
  cut makes V58B-05 late or snaps the block. Needs explicit acceptance.
- **Lip sync is approximate**: letter visemes on refined word windows (mouth-vs-voice agreement ~83% on the debt story); never exact.
- **Narrator inset only**: Noa is a small round inset (about 94% of frames on the debt story), not inside the scene; gaze is not directed;
  Noa is left out of shots where the inset would cover a key object.
- Full HD = the 540x960 composition at scale 2 (sharper, same layout, no new detail). No depth of field, SSAO, motion blur, slow motion,
  bloom or 3D rig; characters are flat billboards in one depth plane; child / adult hand-overs have a narrow spacing window; short
  stamp / write beats have no ink.
- Foley is locally synthesized and simple; no music.
- Process-tree cleanup / resume tested on this machine (one hard kill + a unit test); a power loss mid-encode is covered only by stage hashing.
- Human review so far: the assistant inspected sampled frames, contact frames and anchor sheets only - **no motion playback, no listening**.

## Backup and manifest
- Source backup (project without `out\` and `node_modules`, before the release files were added): `D:\noa-animation-engine-28sec\noa-v58-release-backup-20261203\source` (2003 files, 340 MB).
  Earlier backups (`..\noa-v58-phase*-backup-*`) and all `out\` folders are kept.
- Manifest: `release-v58\MANIFEST-V58.json` (sha256 of every source file, dependencies with versions, local whisper model hash, approved
  assets, character profiles, release outputs). Check it any time (read-only):
  `node --no-warnings release-v58\manifest-v58.mjs`
