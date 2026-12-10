# Noa V5.6 - visible cinematic narrator

**Status: waiting for your visual approval.** Nothing was published or pushed. V5.7 has not been started. Tagalog voice
and 3D character work stay paused. Your note on V5.5 ("satisfied with the videos, but Noa should be visible while
talking") is recorded as feedback on V5.5 - it is not treated as approval of the V5.5 DRAFT artwork (turn art,
animals) or of untested features.

## Review these (paths relative to `noa-v5-storyboard\`)
| what | file | length | total time / render / added RAM (V5.5 or V5.4 run of the same story) |
|---|---|---|---|
| Flood barrier (approved narration bytes, re-used) | `out\v56-flood-barrier-en-20261130-081107\flood-barrier.mp4`, `compare-v55-top-v56-bottom.png`, `regression-vs-v55.json` | 37.7 s | 372 s / 149 s / +1.6 GB (V5.5: 267 s / 138 s / +1.4 GB) |
| Lost puppy (narration of the V5.5 run re-used; DRAFT turn art as in V5.5; TEST-ONLY script approval) | `out\v56-lost-puppy-en-20261130-080608\lost-puppy.mp4` (+ same comparison files) | 30.5 s | 299 s / 101 s / +1.9 GB (V5.5: 207 s / 102 s / +1.3 GB) |
| Narrator showcase (labelled excerpts of the three V5.6 renders: wide, medium, close, hand-over shot, walking, animal, camera cut, CTA) | `out\v56-showcase-20261130-082415\narrator-showcase.mp4`, `SEGMENTS.md` | 27.2 s | 5 s (cut from the renders, no new rendering) |
| Short cup (V5.4 story, V5.4 narration re-used; used for the hand-over / close cases) | `out\v56-short-cup-en-20261130-081719\short-cup.mp4` (+ `compare-v55-top-v56-bottom.png` = V5.4 top) | 34.8 s | 357 s / 152 s / +1.6 GB (V5.4: 254 s / 142 s / +1.65 GB) |

Every run folder has `narrator.json` (plan per shot), `narrator-qc.json` (coverage, lip sync, pixel samples, all
findings) and `story-final.json` (the story exactly as rendered). Machine: Ryzen 5 5500, 12 threads, 15.9 GB RAM;
concurrency 2; one production at a time. The extra ~90 s per run is the narrator QC (geometric check of every
narrated frame + 24-27 sampled frames rendered twice) and the jump-cut / repetition re-plans.

Earlier iterations kept (not deleted): `out\v56-lost-puppy-en-20261130-072826 / -073451 / -074023 / -074531 / -075053`,
`out\v56-flood-barrier-en-20261130-075619`, `out\v56-showcase-20261130-082340` (label strip covered the CTA).

## Commands (run in `D:\noa-animation-engine-28sec\noa-v5-storyboard`)
```
.\make-video-v56.cmd                       menu (same as V5.5)
.\make-video-v56.cmd --topic="..." --lang=en --script-en=a.txt --approve [all V5.5 options]
.\make-video-v56.cmd ... --approved=<existing approval.json> --voice-from-en=<earlier run> --no-history     (re-use approval + narration)
node v56\verify56.mjs                      all suites, type checks, baseline + backup hashes, V4 state
node v56\tools\showcase56.mjs <v56 run> [...]          narrator showcase from finished renders
node v56\tools\compare56.mjs <v55 run> <v56 run>       regression vs an earlier version
node v56\tools\diag-narrate.mjs <run>                  narrator plan of an earlier story.json, no rendering
node v56\tools\fork56.mjs                  regenerate the V5.6 forks from the unchanged V5.5 files
```
The exact commands of the review runs:
```
.\make-video-v56.cmd --topic="Flood barrier" --lang=en --script-en=v53\input\flood-barrier.en.txt --approved=v53\approvals\flood-barrier-20261129-094740.json --cast="clerk=ate-joy" --voice-from-en=out\v55-flood-barrier-en-20261130-043956 --no-history
.\make-video-v56.cmd --topic="lost puppy" --lang=en --script-en=v55\input\lost-puppy.en.txt --approved=v55\approvals\lost-puppy-20261130-035019.json --cast="lito=ben,neighbor=liza" --turn-art=draft --voice-from-en=out\v55-lost-puppy-en-20261130-050916 --no-history
.\make-video-v56.cmd --topic="short cup" --lang=en --script-en=v54\input\short-cup.en.txt --approved=v54\approvals\short-cup-20261129-175144.json --voice-from-en=out\v54-short-cup-en-20261129-191354 --no-history
node v56\tools\showcase56.mjs out\v56-flood-barrier-en-20261130-081107 out\v56-lost-puppy-en-20261130-080608 out\v56-short-cup-en-20261130-081719
```

