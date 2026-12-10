# Noa V5.4 — cinematic environment engine

Separate implementation in `v54/` with its own entry point `make-video-v54.cmd`. V4, M0–M7, V5.1, V5.2, V5.3.1, every
earlier output, history, approval, the nine approved character profiles and the approved English voice files are
byte-identical to the baseline recorded before any V5.4 file was written (`v54/verify/baseline-*-sha256.txt`: 3,472
project files incl. all outputs + 3 V4 voice/profile files + 928 backup files = **4,403/4,403 unchanged**). A verified
backup of V5.3.1 (source, configuration, approvals, character library, histories; everything except `out/`) is in
`..\noa-v531-backup-20261130` (728 files, `SOURCE.sha256`, `RECOVERY.md`). Tagalog voice and 3D characters stay paused.
Nothing was downloaded, uploaded, published or pushed.

## Status — STOPPED for your visual approval (no V5.5, no 3D upgrade, no Tagalog voice work started)

## Commands (CMD, from `D:\noa-animation-engine-28sec\noa-v5-storyboard`)
```bat
make-video-v54.cmd                                         & rem V5.3 menu (topic -> language -> scripts -> approval -> casting)
make-video-v54.cmd --topic="Flood barrier" --lang=en --script-en=v53\input\flood-barrier.en.txt --approved=v53\approvals\flood-barrier-20261129-094740.json --voice-from-en=out\v53-flood-barrier-en-20261129-094740 --cast="clerk=Ate Joy" --no-history
make-video-v54.cmd --topic="Unfinished bridge" --lang=en --script-en=v52\input\unfinished-bridge.en.txt --approved=v53\approvals\unfinished-bridge-20261129-094340.json --voice-from-en=out\v53-unfinished-bridge-en-20261129-094340 --no-history
make-video-v54.cmd --topic="Unfinished bridge" ... --env=legacy           & rem legacy environment comparison mode (V5.3 location choice + sets)
make-video-v54.cmd --topic="Short cup" --lang=en --script-en=v54\input\short-cup.en.txt --approve --test-approval
rem V5.4 options: --env=v54|legacy   --quality=draft|standard|high   --seed=N   --test-approval (marks a Claude test approval)
rem + every V5.3 option (--cast, --wardrobe, --no-auto-cast, --camera, --camera-intensity, --hook-seconds, --plan-only, --voice-from-en ...)
node v54\tools\showcase.mjs                                & rem environment showcase video
node v54\tools\env-stills.mjs                              & rem empty-set preview stills of every family
node v54\tools\bench54.mjs <v54 run folder> [frames]       & rem presets x concurrency, measured CPU / RAM / time
node v54\tools\compare54.mjs <v53 run> <v54 run> <outDir>  & rem V5.3.1 vs V5.4 sheets + full-resolution frames
node v54\tools\fork54.mjs                                  & rem regenerate every V5.4 fork from the unchanged V5.3 sources
node v54\verify54.mjs                                      & rem all suites M1..V5.4 + tsc + baselines + backup + V4 state
cd v54 & node --test tests\v54.test.ts                     & rem V5.4 suite
```

## What was built
**Environment library** (`v54/env/`): pure data → instanced rendering. `builder.ts` (layout = primitives, signs, lights,
animated parts, collider boxes, pedestrian paths, vehicle lanes; seeded RNG), `modules.ts` (houses / stores with doors,
grilled windows, corrugated roofs, awnings, aircon, downspouts; sidewalks + curbs, open drainage with grates, roads,
utility poles + wires + transformers, trees / banana plants with wind sway, room shells with jalousie windows, ceiling
lights / fans, desks, chairs, school armchairs, benches, cabinets, goods shelves, hospital beds, privacy curtains,
market stalls with produce + tarps, construction barriers, sandbags, survey stakes, rebar walls with formwork,
excavator), `families.ts` (12 families), `EnvSet.tsx` (static geometry drawn as a few `InstancedMesh`es with shared
geometry / materials; rain = one instanced mesh; puddle ripples; flood water + debris), `Vehicles.tsx` (jeepney,
tricycle, car). Families: **barangay street** (improved: house row, corner store, side street, poles, laundry),
**sari-sari store** (new), **market** (new), **government office** (improved), **home kitchen** (improved), **classroom**
(new), **hospital ward** (new), **polling area** (new), **riverbank** (improved), **flood-control construction** and
**unfinished bridge** (new), **flooded street** (rebuilt: the V4 set had a fixed "FLOOD CONTROL PROJECT — COMPLETED ✔"
sign; V5.4 shows only storyboard sign text). Bedroom and the explainer space keep their V4/M4 sets (+ colliders).
Improved families keep the M4 staging data exactly (tested). Signs are generic ("SARI-SARI STORE", "VOTING AREA",
"PUBLIC SERVICE OFFICE"...; tested against seals, agencies, officials, amounts, claims). Still unsupported (explicit
error): church, mall, airport, beach, forest, farm, ship, train, restaurant, hotel, prison, court, stadium, factory, park ...

