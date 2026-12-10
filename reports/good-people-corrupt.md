# good-people-corrupt

Narration timing: **narration** (40.04 s, 1202 frames @30) · script/transcript match 98.1%

Transcript differs from script (script -> heard): `1 -> on`, `at -> it`

**Unscripted speech in narration** 29.08–33.80 s: "normal the real danger isnt losing your honesty overnight its losing it so slowly"

## Script analysis

| # | Sentence | Claim hint | Qualifier | Negations |
|---|---|---|---|---|
| 0 | Nobody wakes up one morning and decides to become corrupt. | statement |  | negation: Nobody [wakes up one morning] |
| 1 | Meet Sam. | fiction |  |  |
| 2 | He started his government job with one goal: to help people. | fiction |  |  |
| 3 | Then someone offered him an envelope full of money. | fiction |  |  |
| 4 | He refused at first. | fiction |  |  |
| 5 | But when everyone around him said it was normal, he began to question himself. | fiction |  |  |
| 6 | Just this once, he thought. | fiction |  |  |
| 7 | One small compromise became another. | statement |  |  |
| 8 | Psychologists call this moral disengagement — finding excuses for behavior we know is wrong. | concept |  |  |
| 9 | Eventually, Sam stopped feeling guilty. | fiction |  | deficit: stopped [feeling guilty] |
| 10 | Corruption can begin when doing the wrong thing starts feeling normal. | statement |  |  |
| 11 | The real danger isn't losing your honesty overnight. | statement |  | negation: isn't [losing your honesty overnight]; deficit: losing [your honesty overnight] |
| 12 | It's losing it so slowly that you never notice. | statement |  | deficit: losing [it]; negation: never [so slowly that you notice] |

## V5 shot plan — Idealistic Sam's slow slide from refusing one envelope to handing them out, told in the same office until he no longer notices.

Cast: noa=noa, sam=sam, citizen=emma, contractor=alex, colleague=mia, newcomer=james

| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |
|---|---|---|---|---|---|---|---|
| G01 🎣 | 0:00.0–0:01.4 (1.4s) | hook | bedroom/default · day · clear | MS high push-in → sam | sam wake-up; sam stand-up | opinion/contrast | sfx_alarm |
| G02 | 0:01.4–0:03.1 (1.7s) | setup | bedroom/default · day · clear | MCU eye static → mirror | sam adjust-clothes | opinion/contrast |  |
| G03 | 0:03.1–0:04.0 (0.9s) | setup | gov_office/office_floor · day · clear | WS eye track → sam | sam walk | fiction/neutral | amb_office |
| G04 | 0:04.0–0:06.3 (2.3s) | setup | gov_office/office_floor · day · clear | MS eye static → counter | sam stamp permit_form | fiction/positive | sfx_stamp |
| G05 | 0:06.3–0:07.3 (1.0s) | setup | gov_office/office_floor · day · clear | CU eye push-in → citizen | sam hand-over permit_form → citizen | fiction/positive |  |
| G06 | 0:07.3–0:09.5 (2.2s) | turn | gov_office/office_floor · day · clear | INSERT high push-in → envelope | contractor offer envelope → sam | fiction/negative | sfx_paper |
| G07 | 0:09.5–0:11.0 (1.5s) | turn | gov_office/office_floor · day · clear | MCU low static → sam | sam refuse envelope; sam push | fiction/positive |  |
| G08 | 0:11.0–0:13.1 (2.1s) | consequence | gov_office/office_floor · day · clear | WS eye orbit → office | colleague shrug; contractor place-object envelope | fiction/negative | sfx_office_laughter |
| G09 | 0:13.1–0:14.8 (1.7s) | consequence | gov_office/office_floor · dusk · clear | CU eye push-in → sam | sam inspect envelope | fiction/negative | sfx_clock_tick |
| G10 | 0:14.8–0:16.4 (1.5s) | turn | gov_office/office_floor · dusk · clear | INSERT high static → hand | sam pick-up envelope | fiction/negative | sfx_heartbeat |
| G11 | 0:16.4–0:18.6 (2.2s) | consequence | gov_office/office_floor · day · clear | INSERT high static → drawer | sam open-drawer | fiction/negative | sfx_drawer |
| G12 | 0:18.6–0:21.0 (2.4s) | explain | mind_space/default · day · clear | MS eye pull-out → noa | noa talk; noa point | concept/neutral | sfx_whoosh |
| G13 | 0:21.0–0:23.8 (2.8s) | explain | mind_space/default · day · clear | MCU eye static → excuse_cards | noa flip-cards excuse_cards | concept/neutral | sfx_card_flip |
| G14 | 0:23.8–0:26.5 (2.7s) | consequence | gov_office/office_floor · day · clear | MS eye track → sam | sam pocket envelope; sam talk | fiction/negative | amb_office |
| G15 | 0:26.5–0:28.4 (2.0s) | turn | gov_office/office_floor · day · clear | INSERT high pull-out → envelope | sam offer envelope → newcomer | statement/negative | sfx_paper |
| G16 | 0:28.4–0:34.5 (6.0s) | reflection | gov_office/office_floor · day · clear | EWS high crane → office | colleague hand-over; newcomer pocket envelope | statement/negative | amb_office, music_bed |
| G17 | 0:34.5–0:37.3 (2.9s) | reflection | mind_space/default · day · clear | MS low orbit → hourglass | noa inspect hourglass | opinion/contrast | sfx_sand |
| G18 | 0:37.3–0:40.0 (2.7s) | resolution | bedroom/default · day · clear | MCU eye static → mirror | sam adjust-clothes | fiction/negative | music_bed |

