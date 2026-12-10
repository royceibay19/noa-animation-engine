# zero-corruption

Narration timing: **narration** (22.90 s, 687 frames @30) · script/transcript match 100.0%

## Script analysis

| # | Sentence | Claim hint | Qualifier | Negations |
|---|---|---|---|---|
| 0 | Imagine waking up tomorrow in a world without corruption. | hypothetical |  | absence-of-bad: without [corruption] |
| 1 | Money meant for hospitals actually reaches hospitals. | hypothetical? |  |  |
| 2 | Flood control projects are built. | hypothetical? |  |  |
| 3 | Children have better classrooms. | hypothetical? |  |  |
| 4 | Families receive the help they deserve. | hypothetical? |  |  |
| 5 | Imagine succeeding because of your abilities, not because of who you know. | hypothetical |  | negation: not [because of your abilities] |
| 6 | It wouldn't solve every problem, but it could give millions of people a fairer chance. | hypothetical |  | absence-of-bad: wouldn't [solve every problem] |
| 7 | Maybe the greatest thing corruption steals isn't money. | statement |  | deficit: steals [isnt money]; negation: isn't [money] |
| 8 | It's the future we could have had. | hypothetical |  |  |

## V5 shot plan — Noa opens the curtains on an imagined corruption-free town, walks through it, then wakes to the real rainy street.

Cast: noa=noa, worker=alex, nurse=mia, student=emma (stand-in), parent=james, candidate=sam, insider=alex

| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |
|---|---|---|---|---|---|---|---|
| Z01 🎣 | 0:00.0–0:01.7 (1.7s) | hook | bedroom/default · day · clear | MS eye push-in → noa | noa open-curtains curtains | hypothetical/positive | sfx_curtain, music_bed |
| Z02 | 0:01.7–0:03.2 (1.5s) | setup | street_world/community_road · day · clear | EWS high reveal → street | noa look; noa walk | hypothetical/positive | amb_day_street |
| Z03 | 0:03.2–0:04.2 (0.9s) | evidence | street_world/hospital_delivery · day · clear | WS eye track → worker | worker carry box | hypothetical/positive | sfx_van_reverse |
| Z04 | 0:04.2–0:06.1 (2.0s) | evidence | hospital_ward/supply_room · day · clear | MCU eye static → shelf | nurse place-object box | hypothetical/positive |  |
| Z05 | 0:06.1–0:07.7 (1.6s) | evidence | street_world/river_construction · day · clear | WS low orbit → barrier | worker build | hypothetical/positive | sfx_construction |
| Z06 | 0:07.7–0:09.3 (1.6s) | evidence | classroom/default · day · clear | MS high push-in → student | student open-book book | hypothetical/positive | sfx_page_turn |
| Z07 | 0:09.3–0:11.1 (1.8s) | evidence | street_world/aid_station · day · clear | MS eye static → box | worker hand-over box → parent | hypothetical/positive |  |
| Z08 | 0:11.1–0:13.2 (2.0s) | turn | interview_room/panel_table · day · clear | MS eye track → candidate | candidate write whiteboard | hypothetical/positive | sfx_marker |
| Z09 | 0:13.2–0:14.5 (1.3s) | turn | interview_room/panel_table · day · clear | INSERT high static → calling_card | insider offer calling_card; insider shrug | hypothetical/contrast |  |
| Z10 | 0:14.5–0:15.9 (1.4s) | reflection | street_world/community_road · day · clear | MS low track → noa | noa walk | hypothetical/contrast | sfx_splash_small |
| Z11 | 0:15.9–0:18.7 (2.8s) | reflection | street_world/community_road · day · clear | EWS high crane → crowd | noa look-up | hypothetical/positive | music_bed |
| Z12 | 0:18.7–0:21.3 (2.6s) | turn | bedroom/default · dusk · rain | MS eye pull-out → noa | noa wake-up; noa look | opinion/contrast | thunder, rain |
| Z13 | 0:21.3–0:22.9 (1.6s) | resolution | bedroom/default · dusk · rain | CU eye push-in → window_reflection | noa touch-glass | hypothetical/negative | rain |

Hook: Curtains swing open and light floods in within the first half-second — A big lighting change is an instant visual promise of a different world

## Validation: PASS · 0 error(s), 0 warning(s) · renderable with V4 assets today: NO

- ℹ️ Role "student" uses stand-in design "emma" - needs your approval.