## How Noa is shown (per shot, decided after the final QC camera is known)
1. **Noa is already the story actor** (explainer space, CTA): that actor speaks the narration (lip sync from the
   narration word timestamps). No second Noa is added.
2. **World-space narrator**: the approved Noa drawing stands in the set, beside or in front of the action (never
   stacked with a story character), standing still in that shot. Candidate spots are tested on every 3rd frame of the
   shot with the real camera, including moves and caption punch zooms. A spot must keep his head fully in frame, his
   face readable (radius >= 0.042 of the screen height) and clear of captions / banner / CTA. He may not stand on
   anyone, inside furniture or set geometry, or behind a wall. He may not cover a face, prop, animal or the camera
   subject. The best spot is then run through the full V5.5 framing QC on every frame of the shot; it is accepted
   only if it adds no problem the shot did not already have. Hiding a background person's face is a soft rule: such
   spots are used only when no clean spot exists.
3. **Camera room** (MS / WS / LS only): if the QC camera leaves no spot, a slight widening is tried (pull back x1.15 or
   x1.3, truck 0.12 screen). The widened shot alone must also add no QC problem. Every widening is recorded in the
   shot's framing note ("V5.6 narrator room").
4. **Fallback inset**: close shots (CU / ECU / INSERT) keep their framing. Any shot with no safe spot gets a small
   round inset (276 px, top right or another free corner, never under captions, banner or CTA) for that shot only.

Performance: blinks, breathing and idle hand drift come from the existing performer, and lip sync uses the narration
word timestamps. The expression follows the beat (hopeful, sad, curious, determined, neutral). He looks at a real
action while it happens (not at the same actor in consecutive shots) and otherwise faces the audience. There is at
most one gesture per shot: a short point at a character introduced in that shot, or a shrug at the end of a question.
The same gesture is never used in two consecutive narrator shots. He never walks, so there is no foot sliding.
Supporting actors never get the narration words, and the planner has no dialogue lines, so all speech is attributed
to Noa. He is hidden in the hook teaser, the rewind and the end card, where no narration plays.

Also new in V5.6 (found while testing; both keep or improve cinematic variety and never change story actions):
- **Jump-cut variety (step 6a)**: a jump cut found by the continuity QC is re-planned. The search tries the second shot
  one size tighter or wider, then the first shot, then a high angle. A change is kept only if the jump cut is gone and
  no other QC warning or error appears. Lost puppy: P04 MS -> WS (V5.5 had this jump cut as a warning).
- **Repetition variants also inside a video**: V5.5 re-planned only shots that looked like ANOTHER video's shot. V5.6
  also re-plans a shot that looks like an earlier shot of the same video, through the same full QC.

## Results (final runs)
| story | narrated frames visible | world / Noa as actor / inset | pixel samples | lip sync | narrator QC warnings | all QC warnings / errors |
|---|---|---|---|---|---|---|
| flood barrier | 1030 / 1030 (100%) | 570 / 62 / 398 | 27 / 27 visible (face region changed: min 90%) | 0 / 707 frames off | 0 | 0 / 0 (V5.5: 0 / 0) |
| lost puppy | 820 / 820 (100%) | 531 / 132 / 157 | 24 / 24 (min 91%) | 0 / 555 | 0 | 0 / 0 (V5.5: 2 warnings - jump cut, music start) |
| short cup | 949 / 949 (100%) | 426 / 76 / 447 | 24 / 24 (min 98%) | 0 / 616 | 0 | 0 / 0 (V5.4: 0 / 0) |

Narrator modes per shot:
- flood barrier: P01 world [narrator room x1.15 + truck], P02 inset (MCU), P03 world [x1.15 + truck], P04 inset (the counter hides his mouth everywhere), P05 world [x1.3 + truck], P06 world [x1.15 + truck], P07 world, P08 world [x1.15 + truck], P09 inset (MCU), P10 actor (CTA)
- lost puppy: P01 actor, P02 world, P03 inset (MCU), P04 world (shot now WS: jump-cut fix), P05 world [x1.3], P06 world, P07 world [x1.3], P08 world (repetition variant WS -> MS, x1.3), P09 inset (MCU), P10 actor
- short cup: P01 world [x1.15], P02 inset, P03 world, P04 world, P05 inset, P06 inset (wide market shot, no head-in-frame spot), P07 world, P08 inset, P09 actor (CU)

Regression vs V5.5 (`regression-vs-v55.json`): narration bytes identical; shots, timing, story actions, every story
actor's path / actions / expressions and the puppy identical. Differences that are intended:
- the narrator (actors `narr-<shot>` and the inset)
- the camera widenings listed above
- lost puppy P04 size (jump-cut fix) and the repetition variants (lost puppy P01, P08, P10; flood barrier P10)
- the hook template: the shared hook history has grown since the V5.5 runs; flood barrier `question_card` -> `flashforward`, lost puppy `question_card` -> `character_intro`. Re-runs used `--no-history`, so the history did not change.