Hook: Alarm clock rings and Sam leaps up in the first second — Instant motion and sound; the innocence sets up the twist

## Validation: PASS · 0 error(s), 3 warning(s) · renderable with V4 assets today: NO

- ⚠️ [narration-extra-speech] Narration contains unscripted speech 29.08-33.80s: "normal the real danger isnt losing your honesty overnight its losing it so slowly" (voice repetition or transcription hallucination - listen before reuse).
- ⚠️ [long] G16: shot lasts 6.04s (> 4.5s) - consider a cut or camera move
- ⚠️ [location-share] one location fills 65% of the runtime

## Unsupported by V4 (must be built or approved)

- **action**: `wake-up` — shots G01
- **action-upgrade**: `stand-up (static-pose)` — shots G01 — exists but would read as a frozen/box pose
- **sound**: `sfx_alarm` — shots G01 — sfx
- **prop**: `mirror` — shots G02, G18
- **action**: `adjust-clothes` — shots G02, G18
- **location**: `gov_office` — shots G03, G04, G05, G06, G07, G08, G09, G10, G11, G14, G15, G16 — Public permits office: front counter, rubber stamps, rows of desks with drawers
- **sound**: `amb_office` — shots G03, G14, G16 — ambience
- **overlay**: `label` — shots G03, G12
- **prop**: `permit_form` — shots G04, G05
- **action**: `stamp` — shots G04
- **sound**: `sfx_stamp` — shots G04 — sfx
- **action-upgrade**: `hand-over (blockout)` — shots G05, G16 — exists but would read as a frozen/box pose
- **prop**: `envelope` — shots G06, G07, G08, G09, G10, G11, G14, G15, G16
- **action**: `offer` — shots G06, G15
- **sound**: `sfx_paper` — shots G06, G15 — sfx
- **action**: `refuse` — shots G07
- **action-upgrade**: `push (static-pose)` — shots G07 — exists but would read as a frozen/box pose
- **action**: `shrug` — shots G08
- **action**: `place-object` — shots G08
- **sound**: `sfx_office_laughter` — shots G08 — sfx
- **action-upgrade**: `inspect (static-pose)` — shots G09, G17 — exists but would read as a frozen/box pose
- **sound**: `sfx_clock_tick` — shots G09 — sfx
- **action**: `pick-up` — shots G10
- **sound**: `sfx_heartbeat` — shots G10 — sfx
- **overlay**: `thought-bubble` — shots G10
- **action**: `open-drawer` — shots G11
- **sound**: `sfx_drawer` — shots G11 — sfx
- **location-upgrade**: `mind_space (placeholder)` — shots G12, G13, G17 — exists in V4 only as placeholder
- **action-upgrade**: `point (static-pose)` — shots G12 — exists but would read as a frozen/box pose
- **sound**: `sfx_whoosh` — shots G12 — sfx
- **prop**: `excuse_cards` — shots G13
- **action**: `flip-cards` — shots G13
- **sound**: `sfx_card_flip` — shots G13 — sfx
- **action**: `pocket` — shots G14, G16
- **camera-move**: `crane` — shots G16
- **prop**: `hourglass` — shots G17
- **sound**: `sfx_sand` — shots G17 — sfx