## Unsupported by V4 (must be built or approved)

- **prop**: `curtains` — shots Z01, Z12
- **action**: `open-curtains` — shots Z01
- **sound**: `sfx_curtain` — shots Z01 — sfx
- **overlay**: `label` — shots Z01
- **location-upgrade**: `street_world (blockout)` — shots Z02, Z03, Z05, Z07, Z10, Z11 — exists in V4 only as blockout
- **action**: `look` — shots Z02, Z12
- **sound**: `amb_day_street` — shots Z02 — ambience
- **action-upgrade**: `carry (blockout)` — shots Z03 — exists but would read as a frozen/box pose
- **sound**: `sfx_van_reverse` — shots Z03 — sfx
- **location**: `hospital_ward` — shots Z04 — Hospital supply room with shelves
- **action**: `place-object` — shots Z04
- **action-upgrade**: `build (blockout)` — shots Z05 — exists but would read as a frozen/box pose
- **sound**: `sfx_construction` — shots Z05 — sfx
- **action**: `open-book` — shots Z06
- **sound**: `sfx_page_turn` — shots Z06 — sfx
- **holdable-prop**: `box` — shots Z07 — V4 can only hold wallet, bag, phone, money
- **action-upgrade**: `hand-over (blockout)` — shots Z07 — exists but would read as a frozen/box pose
- **location**: `interview_room` — shots Z08, Z09 — Small hiring room: panel table, whiteboard, door
- **prop**: `whiteboard` — shots Z08
- **action**: `write` — shots Z08
- **sound**: `sfx_marker` — shots Z08 — sfx
- **prop**: `calling_card` — shots Z09
- **action**: `offer` — shots Z09
- **action**: `shrug` — shots Z09
- **prop**: `puddle` — shots Z10
- **sound**: `sfx_splash_small` — shots Z10 — sfx
- **action-upgrade**: `look-up (static-pose)` — shots Z11 — exists but would read as a frozen/box pose
- **camera-move**: `crane` — shots Z11
- **action**: `wake-up` — shots Z12
- **prop**: `window_reflection` — shots Z13
- **action**: `touch-glass` — shots Z13

## Repetition metrics: V5 plan vs V4 output

| Metric | V5 plan | V4 |
|---|---|---|
| Shots | 13 | 7 |
| Avg shot length (s) | 1.76 | 3.27 |
| Longest shot (s) | 2.82 | 4.27 |
| Distinct locations | 5 | 1 |
| Max share of one location | 0.44 | 1 |
| Longest same-location run | 2 | 7 |
| Distinct shot sizes | 6 | 1 |
| Distinct angles | 3 | 1 |
| Distinct camera moves | 7 | 2 |
| Distinct poses/actions | 12 | 2 |
| Static-camera share | 0.23 | 0.29 |
| Idle-only share | 0 | 0.29 |
| Mean consecutive visual similarity | 0.23 | 0.87 |
| Near-duplicate pairs (≥0.85, window 4) | 0 | 10 |
| Same image, different meaning | 0 | 0 |
| Intentional callbacks | 0 | 0 |
| Opening hook check | — | fail |

### What V4 actually produced for this narration

| Scene | Time | V4 location | Camera | Motion | Caption (transcript) |
|---|---|---|---|---|---|
| V4-1 | 0:00.0–0:03.2 | street_world/community_road | WS static | idle | Imagine waking up tomorrow in a world without corruption. |
| V4-2 | 0:03.2–0:06.1 | street_world/hospital_delivery | WS track | walk | Money meant for hospitals actually reaches hospitals. |
| V4-3 | 0:06.1–0:09.3 | street_world/school_delivery | WS track | walk | Flood control projects are built. Children have better classrooms. |
| V4-4 | 0:09.3–0:11.1 | street_world/aid_station | WS track | walk | Families receive the help they deserve. |
| V4-5 | 0:11.1–0:14.5 | street_world/aid_station | WS track | walk | Imagine succeeding because of your abilities, not because of who you know. |
| V4-6 | 0:14.5–0:18.7 | street_world/community_road | WS track | walk | It wouldn't solve every problem, but it could give millions of people a fairer chance. |
| V4-7 | 0:18.7–0:22.9 | street_world/community_road | WS static | idle | Maybe the greatest thing corruption steals isn't money, it's the future we could have had. |

V4 problems detected:

- V4-1: opening shot is WS / idle with no visual event (weak hook)