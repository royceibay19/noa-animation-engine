# lonely

Narration timing: **narration** (18.74 s, 563 frames @30) · script/transcript match 100.0%

## Script analysis

| # | Sentence | Claim hint | Qualifier | Negations |
|---|---|---|---|---|
| 0 | Have you ever felt lonely, even when surrounded by people? | question |  |  |
| 1 | Sometimes, we hide our feelings because we're afraid of being misunderstood. | statement |  |  |
| 2 | We smile, pretend everything is fine, and quietly carry our worries. | statement |  |  |
| 3 | But meaningful connections begin when we allow ourselves to be honest. | statement |  |  |
| 4 | You don't have to pretend all the time. | statement |  | negation: don't [have to pretend all the] |
| 5 | Sometimes, one genuine conversation can make a difference. | statement |  |  |

## V5 shot plan — Noa feels alone at a crowded party, deletes an honest text, smiles through the photo - then finally sends it.

Cast: noa=noa, friend=mia, guest=alex

| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |
|---|---|---|---|---|---|---|---|
| L01 🎣 | 0:00.0–0:01.3 (1.3s) | hook | apartment/default · night · clear | MS eye push-in → noa | guest pop-confetti party_popper; noa shock | question/question | sfx_popper, amb_party |
| L02 | 0:01.3–0:02.9 (1.6s) | setup | apartment/default · night · clear | CU eye push-in → noa | noa look; noa slump | question/question | amb_party |
| L03 | 0:02.9–0:04.3 (1.4s) | setup | apartment/default · night · clear | INSERT high static → phone | noa use-phone phone | statement/negative | sfx_typing |
| L04 | 0:04.3–0:06.5 (2.2s) | explain | apartment/default · night · clear | MS ots static → friend | friend laugh; noa turn | statement/negative | amb_party |
| L05 | 0:06.5–0:08.4 (1.9s) | explain | apartment/default · night · clear | WS eye static → group | noa smile; friend pose | statement/contrast | sfx_camera_shutter |
| L06 | 0:08.4–0:10.1 (1.7s) | consequence | city_sidewalk/night_walk · night · clear | WS high track → noa | noa walk | statement/negative | amb_night_city |
| L07 | 0:10.1–0:13.6 (3.5s) | turn | bedroom/default · night · clear | MCU high push-in → noa | noa use-phone phone | opinion/positive | sfx_send |
| L08 | 0:13.6–0:15.5 (1.9s) | reflection | bedroom/default · night · clear | CU eye static → noa | noa remove-mask smile_mask | opinion/positive |  |
| L09 | 0:15.5–0:17.5 (2.0s) | resolution | park/default · day · clear | MS eye orbit → bench | noa talk; friend comfort | opinion/positive | amb_park_morning, music_bed |
| L10 | 0:17.5–0:18.7 (1.3s) | resolution | park/default · day · clear | EWS high pull-out → bench | noa laugh | opinion/positive | music_bed |

Hook: Confetti explodes on frame one; Noa is the only one not cheering — Loud colourful motion makes the isolation readable instantly

## Validation: PASS · 0 error(s), 0 warning(s) · renderable with V4 assets today: NO


## Unsupported by V4 (must be built or approved)

- **prop**: `party_popper` — shots L01
- **action**: `pop-confetti` — shots L01
- **action-upgrade**: `shock (static-pose)` — shots L01 — exists but would read as a frozen/box pose
- **sound**: `sfx_popper` — shots L01 — sfx
- **sound**: `amb_party` — shots L01, L02, L04 — ambience
- **action**: `look` — shots L02
- **action-upgrade**: `slump (static-pose)` — shots L02 — exists but would read as a frozen/box pose
- **action**: `use-phone` — shots L03, L07
- **sound**: `sfx_typing` — shots L03 — sfx
- **action**: `laugh` — shots L04, L10
- **camera-angle**: `ots` — shots L04
- **action**: `smile` — shots L05
- **action**: `pose` — shots L05
- **sound**: `sfx_camera_shutter` — shots L05 — sfx
- **location**: `city_sidewalk` — shots L06 — Quiet sidewalk at night under streetlights
- **sound**: `amb_night_city` — shots L06 — ambience
- **sound**: `sfx_send` — shots L07 — sfx
- **prop**: `smile_mask` — shots L08
- **action**: `remove-mask` — shots L08
- **location-upgrade**: `park (placeholder)` — shots L09, L10 — exists in V4 only as placeholder
- **action**: `comfort` — shots L09
- **sound**: `amb_park_morning` — shots L09 — ambience

## Repetition metrics: V5 plan vs V4 output

| Metric | V5 plan | V4 |
|---|---|---|
| Shots | 10 | 6 |
| Avg shot length (s) | 1.87 | 3.13 |
| Longest shot (s) | 3.48 | 3.63 |
| Distinct locations | 4 | 3 |
| Max share of one location | 0.45 | 0.65 |
| Longest same-location run | 5 | 4 |
| Distinct shot sizes | 6 | 2 |
| Distinct angles | 3 | 1 |
| Distinct camera moves | 5 | 1 |
| Distinct poses/actions | 8 | 3 |
| Static-camera share | 0.4 | 0 |
| Idle-only share | 0 | 0.67 |
| Mean consecutive visual similarity | 0.41 | 0.83 |
| Near-duplicate pairs (≥0.85, window 4) | 0 | 6 |
| Same image, different meaning | 0 | 0 |
| Intentional callbacks | 0 | 0 |
| Opening hook check | — | pass |

### What V4 actually produced for this narration

| Scene | Time | V4 location | Camera | Motion | Caption (transcript) |
|---|---|---|---|---|---|
| V4-1 | 0:00.0–0:02.9 | bedroom/default | WS push-in | slump | Have you ever felt lonely, even when surrounded by people? |
| V4-2 | 0:02.9–0:06.5 | mind_space/default | MS push-in | shock | Sometimes we hide our feelings because we're afraid of being misunderstood. |
| V4-3 | 0:06.5–0:10.1 | living_room/default | MS push-in | idle | We smile, pretend everything is fine, and quietly carry our worries. |
| V4-4 | 0:10.1–0:13.6 | living_room/default | MS push-in | idle | But meaningful connections begin when we allow ourselves to be honest. |
| V4-5 | 0:13.6–0:15.5 | living_room/default | MS push-in | idle | You don't have to pretend all the time. |
| V4-6 | 0:15.5–0:18.8 | living_room/default | MS push-in | idle | Sometimes, one genuine conversation can make a difference. |

V4 problems detected:

- 4/6 scenes fell through to the living-room default (no keyword matched): V4-3, V4-4, V4-5, V4-6