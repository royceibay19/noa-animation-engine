# flood-story

Narration timing: **narration** (22.03 s, 661 frames @30) · script/transcript match 95.8%

Transcript differs from script (script -> heard): `through -> to`, `sign -> science`, `says -> has`

## Script analysis

| # | Sentence | Claim hint | Qualifier | Negations |
|---|---|---|---|---|
| 0 | Billions were spent on flood control. | factual |  |  |
| 1 | So why is Noa still wading through floodwater? | question |  |  |
| 2 | The sign says completed, but the project was allegedly never built. | factual | allegedly | negation: never [the project was allegedly built] |
| 3 | Corruption survives when the rewards are huge and the consequences are small. | statement |  |  |
| 4 | After so many broken promises, people stop expecting anything. | statement |  | deficit: broken [promises people stop expecting anything]; deficit: stop [expecting anything] |
| 5 | But giving up keeps the cycle alive. | statement |  |  |
| 6 | Send this to someone who still believes things can change. | cta |  |  |
| 7 | Because next rainy season, we'll hear it again... | statement |  |  |

## V5 shot plan — Noa wades under a 'flood control' billboard to a riverbank where the 'completed' project allegedly never existed - and the posters keep coming.

Cast: noa=noa, resident=mia, poster_crew=alex

| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |
|---|---|---|---|---|---|---|---|
| F01 🎣 | 0:00.0–0:02.1 (2.1s) | hook | flooded_street/default · day · flood | WS high reveal → billboard | noa wade | factual/contrast "budget figure to be sourced on screen" | rain, sfx_water_slosh |
| F02 | 0:02.1–0:04.4 (2.3s) | setup | flooded_street/default · day · flood | MCU low track → noa | noa wade | question/question | sfx_water_slosh |
| F03 | 0:04.4–0:05.5 (1.2s) | evidence | riverbank/default · day · rain | MS low push-in → signboard_blank | noa inspect signboard_blank | factual/contrast "allegedly" | rain |
| F04 | 0:05.5–0:07.8 (2.3s) | evidence | riverbank/default · day · rain | WS eye pan → riverbank | noa turn | factual/negative "allegedly" | rain |
| F05 | 0:07.8–0:09.5 (1.7s) | explain | mind_space/default · day · clear | EWS low pull-out → money | noa look-up | opinion/negative | sfx_coins |
| F06 | 0:09.5–0:11.3 (1.8s) | explain | mind_space/default · day · clear | INSERT eye push-in → fine_ticket | noa hold fine_ticket | opinion/negative |  |
| F07 | 0:11.3–0:12.9 (1.7s) | consequence | flooded_street/default · day · flood | WS eye track → campaign_posters | resident wade | statement/negative | rain |
| F08 | 0:12.9–0:14.7 (1.8s) | consequence | flooded_street/default · day · flood | MS eye static → resident | poster_crew paste-poster campaign_posters; resident wade | statement/negative | sfx_paper |
| F09 | 0:14.7–0:17.0 (2.3s) | turn | flooded_street/default · day · flood | INSERT eye push-in → campaign_posters | poster_crew paste-poster campaign_posters | opinion/negative | sfx_paper |
| F10 | 0:17.0–0:19.6 (2.6s) | cta | flooded_street/default · day · flood | MCU eye push-in → noa | noa use-phone phone | cta/positive | sfx_send, rain |
| F11 | 0:19.6–0:22.0 (2.5s) | resolution | flooded_street/default · dusk · flood | WS low pull-out → billboard | noa look-up | opinion/negative | thunder, rain |

Hook: Camera drops from a billboard promise to Noa wading below it — Contradiction is visible before the narration asks the question

## Validation: PASS · 0 error(s), 1 warning(s) · renderable with V4 assets today: NO

- ⚠️ [location-share] one location fills 69% of the runtime

## Unsupported by V4 (must be built or approved)

- **prop**: `billboard` — shots F01, F11
- **sound**: `sfx_water_slosh` — shots F01, F02 — sfx
- **overlay**: `label` — shots F01, F04
- **action-upgrade**: `inspect (static-pose)` — shots F03 — exists but would read as a frozen/box pose
- **prop**: `survey_stakes` — shots F04
- **camera-move**: `pan` — shots F04
- **location-upgrade**: `mind_space (placeholder)` — shots F05, F06 — exists in V4 only as placeholder
- **action-upgrade**: `look-up (static-pose)` — shots F05, F11 — exists but would read as a frozen/box pose
- **sound**: `sfx_coins` — shots F05 — sfx
- **prop**: `fine_ticket` — shots F06
- **prop**: `campaign_posters` — shots F07, F08, F09
- **action**: `paste-poster` — shots F08, F09
- **sound**: `sfx_paper` — shots F08, F09 — sfx
- **action**: `use-phone` — shots F10
- **sound**: `sfx_send` — shots F10 — sfx

## Repetition metrics: V5 plan vs V4 output

| Metric | V5 plan | V4 |
|---|---|---|
| Shots | 11 | 6 |
| Avg shot length (s) | 2 | 3.67 |
| Longest shot (s) | 2.6 | 5.07 |
| Distinct locations | 3 | 5 |
| Max share of one location | 0.69 | 0.33 |
| Longest same-location run | 5 | 2 |
| Distinct shot sizes | 5 | 3 |
| Distinct angles | 3 | 1 |
| Distinct camera moves | 6 | 1 |
| Distinct poses/actions | 7 | 5 |
| Static-camera share | 0.09 | 0 |
| Idle-only share | 0 | 0 |
| Mean consecutive visual similarity | 0.37 | 0.65 |
| Near-duplicate pairs (≥0.85, window 4) | 0 | 1 |
| Same image, different meaning | 0 | 0 |
| Intentional callbacks | 0 | 0 |
| Opening hook check | — | pass |

### What V4 actually produced for this narration

| Scene | Time | V4 location | Camera | Motion | Caption (transcript) |
|---|---|---|---|---|---|
| V4-1 | 0:00.0–0:04.4 | flooded_street/default | WS push-in | wade | Billions were spent on flood control, so why is NOAA still waiting to floodwater? |
| V4-2 | 0:04.4–0:07.8 | riverbank/default | MS push-in | point | The science has completed, but the project was allegedly never built. |
| V4-3 | 0:07.8–0:11.3 | desk_room/default | MS push-in | inspect | Corruption survives when the rewards are huge and the consequences are small. |
| V4-4 | 0:11.3–0:14.7 | bedroom/default | CU push-in | slump | After so many broken promises, people stop expecting anything. |
| V4-5 | 0:14.7–0:17.0 | park/default | MS push-in | standUp | But giving up keeps the cycle alive. |
| V4-6 | 0:17.0–0:22.0 | park/default | MS push-in | standUp | Send this to someone who still believes things can change, because next rainy season we'll hear it again. |

V4 problems detected:

- V4-2: "allegedly" claim has no on-screen qualifier (V4 has no claim handling)