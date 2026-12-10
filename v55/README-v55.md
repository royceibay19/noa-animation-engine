# Noa V5.5 - natural locomotion and animal system

**Status: waiting for your visual approval.** New artwork (character turn views, all animals, food bowl) is DRAFT.
Nothing was published or pushed. V5.6 has not been started. Tagalog voice and full 3D characters stay paused.

## Review these (paths relative to `noa-v5-storyboard\`)
| what | file | length | render time / added RAM |
|---|---|---|---|
| Walking showcase: V5.4 (top) vs V5.5 (bottom), same path and camera, anatomical L/R markers, right / left / toward / away, run, tired, carry, camera changes, 0.5x slow motion, Noa | `out\v55-walkshow-20261130-044446\walkshow.mp4` (silent) | 48.7 s | 159 s / +0.9 GB |
| Animal lineups, actions of all 10 species, pet / feed / rescue-carry / follow | `out\v55-animals-20261130-045553\animals.mp4` (silent) | 137.5 s | 447 s / +2.5 GB |
| Fictional story "lost puppy" (draft turn art; fresh voice, approved settings; TEST-ONLY script approval) | `out\v55-lost-puppy-en-20261130-050916\lost-puppy.mp4` | 30.5 s | 207 s total, render 102 s / +1.3 GB |
| No-animal regression "flood barrier" (approved narration bytes) | `out\v55-flood-barrier-en-20261130-043956\flood-barrier.mp4`, `compare-v54-top-v55-bottom.png`, `regression-vs-v54.json` | 37.7 s | 267 s total, render 138 s / +1.4 GB (V5.4: 255 s, 137 s, +1.6 GB) |

Other `out\v55-*` folders are earlier iterations or plan-only runs. They are kept, not deleted.

## Commands (run in `D:\noa-animation-engine-28sec\noa-v5-storyboard`)
```
.\make-video-v55.cmd                       menu: topic, language, scripts, animal preview, approval, casting
.\make-video-v55.cmd --topic="..." --lang=en --script-en=a.txt --approve [options]
node v55\verify55.mjs                      all suites, type checks, baseline + backup hashes, V4 state
node v55\tools\walkshow.mjs                walking showcase
node v55\tools\animalshow.mjs              animal showcase
node v55\tools\diag-gait55.ts              V5.4 vs V5.5 gait numbers
node v55\tools\regression.mjs <v54 run> <v55 run>
node v55\tools\fork55.mjs                  regenerate the V5.5 forks
node v55\audio\animals-synth.mjs           regenerate the animal sounds
```
Options added in V5.5 (all V5.4 options still work):
| option | effect |
|---|---|
| `--animals=auto\|off` | default auto |
| `--animal-design=dog1=dog-black,...` | change a look; a design of another species is refused |
| `--animal-remove=dog1` | hide one animal |
| `--wildlife` | background birds / hens, outdoor families only (default off) |
| `--turn-art=draft` | use the DRAFT turn artwork (default: approved front-only drawings) |
| `--plan-only` | preview the animal plan and storyboard without rendering (still generates the voice unless `--voice-from-en`) |

The animal preview lists what will be shown, every verb and its action, every mention that is **not** shown and
why, and everything unsupported.

## Walking diagnosis (reproduced on unchanged V5.4 code before changing anything)
| observation | measured on V5.4 | cause |
|---|---|---|
| Arms look wrong | both hands moved the same screen direction in every sampled moving frame of a walk; each arm moved against its own leg only about half the time | the two arm phases cancelled the side sign |
| Sliding toward / away from camera | planted feet slid in depth (about 2.7 m summed over one 3 m walk) | feet were planted in x only |
| Jerk at stops and turns | planted foot jumped (up to 20 px, 38 px on stop-start-turn) | the finishing step was eased for 12 frames, then snapped |
| Crab-like side walking | - | only front-view artwork exists, so sideways travel is a side-step |
| "Reversed left / right" | facing sign was correct (0 mismatched frames) and I found no camera mirroring in the renders | rig `L` / `R` meant **screen** sides of the front drawing: rig `L` is the character's **anatomical right** |

The last row is my best explanation of what you saw, not a proven one. If you saw a specific shot with swapped
sides, send me its time code.

V5.5 defines `ANATOMY = {L: 'right', R: 'left'}`; a back view shows the same hand on the other screen side.
Front-only details are never mirrored: in turn views they compress toward their own side and disappear from behind.

## What V5.5 locomotion does
Facing follows travel with a turn-rate limit and holds at stops. Feet are planted in world x and z. Legs use two
bones solved in 3D. Each arm swings opposite its own leg. Stride follows speed. Walk, run, tired walk, carry and
stop / start are supported. All of it is deterministic per frame.

Gait numbers (`v55\verify\gait-compare.json`; planted-foot motion in screen px per frame):
| path | V5.4 max / mean | V5.5 turn art max / mean |
|---|---|---|
| walk right | 19.6 / 0.23 | 0.01 / 0.001 |
| walk toward camera | 5.4 / 1.80 | 1.17 / 0.37 |
| walk diagonal | 5.1 / 1.66 | 2.59 / 0.76 |
| run right | 46.3 / 0.74 | 1.12 / 0.02 |
| stop-start-turn | 37.9 / 0.76 | 1.43 / 0.14 |

The tired walk reaches 5.7 px max (0.48 mean). It is above the 3 px limit the tests apply to the other paths and
has no slip test of its own. On depth paths, the foot nearer the camera is drawn up to 9 cm below the root's ground
line. That is the perspective projection of depth.