## Checks
New V5.6 checks (`v56\narrator\qc56.ts`, `pixels56.mjs`), all part of the production run:
- **narrator-visible**: every narrated frame (first word to narration end) has a readable Noa: eyes and mouth on screen, radius >= 0.042, not hidden / cut / under text.
- **narrator-readable**: face size, face angle, hidden by furniture / set / people, under captions, banner or CTA; for the inset, its corner vs the text zones.
- **narrator-occlusion**: any framing problem that exists only with the narrator present (for example a story face, prop or animal hidden by him), from the full V5.5 framing QC run with and without him on every narrated frame.
- **duplicate-noa**: more than one Noa visible in a frame (error).
- **speaker-attribution**: narration words on any non-Noa actor, or a supporting actor's mouth moving (error).
- **lip-sync timing**: mouth open inside words and closed in pauses (> 3% of checked frames off = warning).
- **narrator-feet**: narrator root moving while he stands.
- **narrator-gesture**: the same gesture in consecutive shots.
- **narrator-pixels**: sampled frames of the REAL composition (captions, CTA and inset included) rendered with and without the narrator; at least 35% of his face region must change.

`node v56\verify56.mjs` (final run, 339 s): M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, V5.3 24, V5.4 19,
V5.5 35, **V5.6 14**, all pass; type checks m3-m7 and v51-v56 pass; baseline **9876/9876** files unchanged (whole project
incl. V4-V5.5 code, outputs, histories, approvals, characters; V4 voice files; every earlier backup / freeze); V5.5
backup 1161/1161; V4 at tag v4.2.1 (untracked: only your instruction .txt files). Result in `v56\verify\verify.json`.

V5.6 tests (`v56\tests\v56.test.ts`, 14): 100% coverage and a clean narrator QC on three real stories, plus:
- wide / medium shots get a world narrator
- close shots keep their framing
- two-person hand-over shot
- walking (actor walks, narrator fixed)
- animal (puppy uncovered)
- camera transitions (both sides of every cut, camera moves frame by frame)
- CTA (Noa is the actor, no second Noa, no inset)
- speaker attribution and lip sync (mouth open in a word, closed in a pause)
- story actors unchanged and `stripNarrator`
- inset vs text bands and its size
- the pixel visibility measure

## Known limitations
- **Inset share is high in close-ups and tight sets.** About 39% of flood barrier's and 47% of short cup's narrated
  frames use the inset (all MCU shots, the office counter, a crowded market wide shot). Portrait close shots have no
  room for a second figure without covering the speaker.
- **Camera widening** changes the V5.5 framing of up to 5 shots per story (listed above), by at most x1.3 plus a 0.12
  screen truck. Each changed shot passed the full QC.
- **Scale**: Noa is an adult-size drawing, so in the lost puppy shots he looks large next to the child actor when he
  stands closer to the camera. In some shots his hair tufts reach the top edge (head fully in frame).
- **Placement**: in flood barrier P01 he stands close behind Maria's shoulder (no face is covered, but it is close).
  He partly hides a background person only where no clean spot exists; none in the final runs.
- **The world narrator always faces the camera** (front-only approved drawing); the "look" is a head turn plus gaze.
- **Gestures are deliberately sparse.** Few shots qualify for a point or shrug, so most narrator shots have only
  expressions and looks.
- **Inset artwork**: it is a new frame (cream disc, white ring) around the approved drawing. Please judge it - it is
  not an approved design.
- The pixel check samples 3 frames per shot; the geometric check covers every narrated frame.
- Lip sync is the existing viseme model driven by Whisper word timestamps. The timing check compares the mouth state
  with the same timestamps, so it proves the wiring and timing, not phoneme accuracy.

## Not verified (needs your eyes and ears)
- **No audio was listened to.** Narration bytes are identical to the approved V5.5 / V5.4 runs. Sync 0 ms, silences
  and peak are measurements.
- **Motion was not watched in real time.** I checked contact sheets, the comparison strips and a few full-resolution
  frames, so please judge lip sync, gaze, gestures and the inset animation by playback.
- The lost puppy uses the DRAFT turn artwork and a TEST-ONLY script approval, as V5.5 did; nothing was approved by me.

## Rollback
V5.6 added only `v56\`, `make-video-v56.cmd` and `out\v56-*`. No existing file was modified (verified by the baseline
hashes). Older versions run unchanged with their own `make-video-v5*.cmd`. To remove V5.6, delete those three (your
decision; nothing is removed automatically). Backup made before V5.6:
`D:\noa-animation-engine-28sec\noa-v55-backup-20261130` (1,161 files, see its `RECOVERY.md`; verified identical to the
live tree when made).