**Living world** (`v54/world/`): background people are performer actors (same rig, planted feet) on background paths
or context spots (vendor, clerks at desks, students, patient, voters in a queue, worker), never a story design, ≥ 0.9 m
from story actors and ≥ 0.6 m from each other, behind the story marks or ≥ 1.4 m to the side, silent (no footstep cues);
vehicles on lanes far behind / beside the story, one at a time per lane; counts bounded by preset; deterministic.
`attach54.ts` adds them after staging; **one seed per location** (same place = same layout in every cut / return);
`env-manifest.json` in every output (seed, family, modules, signs, colliders, extras, vehicles, decisions).

**Cinematic / QC** (forks + `v54/qc/envqc.ts`, `plan54x.ts`): layout colliders and moving vehicles are part of the
occluder list → camera inside / against geometry, faces behind trees / signs / vehicles / buildings, now checked on every
frame with the renderer's camera; real wall heights for the camera envelope; background people are occluders but never
protected faces; new checks **prop-hidden** (active prop behind geometry or a body) and **utensil-face** (ladle handle
over a face); wider-shot fallback (INSERT→CU→MCU→MS→WS, max 2 steps, kept only if the problem frames go down, logged in
`camera-fallbacks.json`). Unchanged: the eight V5.1 camera families + selection, flat-character arc limits, V5.3.1
exposure / clip safeguards, hook, captions, CTA, music, SFX, audio sync, QC thresholds. Fog comes from the V4 lighting
system; shadows from its key light. **Staging fork** (`stage54.ts`): co-present characters spaced by shoulders (torso
sum ×1.3 + 8 cm at the same depth); scoop / serve points moved out of the server's face column when reachable.

**Production** (`make54.mjs` / `produce54.mjs` / `render54.mjs`, generated from V5.3.1 by `tools/fork54.mjs` with
counted exact replacements): setting choice by `planner/context54.ts` — place words, people (role nouns), action / object
words, negation scope (forward to clause end; backward only for not / never), "flood barrier" = construction, riverside
construction shares river words, continuity bonus, weak single cues do not start a new setting; logged per sentence.
Calendar words are no longer characters ("Saturday" was cast as a person before). Casting, approval gate, language menu
unchanged; Tagalog stays gated. `--env=legacy` = V5.3 planner + sets (comparison).