## Repetition metrics: V5 plan vs V4 output

| Metric | V5 plan | V4 |
|---|---|---|
| Shots | 18 | 12 |
| Avg shot length (s) | 2.22 | 3.34 |
| Longest shot (s) | 6.04 | 5.3 |
| Distinct locations | 3 | 2 |
| Max share of one location | 0.65 | 0.87 |
| Longest same-location run | 9 | 4 |
| Distinct shot sizes | 6 | 2 |
| Distinct angles | 3 | 1 |
| Distinct camera moves | 6 | 1 |
| Distinct poses/actions | 14 | 2 |
| Static-camera share | 0.39 | 0 |
| Idle-only share | 0 | 0.83 |
| Mean consecutive visual similarity | 0.35 | 0.86 |
| Near-duplicate pairs (≥0.85, window 4) | 0 | 21 |
| Same image, different meaning | 0 | 0 |
| Intentional callbacks | 0 | 0 |
| Opening hook check | — | fail |

### What V4 actually produced for this narration

| Scene | Time | V4 location | Camera | Motion | Caption (transcript) |
|---|---|---|---|---|---|
| V4-1 | 0:00.0–0:03.1 | living_room/default | WS push-in | idle | Nobody wakes up on morning and decides to become corrupt. |
| V4-2 | 0:03.1–0:07.3 | living_room/default | MS push-in | idle | Meet Sam. He started his government job with one goal, to help people. |
| V4-3 | 0:07.3–0:09.5 | desk_room/default | MS push-in | inspect | Then someone offered him an envelope full of money. |
| V4-4 | 0:09.5–0:14.8 | living_room/default | MS push-in | idle | He refused it first. But when everyone around him said it was normal, he began to question himself. |
| V4-5 | 0:14.8–0:18.6 | living_room/default | MS push-in | idle | Just this once, he thought. One small compromise became another. |
| V4-6 | 0:18.6–0:23.8 | living_room/default | MS push-in | idle | Psychologists call this moral disengagement, finding excuses for behavior we know is wrong. |
| V4-7 | 0:23.8–0:26.5 | living_room/default | MS push-in | idle | Eventually, Sam stopped feeling guilty. |
| V4-8 | 0:26.5–0:29.5 | desk_room/default | MS push-in | inspect | Corruption can begin when doing the wrong thing starts feeling normal. |
| V4-9 | 0:29.5–0:32.6 | living_room/default | MS push-in | idle | The real danger isn't losing your honesty overnight. |
| V4-10 | 0:32.6–0:34.5 | living_room/default | MS push-in | idle | It's losing it so slowly normal. |
| V4-11 | 0:34.5–0:37.3 | living_room/default | MS push-in | idle | The real danger isn't losing your honesty overnight. |
| V4-12 | 0:37.3–0:40.1 | living_room/default | MS push-in | idle | It's losing it so slowly that you never notice. |

V4 problems detected:

- 10/12 scenes fell through to the living-room default (no keyword matched): V4-1, V4-2, V4-4, V4-5, V4-6, V4-7, V4-9, V4-10, V4-11, V4-12
- V4-1: opening shot is WS / idle with no visual event (weak hook)