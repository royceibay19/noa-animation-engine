# TEST-loss-aversion

Narration timing: **estimated** (33.30 s, 1000 frames @30)

## Script analysis

| # | Sentence | Claim hint | Qualifier | Negations |
|---|---|---|---|---|
| 0 | Why does losing one hundred pesos hurt more than finding one hundred pesos feels good? | question |  | deficit: losing [one hundred pesos hurt more] |
| 1 | Meet Lia. | fiction |  |  |
| 2 | On the jeepney home, she finds a hundred-peso bill on the floor and smiles. | fiction |  |  |
| 3 | That evening at the market, she loses a hundred pesos, and she can't stop thinking about it. | fiction |  | deficit: loses [a hundred pesos]; negation: can't [stop thinking about it]; deficit: stop [thinking about it] |
| 4 | Psychologists call this loss aversion. | concept |  |  |
| 5 | Losses often feel about twice as strong as equal gains. | factual |  |  |
| 6 | It's why people keep bad deals and refuse fair changes. | statement |  |  |
| 7 | Next time a choice feels scary, ask yourself: am I avoiding a real loss, or just the feeling of one? | question |  |  |

## V5 shot plan — Lia finds a hundred pesos on the jeepney and loses a hundred at the market - and only the loss keeps her awake.

Cast: noa=noa, lia=lia, vendor=james, driver=sam

| Shot | Time | Purpose | Location | Camera | Action | Meaning | Sound |
|---|---|---|---|---|---|---|---|
| A01 🎣 | 0:00.0–0:03.0 (3.0s) | hook | jeepney_interior/rear_benches · dusk · clear | INSERT low track → peso_bill_100 | lia drop peso_bill_100 | question/question | sfx_whoosh |
| A02 | 0:03.0–0:05.3 (2.3s) | hook | mind_space/default · day · clear | MS eye static → noa | noa shrug | question/question |  |
| A03 | 0:05.3–0:06.3 (1.0s) | setup | jeepney_interior/rear_benches · dusk · clear | MS eye static → lia | lia board-vehicle | fiction/neutral | amb_jeepney |
| A04 | 0:06.3–0:10.2 (3.9s) | setup | jeepney_interior/rear_benches · dusk · clear | WS high push-in → peso_bill_100 | lia pick-up peso_bill_100 | fiction/positive | amb_jeepney |
| A05 | 0:10.2–0:11.2 (1.0s) | setup | jeepney_interior/rear_benches · dusk · clear | CU eye static → lia | lia smile | fiction/positive |  |
| A06 | 0:11.2–0:14.4 (3.2s) | turn | public_market/vegetable_stall · night · clear | MS low track → lia | lia pay wallet → vendor; lia drop peso_bill_100 | fiction/negative | amb_market |
| A07 | 0:14.4–0:17.0 (2.6s) | consequence | bedroom/default · night · clear | MS high push-in → lia | lia toss-and-turn | fiction/negative | sfx_clock_tick |
| A08 | 0:17.0–0:18.9 (2.0s) | explain | mind_space/default · day · clear | MCU eye push-in → noa | noa point; noa talk | concept/neutral | sfx_whoosh |
| A09 | 0:18.9–0:22.5 (3.6s) | evidence | mind_space/default · day · clear | MS low orbit → bar_chart | noa inspect bar_chart | factual/neutral "about / often - research average, not a law" |  |
| A10 | 0:22.5–0:26.1 (3.6s) | consequence | public_market/vegetable_stall · day · clear | MS eye static → phone | lia refuse | statement/negative | amb_market |
| A11 | 0:26.1–0:28.7 (2.6s) | cta | bedroom/default · day · clear | MCU eye push-in → offer_letter | lia hesitate | question/question |  |
| A12 | 0:28.7–0:30.6 (1.9s) | cta | mind_space/default · day · clear | CU eye push-in → noa | noa talk; noa tap-temple | question/question |  |
| A13 | 0:30.6–0:33.3 (2.7s) | resolution | bedroom/default · day · clear | MS eye pull-out → lia | lia sign-document offer_letter | fiction/positive | music_bed |

Hook: Money flies out of frame in the first instant — Visual loss before any explanation - the audience feels the sting

## Validation: PASS · 0 error(s), 1 warning(s) · renderable with V4 assets today: NO

- ⚠️ [timing-estimated] No narration exists for this script; frames use ESTIMATED timing and must be re-validated after voice generation.

## Unsupported by V4 (must be built or approved)

- **character**: `lia` — shots (cast) — role "lia" has no approved V4 design
- **location**: `jeepney_interior` — shots A01, A03, A04, A05 — Inside a jeepney: two facing benches, rails, open rear
- **prop**: `peso_bill_100` — shots A01, A04, A05, A06
- **action**: `drop` — shots A01, A06
- **sound**: `sfx_whoosh` — shots A01, A08 — sfx
- **overlay**: `kinetic-title` — shots A01
- **location-upgrade**: `mind_space (placeholder)` — shots A02, A08, A09, A12 — exists in V4 only as placeholder
- **action**: `shrug` — shots A02
- **action**: `board-vehicle` — shots A03
- **sound**: `amb_jeepney` — shots A03, A04 — ambience
- **overlay**: `label` — shots A03, A08, A09
- **action**: `pick-up` — shots A04
- **action**: `smile` — shots A05
- **location**: `public_market` — shots A06, A10 — Wet market vegetable stall at night under bulbs
- **action**: `pay` — shots A06
- **sound**: `amb_market` — shots A06, A10 — ambience
- **action**: `toss-and-turn` — shots A07
- **sound**: `sfx_clock_tick` — shots A07 — sfx
- **overlay**: `thought-bubble` — shots A07
- **action-upgrade**: `point (static-pose)` — shots A08 — exists but would read as a frozen/box pose
- **prop**: `bar_chart` — shots A09
- **action-upgrade**: `inspect (static-pose)` — shots A09 — exists but would read as a frozen/box pose
- **action**: `refuse` — shots A10
- **prop**: `offer_letter` — shots A11, A13
- **action**: `hesitate` — shots A11
- **action**: `tap-temple` — shots A12
- **action**: `sign-document` — shots A13

## Repetition metrics: V5 plan vs V4 output

| Metric | V5 plan | V4 |
|---|---|---|
| Shots | 13 | n/a (no narration) |
| Avg shot length (s) | 2.56 | n/a (no narration) |
| Longest shot (s) | 3.87 | n/a (no narration) |
| Distinct locations | 4 | n/a (no narration) |
| Max share of one location | 0.29 | n/a (no narration) |
| Longest same-location run | 3 | n/a (no narration) |
| Distinct shot sizes | 5 | n/a (no narration) |
| Distinct angles | 3 | n/a (no narration) |
| Distinct camera moves | 5 | n/a (no narration) |
| Distinct poses/actions | 13 | n/a (no narration) |
| Static-camera share | 0.31 | n/a (no narration) |
| Idle-only share | 0 | n/a (no narration) |
| Mean consecutive visual similarity | 0.3 | n/a (no narration) |
| Near-duplicate pairs (≥0.85, window 4) | 0 | n/a (no narration) |
| Same image, different meaning | 0 | n/a (no narration) |
| Intentional callbacks | 0 | n/a (no narration) |