## Results (measured on this PC: Ryzen 5 5500 6C/12T, 16 GB, RX 580 2048SP; Chrome default GL, concurrency 2)
| run | output | result | time |
|---|---|---|---|
| Environment showcase (10 families, living world, day / night / rain / flood) | `out\v54-showcase-20261129-194916\showcase.mp4` (+ sheet, manifest, 4 full-res frames) | 40 s, 1080x1920, silent | render 133.8 s (9.0 fps); CPU avg ~20 %; RAM +1.0 GB |
| Flood barrier (approved narration bytes, V5.3.1 cast) | `out\v54-flood-barrier-en-20261129-192847\flood-barrier.mp4` | 37.70 s; **0 QC warnings / errors**; 0 silences; sync 0 ms; peak −2.4 dB | 254.6 s (render 136.5 s); CPU avg ~19 %; RAM +1.3 GB |
| Unfinished bridge (approved narration bytes) | `out\v54-unfinished-bridge-en-20261129-193302\unfinished-bridge.mp4` | 38.06 s; **0 warnings / errors**; sync 0 ms; peak −2.0 dB | 249.5 s (render 131.6 s) |
| Legacy environment mode (same story) | `out\v54-unfinished-bridge-en-20261129-173828-legacyenv\` | 0 warnings; 126.8 s render, peak −1.7 dB (= the V5.3.1 run's numbers) | 239.7 s |
| **New story "Short cup"** (market + classroom; fresh voice, approved settings; TEST-ONLY approval) | voice generated in `out\v54-short-cup-en-20261129-175144\`; **final** (same voice bytes, fixed staging / framing): `out\v54-short-cup-en-20261129-191354\short-cup.mp4` | 34.82 s; 98.1 % words aligned; **0 QC warnings / errors** (first version: 9 warnings, see "Short-cup fixes"); sync 0 ms; peak −1.4 dB; 0 silences | 253.7 s (render 142.0 s); first run incl. voice 452.6 s (voice 178.9 s) |
| V5.3.1 vs V5.4 | `out\v54-compare-20261130b\{flood-barrier,unfinished-bridge}\compare-sheet.png` + `P01/P06/P09-v531.png / -v54.png` (final runs) | same shot moments, top V5.3.1 / bottom V5.4 | — |
| Benchmarks | `v54\bench\bench54-bridge.json`, `bench54-market.json` | market scene, 150 frames: draft 8.36 fps, standard 7.22 (2 extras + 2 vehicles, −14 %), high 7.31; concurrency 1 / 2 / 3 / 4 = 5.72 / 7.22 / 7.28 / 7.67 fps; RAM added ≤ 1.3 GB, min free ≥ 9.1 GB | ~2 min each |
| Verification | `node v54\verify54.mjs` | M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, V5.3 24, **V5.4 19** — all pass; tsc m3–m7, v51–v54 ok; baseline 4403/4403; backup 728/728; V4 tag v4.2.1 (untracked: only your instruction .txt files). After it, one data value changed (background sari-sari vendor spot, `world.ts`); the V5.4 suite was re-run: 19/19 | ~5 min |

Narration reuse: the V5.4 story tests use byte-identical narration (sha256 `7cc377dd…` flood barrier, `993696f9…`
unfinished bridge = the original V5.2 take). The new story's voice was generated by the unchanged M7 voice script with
exaggeration 1.10 / cfg 0.40 / speed 0.75. Its approval `v54\approvals\short-cup-20261129-175144.json` says
`testOnly: true` — it is **not your approval** of that script; the two story approvals used are V5.3's existing files.

**Performance notes.** CPU stays at ~20 % average with 2 Chrome workers: the per-frame cost is SVG character
rasterization + WebGL in Chrome, not Node. GPU acceleration was not assumed: Chrome's default backend was used (M7
measured ANGLE / Vulkan ≈ default, SwiftShader 3.7× slower). Presets: `draft` (no extras / vehicles, fewer rain drops,
no sway) ≈ +16 % fps in busy scenes; `standard` (≤3 extras, ≤2 vehicles; default); `high` (≤5 extras, ≤3 vehicles, more
rain) — only slower where a family offers more spots / paths. Concurrency 2 stays the default (3–4 within noise, more
RAM). Memory guard: the render is cancelled if free RAM stays < 1 GB for 3 s (never triggered; min free 9.1 GB).

## Short-cup fixes (9 QC warnings -> 0)
| warning | cause | fix (V5.4 only) |
|---|---|---|
| P03 / P07 vendor off screen, face cut, under captions; P08 vendor eye behind Lito | vendor got a front customer mark; hand-overs walked the receiver beside the giver (through the stall) | planner `positions54`: service roles (vendor, clerk, cashier, storekeeper) stand **behind the counter** where the counter lies between the customer marks and the back mark (market, sari-sari; the office already has every mark behind its counter); staging: a hand-over across a counter sends each person to the access point on **their own side**, ~0.4 m beside the giver's line, meeting over the counter, first spot where **both hands reach** (reach model); the hand-over waits for the receiver; nobody walks through the counter |
| P05 classroom: Lito off screen in an insert on the bag | "Lito counted again ... his bag" planned as count-money on a bag + INSERT framing | count-money needs coins / money (else inspect the object); actions on props are framed hands-and-face (MCU on the prop) instead of an insert; two or more people are never in a CU; a hand-over / offer between two people is an MS |
| P03 / P07 money hidden behind the stall | the short vendor carries props at chest height (0.70 m) - below the old 0.86 m stall, behind it | the slim front stall is a low 0.6 m vendor table, produce on the two outer trays, clear middle; per-section colliders at real heights; a held prop facing the receiver from the start of the hand-over; QC no longer counts the box a prop rests inside as hiding it (a table cannot hide what lies on it; a box in front still does - tested) |
| P06 low contrast (0.077) | pale market floor + walls | darker market floor with joints |

Intermediate renders of this work (kept, not deleted): `out\v54-short-cup-en-20261129-181104`, `-184154` (QC failed: the first counter attempt made it worse), `-184940`, `-185646`, `-190203`, `-190805`. Earlier V5.4 story / showcase runs and `out\v54-compare-20261130` are also kept.

## Checks: exhaustive vs sampled
- **Every frame**: pre-render framing / camera-geometry / occlusion QC (renderer camera, all shots), post-render
  luminance / black / frozen frames, audio silence / peak / sync (whole track).
- **Sampled**: pixel exposure QC (3 stills per shot), extras-vs-actors spacing in planning (every 4 frames), layout tests
  (3–10 seeds per family), V5.4 tests on fixtures and the two real stories.
- **By eye (Claude)**: contact sheets of all V5.4 runs and both showcases, both comparison sheets, 2 full-resolution
  frames (bridge P01, flood P06) — not every frame. Feet: background people use the unchanged performer gait (planted
  feet); no separate foot-slide test was added for them. I did **not listen** to any audio.

## Remaining flaws (honest)
- Short cup now passes QC with 0 warnings (see "Short-cup fixes"); the vendor / customer staging rules are verified on this story and by tests, not yet on many other counter scenes.
- Flood barrier P02 is framed tighter in V5.4 (CU of the worker) than V5.3.1's two-shot.
- Interiors are clean but sparse; the night street still reads mostly as one facade in close shots; background people
  are often outside tight 9:16 framings, so they mainly show in wide shots.
- Interior variation is limited (office 7/10, hospital 6/10, polling 5/10 distinct layouts per 10 seeds; outdoor 10/10).
- Background people are drawn at full texture resolution (no distance-based level of detail for characters; geometry
  is instanced). Vehicles are simple box models and pass only in the background.
- Flat 2D characters only; orbits stay limited; no true 3D rotation.
- Planner remains rule-based: new families need cue words; unknown places / actions are reported, not guessed.
- The V5.4 extras / spacing / fallback rules apply only in V5.4; V5.3.1 outputs are unchanged.

## Files
New: `make-video-v54.cmd`, `v54/` — `PLAN-v54.md`, `README-v54.md`, `env/{builder,modules,families,layoutCache}.ts`,
`env/{EnvSet,Vehicles}.tsx`, `world/{world,attach54}.ts`, `planner/{lexicon54,context54}.ts`, `qc/{envqc,plan54x}.ts`,
generated forks `planner/autoPlan54.ts`, `rig/stage54.ts`, `qc/{framing54,plan54}.ts`, `render/{Scene54,Player54}.tsx`,
`{produce54,render54,make54}.mjs`; `render/{EnvPreview,Root}.tsx`, `render/index.ts`, `tools/{fork54,perfmon,showcase,
env-stills,bench54,compare54}.mjs`, `tests/v54.test.ts` + fixture, `verify54.mjs`, `input/short-cup.en.txt`,
`approvals/` (test-only), `public/` (copy of V5.3 assets), `data/`, `history/`, `bench/`, `verify/`.
Modified existing files: **none** outside `v54/` and the new `make-video-v54.cmd`.