Bugs found in V5.5 itself while testing and rendering, now fixed and covered by tests unless noted:
- Restarting after a stop left a foot 0.45 m behind and dropped the hips by about 40 cm.
- "wagged ... and barked" performed only the first verb.
- Petting still held the person when feeding was due.
- The feeding bowl was in the person's hand from the start of the scene.
- The animal caption check used the wrong band (it now uses the real one, 0.63-0.79).
- A follow was claimed when the person never walked.

Framing fixes (checked by eye, not by a dedicated test): the plan's unused plate is removed when a bowl replaces
it; small-animal shots use a high angle; the camera centres between person and animal and aims low.

**Pre-existing set problem fixed in V5.5:** the `barangay_street` and `sari_sari_store` floors are raised 0.12 m,
but V5.4 stands actors at 0 m, sunk into them. V5.5 lifts actors, animals and floor-level props. V5.4 is unchanged.

## Animals
| species | registry IDs | actions besides idle / walk / look / rest / eat |
|---|---|---|
| dog | dog-brown, dog-black, dog-white | run, follow, carried*, sit, wag, sniff, bark, whimper, drink |
| puppy | puppy-brown, puppy-spotted | run, follow, carried, sit, wag, sniff, bark, whimper, drink |
| cat | cat-orange, cat-grey, cat-calico | run, follow, carried, sit, sniff, meow, purr, drink |
| chicken | hen-brown, hen-white | run, follow, carried, peck, cluck, flap |
| rooster | rooster-red | run, follow, carried, peck, crow, flap |
| small bird | maya-brown | peck, chirp, flap, fly, land |
| carabao | carabao-grey | run, follow, graze, moo, tail-swish |
| cow | cow-brown | run, follow, graze, moo, tail-swish |
| pig | pig-pink | run, follow, sniff, oink |
| goat | goat-white | run, follow, graze, bleat |

\* Carry only works for bodies up to 0.56 m long, so adult dogs are refused even though the action is listed.

Interactions: **pet** (hand within 12 cm of the head, tested on dog, cat, puppy), **feed** (bowl placed, animal
eats at it), **carry / rescue** (small animals; held until the scene ends, there is no put-down),
**follow** (only claimed when the plan really walks the person at least 0.3 m).

Story rules: only literal mentions appear. Negated, figurative, quoted, food, generic and hypothetical mentions do
not, and unknown species or actions are reported and never substituted. Farm animals and poultry are never placed
indoors; nothing is placed in the explainer space. Animal sounds play at reduced gain when they overlap narration.
Detection is rule-based and tested on a limited set of English sentences plus a few Tagalog words, so check the
preview for each script.

## Checks
`node v55\verify55.mjs` (final run): M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, V5.3 24,
V5.4 19, **V5.5 35**, all pass; type checks m3-m7 and v51-v55 pass; baseline 6650/6650 files unchanged; V5.4 backup
931/931; V4 at tag v4.2.1 (untracked: only your instruction .txt files). Result in `v55\verify\verify.json`.
Concurrency stays at 2; I ran no new concurrency benchmark. One production ran at a time.

Test changes during this work (V5.5 tests only; no earlier suite was edited):
- The animal slip test now uses an explicit planted flag and world position. The first version assumed a planted
  foot is drawn at height zero. Its slip limit went from 6% to 2%.
- The expected camera subject was updated when the framing method changed.

No-animal regression: narration bytes, shots, actor paths and actions, and horizontal prop positions are identical
to V5.4, with no animals and no QC warnings. The plan differs only in the cast note text (`Ate Joy` / `ate-joy`,
from how I typed `--cast`). Intended picture differences: V5.5 gait, and the raised floor in the night street scene.

## Known limitations
- **Front-only characters** (Noa, the V4 cast, and everyone without `--turn-art=draft`) still walk sideways facing
  the camera. The legs pass across each other and there is no true back view. Gait fixes apply; side views do not.
- **Draft animal art is simple.** Sit and rest poses can read as a crouch or a leap, necks look tube-like, and
  lineup labels and bodies overlap. Please judge this before any approval.
- **Lost-puppy story:** petting and feeding are visible. **"Bantay followed him" is not shown**, because the planner
  placed no walk; the run reports it. Following is visible only in the animal showcase. "Knocked on the door" is not
  animated either. No rescue is shown in this story.
- That video has 2 QC warnings: a P04->P05 jump cut and a note about the music start.
- **The V5.4 location picker has no "street" or "barangay" cue**, and "rice" selects the kitchen. My first draft was
  staged in a kitchen, so I reworded it ("door", "outside", "food"). I left the planner unchanged to keep existing
  scripts compatible.
- Story animals do not avoid all set geometry; low pieces can still hide part of a small animal.
- The animal slip, ground and caption checks cover these rigs and sets, not every possible staging.

## Not verified
- **No audio was listened to** (narration or animal sounds). Sync, silence and peak values are measurements.
- Visual checks used sampled frames and contact sheets. I did not watch any video in real time or inspect every
  frame, so judge smoothness of motion yourself.
- Script approval for the puppy story is marked test-only. I approved no artwork.

## Rollback
V5.5 added only `v55\`, `make-video-v55.cmd` and `out\v55-*`. Older versions run unchanged with their own
`make-video-v5*.cmd`. To remove V5.5, delete those (your decision; nothing is removed automatically).
Backup from before V5.5: `D:\noa-animation-engine-28sec\noa-v54-backup-20261130` (see its `RECOVERY.md`).
