# Noa V5.3 — custom character system

Separate fork in `v53/` with its own entry points `make-video-v53.cmd` (production) and `make-characters-v53.cmd`
(character creator). V4, M0–M7, V5.1, V5.2, every earlier output and history, and the V4 / V5.2 backups are
byte-identical to the baseline recorded before V5.3 work (`v53/verify/baseline-*-sha256.txt`: 2,621 project files
+ 4 V4 voice/profile files + 547 backup files). The approved English voice is unchanged. Tagalog voice work stays
paused (no engine activated). Nothing was downloaded, nothing sent to a cloud service, nothing pushed or deleted.

## Status — STOPPED for your review (V5.4 / 3D not started)
- Character registry + CMD creator (create, preview, edit, duplicate, list, select, approve), options 1 and 2 of the
  plan, role presets, previews, action demo, clearance check, manual + automatic casting in the real production entry
  point: **built and verified** (`node v53/verify53.mjs`: VERIFY OK). **V5.3.1 visual fixes**: see the next section.
- **Nine test characters exist as DRAFTS** (maria, dr-reyes, officer-dela-cruz, mang-tonyo, ate-joy, ben, lola-ising,
  mayor-santos, liza). Claude created them for testing; **none is approved** - approve the ones you like with
  `make-characters-v53.cmd approve <id> --by="your name"` after looking at their sheets (or edit / leave them).
  `v53/characters/selection.json` (casting pool) = dr-reyes, officer-dela-cruz, mang-tonyo (set for the test story).
- The new story was rendered with `--allow-draft-characters` (test only). Both approval files in `v53/approvals/`
  were written by Claude with `--approve` for test runs - they are NOT your approvals of those scripts.
- Tagalog voice: still paused; V5.2 gates unchanged (no Tagalog video possible without a recording).

## V5.3.1 — visual fixes (2026-11-29)
V5.3 as first reported is frozen in `../noa-v53-freeze-20261129` (copy + `v53-sha256.txt`; its three output folders are
unchanged). Every issue reported for V5.3 was fixed in `v53/`; earlier versions are untouched (baseline check below).

| reported issue | cause | fix (where) | result |
|---|---|---|---|
| Demo kitchen: Lola's face behind the rice container | M4 puts a table container 0.22 m beside the server - in front of the eyes of a short server; no QC check for props | staging (`tools/fork-stage.mjs` -> `rig/stage53.ts`): container moved beside the head, limited by the arm's reach and the table; new QC check **face-hidden** (`qc/framing53.ts`): eyes / mouth behind a solid prop or another character | face clear in every frame (ladle handle crosses the cheek for a moment while serving) |
| Demo kitchen: Lola "walked" 0.65 m to the ladle and back in the same frames (teleport, already in V5.3) | M4 placed ladle / plate for a V4-size arm | staging: utensil and plate placed inside the server's reach | no walk, no teleport (test: no path segment faster than a run, demo + 3 real stories) |
| Demo walk-in: officer stood on his mark, then slid ~2 m to the entrance in 8 frames | M4 time-jump entrance kept the mark until the walk started | staging: waits at the entrance from the cut | clean walk-in |
| Demo: seated child cut by the left edge; officer / child heads cut in the hand-over and expression shots; Dr. Reyes off screen while "looking" | V5.1 QC only flagged cuts through the eyes of big faces, never characters who act off screen | new QC checks **head-cut** (more than 10% of a head outside the left/right edge, not for CU/ECU/INSERT) and **cast-offscreen** (an acting character off screen; entrances only for their last 40%); wider second solver search only when the V5.1 search leaves problems; demo walk-in reframed on the walker | demo log: all 5 shots "QC clean" |
| Story riverbank: Maria partly behind the worker | marks 0.45 m apart at different depths; overlap check compared same-depth torsos only | staging: co-present characters on standing marks are spaced so heads (different depth) / torsos (same depth) do not overlap on screen | heads apart; shoulders touch |
| QC child face centre ~0.02 m low | head point at the V4 fraction; child heads are scaled about the neck | QC head point lifted by the head scaling (`HEAD_LIFT`) | test against renderer geometry |
| Short hair: 11 px of the temple outline in the face zone | short-hair curve control points | curve moved 8 units outward (`render/Character53.tsx`, custom characters only) | clearance 0 px for all 9 characters |
| P10 (Noa CTA) 8% -> 9% clipped highlights after correction (both stories) | M6 exposure only looks at the mean: dark set + white face was brightened | `render53.mjs`: never brighten a shot over half the clip limit; a clipped shot gets x0.96 (white below 0.98); backstop re-measures any shot that clipped after brightening; contrast re-checked after exposure | 1.5-1.6% clipped, no warning |
| P10 looked like other videos' CTA shots (62/64 and 60/64 bits) | the same MS Noa CTA in every video | `render53.mjs`: a shot matching another video is re-planned at the neighbouring size through the full pre-render QC (no error, no extra warning, no lighting issue) and kept only if it no longer matches; the hook is re-derived from the same QC pass | MCU, 45-47/64 bits (not a repeat) |
| Regression story: lighting preset cool -> neutral inside one scene, P02 exposure x0.8 -> flat / muddy | planner picks a preset per shot | `produce53.mjs`: one preset per continuous scene | no lighting warnings |

Every fork is still generated from the unchanged source by counted exact replacements (`node v53/tools/fork-qc.mjs`,
`fork-stage.mjs`, `fork-produce.mjs`). Staging changes apply only when bodies are passed (V5.3 production / demo):
`stage53` without bodies is still identical to M4 (test). V5.3.1 output therefore **differs from V5.2 on purpose** in
the shots above (framing of P03/P05/P07/P09, lighting P02-P04, P10 size and exposure in the regression story).

## Commands (CMD, from `D:\noa-animation-engine-28sec\noa-v5-storyboard`)
```bat
rem --- characters ---
make-characters-v53.cmd                                   & rem step-by-step menu (list / create / preview / edit / duplicate / casting pool / approve / options)
make-characters-v53.cmd list
make-characters-v53.cmd options                           & rem every allowed value
make-characters-v53.cmd presets                           & rem role presets
make-characters-v53.cmd create --name="Maria" --presentation=female --skin=morena --hair=long [--preset=teacher --age=adult --build=average --stature=average --head=round --eyes=round --hair-color=black --outfit=polo --color=mustard --trim=cream --accessories=earrings]
make-characters-v53.cmd edit maria --outfit=filipiniana [--rename="Maria Cruz"]      & rem appends version 2, approval resets
make-characters-v53.cmd duplicate alex --name="Alex Copy"                             & rem V4 cast -> editable copy (nearest options)
make-characters-v53.cmd show maria[@1]
make-characters-v53.cmd preview maria                     & rem front-facing preview sheet (needed before approval)
make-characters-v53.cmd approve maria --by="your name"
make-characters-v53.cmd select dr-reyes officer-dela-cruz & rem casting pool for automatic casting  (select --clear = every approved character)
make-characters-v53.cmd lineup noa maria ben ...          & rem line-up at true relative size
make-characters-v53.cmd demo officer-dela-cruz dr-reyes ben lola-ising mang-tonyo     & rem animated action demo (2-5 characters)
make-characters-v53.cmd clearance maria ...               & rem raster check: hair / accessories never cover the face

rem --- production (V5.2 menu + casting) ---
make-video-v53.cmd                                        & rem menu: topic -> language -> scripts -> approval -> casting -> production
make-video-v53.cmd --topic="Flood barrier" --lang=en --script-en=v53\input\flood-barrier.en.txt --approve --cast="clerk=Ate Joy" [--wardrobe="maria@P05=filipiniana"] [--no-auto-cast] [--allow-draft-characters] [--plan-only] [--voice-from-en=<run>]

rem --- checks ---
node v53\verify53.mjs                                     & rem all suites M1..V5.3 + tsc + baseline hashes + V4 git state
cd v53 & node --test tests\v53.test.ts                    & rem V5.3 suite
node v53\tools\regress\pixel-regress.mjs <v53 run with built-in cast>                 & rem V5.2 player vs V5.3 player, PSNR
node v53\tools\hashcheck.mjs
```

## How it works
**Registry** (`v53/characters/registry.ts`): one JSON file per custom character in `v53/characters/library/<id>.json`.
- *Stable id* chosen once from the first name (`Dr. Reyes` → `dr-reyes`); renaming keeps it.
- *Unique names*, case- and accent-insensitive across built-ins and custom (`María` = `Maria`).
- *Versioned*: every edit appends a version; approval and preview records are per version; old versions stay usable
  (`maria@1`). An edit resets approval. Files are only appended to, never deleted.
- *Approval gate*: a version can only be approved after its preview sheet was rendered; production refuses unapproved
  custom characters unless `--allow-draft-characters` (then it warns).
- *Built-ins are read-only*: Noa (her fixed hand-drawn V4 design — cannot be edited or duplicated) and the five V4
  designs (sam, mia, alex, emma, james — duplicate them to get an editable copy).
- *Validation*: unknown fields, values outside the option lists, unnatural skin colours, two accessories in one slot,
  broken / mismatched library files → actionable errors; nothing is guessed.
- *Unknown names never become Sam*: `resolve()` fails with suggestions (`Did you mean: Dr. Reyes (dr-reyes)?`); the
  renderer refuses any character missing from the run's snapshot (V4's `getCharacter` falls back to Sam, so it is only
  reached for the six built-in ids).
- *Per-run snapshot*: `cast-snapshot.json` in every run folder + the exact profiles (version, sha256) inside `story.json`.

**Options** (`v53/characters/schema.ts`, `make-characters-v53.cmd options`):
presentation male / female · age child / teen / adult / elderly · build slim / average / muscular / heavy · stature
short / average / tall · 10 natural skin tones (incl. the exact V4 tones) · head round / oval / square / heart · eyes
round / sleepy · hair short / long / curly / straight / bald + 7 natural hair colours (incl. grey, silver) · clothing:
casual (t-shirt, hoodie, cardigan, polo, dress), formal (business suit, blouse), traditional Filipino (Barong Tagalog,
Filipiniana with butterfly sleeves, baro't saya with panuelo), uniforms (school uniform, doctor's coat, police uniform,
worker's safety vest); clothing colours by name or #RRGGBB · accessories (one per slot): glasses, round glasses, cap,
police cap, hard hat, necktie, stethoscope, ID lanyard, stud earrings, wristwatch, backpack straps.

**Role presets** (`presets.ts`): politician (barong / Filipiniana), doctor (coat + stethoscope), teacher (polo / blouse +
ID), police officer (uniform + cap), student (school uniform + backpack), worker (vest + hard hat), parent (everyday
clothes). A preset sets clothes and accessories only — never skin, face, hair, body or presentation — and no role
changes facial expression; expressions come from the story.

**Drawing** (`v53/render/Character53.tsx`): same 400×600 flat-ink drawing on the same billboard as M3/V4, driven by
the unchanged M3/M4 rig Pose. Noa and the V4 cast go through the unchanged M3 `RigSvg` (byte-identical markup, tested
on every 9th frame of three real stories). Custom characters: build = torso width (0.9 / 1 / 1.12 / 1.22, drawn around
the body centre line) + limb weight + hand size; heavy builds get a rounder torso outline, female presentation a slight
waist taper and eyelashes; age = head scale (child 1.1, teen 1.04) + drawing height + world scale (child 0.62, teen
0.72, adult / elderly 0.8) + age details (child cheeks; elderly wrinkles); long sleeves follow the rig's arm bones;
skirts / coats are rigid shapes over the upper legs. Hair front edges are the V4 shapes raised slightly so they never
touch the brows (custom characters only).

**Rig adaptation** (`v53/rig/stage53.ts`, a generated fork of M4 `stage.ts`; `v53/qc/framing53.ts`): heights and world
scale come from the profile (shoulder reach, seat height, meeting points, hand targets all scale with them); hand-overs
keep the two bodies at least their torso half-widths apart; QC's face radius uses the head scale; body-overlap warnings
(`v53/rig/bodies.ts`) after staging. The skeleton, IK, blink, gaze, lip sync, walking / running gait, sitting, reaching
and prop hand-sockets are the unchanged M3/M4 code for every body (custom hands are drawn exactly at the rig's hand
sockets — tested).

**Casting** (`v53/characters/casting.ts`), in order: (1) `--cast` / menu choices (always win), (2) a story name equal
to a character name, (3) role presets (doctor, teacher, police, student, worker, parent/mother/father → preset;
candidate/politician → politician; child roles → child characters) from the casting pool (`selection.json`, else every
approved custom character; first by id = stable), (4) the M7 planner's V4 design (V5.2 behaviour). One character per
role, Noa always narrates and is never cast elsewhere. Planner fork (`v53/planner/autoPlan53.ts`): V5.3 role nouns
(doctor, teacher, police / policeman / police officer, student, worker, parent), "police officer" is one role, and
roles beyond the five V4 designs become slots that casting must fill (else an error naming `--cast`). Wardrobe changes
are explicit only: `--wardrobe=ROLE@SHOT=OUTFIT` (custom characters; validated shot and outfit).

**Production** (`v53/make53.mjs`, `v53/produce53.mjs`, generated forks of V5.2): the V5.2 menu (topic → language →
scripts → approval) + step 5 casting (shows the characters and the roles found in the script; Enter = automatic).
`--cast` syntax and character names are checked before any voice is generated. After the planner: casting → the
unchanged M1 validator (registry characters added to its capability list in memory only) → profile staging → V5.1
camera + V5.3 QC → render → post-render QC + audio sync (unchanged thresholds). Outputs `out\v53-<story>-<lang>-<time>\`,
history `v53/history/<lang>/` (English seeded from V5.2's). Tagalog: identical V5.2 gates (no approved engine →
recording only).

## Results
| run | command | output | time |
|---|---|---|---|
| English regression (built-in cast) | `make-video-v53.cmd --topic="Unfinished bridge" --lang=en --script-en=v52\input\unfinished-bridge.en.txt --approve --voice-from-en=out\v52-unfinished-bridge-en-20261127-045541 --no-history` | `out/v53-unfinished-bridge-en-20261127-130206/unfinished-bridge.mp4` - 38.06 s, 1080x1920, 0 silences, sync 0 ms (r 0.971), peak -2 dB. Plan, staging and camera QC JSON identical to the V5.2 run. | 227.7 s (render 126.7 s) |
| Pixel regression V5.2 vs V5.3 player | `node v53/tools/regress/pixel-regress.mjs out/v53-unfinished-bridge-en-20261127-130206` | 13 frames (hook, every story shot, CTA, outro): PSNR = inf (identical) | 43 s |
| **New story, multiple custom characters** | `make-characters-v53.cmd select dr-reyes officer-dela-cruz mang-tonyo` then `make-video-v53.cmd --topic="Flood barrier" --lang=en --script-en=v53\input\flood-barrier.en.txt --approve --cast="clerk=Ate Joy" --allow-draft-characters` | `out/v53-flood-barrier-en-20261127-132526/flood-barrier.mp4` - 37.63 s, 1080x1920, h264 + audio; new Chatterbox narration (approved settings), 98.2% of words aligned; 0 silences, sync 0 ms (r 0.97), peak -2.4 dB, longest still 12 f; cast: clerk = Ate Joy (manual), maria = Maria (story name), worker = Mang Tonyo, police = Officer Dela Cruz, doctor = Dr. Reyes (role presets), Noa narrates; 10 camera decisions (7 moves accepted, 3 holds); 0 body overlaps; QC warnings: P10 9% clipped highlights after correction, P10 (Noa CTA shot) visually similar to the CTA shots of two earlier videos. Contact sheet `flood-barrier-sheet.png`, snapshot `cast-snapshot.json`. | 440.0 s (voice 195.2, render stage 232.3, of which render 126.4) |
| Preview sheets | `make-characters-v53.cmd preview noa maria dr-reyes ...` (10 characters) | `out/v53-characters-20261127-212043/sheets/*.png` (front view, 6 expressions each) | 24 s |
| Line-up | `make-characters-v53.cmd lineup noa sam mia alex emma james maria ...` (15) | `out/v53-characters-20261127-212043/lineup/lineup.png` | 5 s |
| Action demo | `make-characters-v53.cmd demo officer-dela-cruz dr-reyes ben lola-ising mang-tonyo` | `out/v53-characters-20261127-212043/demo/character-demo.mp4` (30 s, silent) + `character-demo-contact.png`: walk-in, hand-over (envelope socket to socket), sit + serve (ladle), run, expressions / blink / lip sync; real M4 staging + production StoryScene + framing solver | 108 s (render 103 s) |
| Clearance check | `make-characters-v53.cmd clearance maria dr-reyes ... liza` (9) | `out/v53-characters-20261127-212043/clearance/clearance.json` - face zone (brows to chin) changed by hair + accessories: 0 px for 7 characters; 11 of 81,000 px (0.01%) for the two short-hair characters (anti-aliased temple corner of the outline, not on a brow, eye or mouth) | 110 s |
| Verification | `node v53/verify53.mjs` | M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, V5.3 19 - all pass; tsc m3-m7, v51, v52, v53 ok; baseline 3172/3172 unchanged; V4 at tag v4.2.1 (only the untracked instruction .txt files) | 268 s |
| **V5.3.1 new story (re-render)** | `make-video-v53.cmd --topic="Flood barrier" --lang=en --script-en=v53\input\flood-barrier.en.txt --approve --cast="clerk=Ate Joy" --allow-draft-characters --voice-from-en=out\v53-flood-barrier-en-20261127-132526 --no-history` | `out/v53-flood-barrier-en-20261129-094740/flood-barrier.mp4` - 37.70 s, 1080x1920, same approved narration, 0 silences, sync 0 ms (r 0.968), peak -2.5 dB, longest still 14 f; **0 QC warnings** (was 4); P10 MCU, 1.6% clipped; riverbank marks spaced | 244 s (render 126.5 s) |
| **V5.3.1 regression story** | `make-video-v53.cmd --topic="Unfinished bridge" --lang=en --script-en=v52\input\unfinished-bridge.en.txt --approve --voice-from-en=out\v52-unfinished-bridge-en-20261127-045541 --no-history` | `out/v53-unfinished-bridge-en-20261129-094340/unfinished-bridge.mp4` - 38.06 s, 1080x1920, 0 silences, sync 0 ms (r 0.97), peak -1.7 dB; **0 QC warnings** (V5.2 / V5.3 had 4); differs from V5.2 on purpose (see V5.3.1) | 240 s |
| V5.3.1 sheets / line-up / demo / clearance | `make-characters-v53.cmd preview noa maria ...`, `lineup ...`, `demo officer-dela-cruz dr-reyes ben lola-ising mang-tonyo`, `clearance maria ... liza` | `out/v53-characters-20261129-095210` (sheets), `-095235` (line-up), `-095240` (demo: every shot "QC clean"), `-095427` (clearance: **0 px** for all 9) | 25 / 5 / 107 / 115 s |
| V5.3.1 verification | `node v53/verify53.mjs` | M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, **V5.3 24** - all pass; tsc all ok; baseline 3172/3172 unchanged; V4 tag v4.2.1; freeze: all 246 V5.3 output files unchanged | 284 s |

## Tests
V5.3 suite (24, `v53/tests/v53.test.ts`; V5.3.1 added: new framing checks find what V5.1 left and the demo solves clean, face-hidden by prop, head point vs renderer geometry, short-server staging / no teleports / riverbank spacing, clip-safe exposure + QC-checked repetition variants): built-in values = V4 source; **Noa + the 5 V4 designs byte-identical to M3
RigSvg** on every 9th frame of 3 real stories (all actors); custom drawing hand sockets + height / body / squash
transforms identical to the rig; 13 kinds of malformed profiles; registry (stable id through rename, accent-insensitive
unique names, versions, approval only after preview, edit resets approval, built-ins read-only, Noa not duplicable, V4
duplicate -> custom); broken / invalid / mismatched library files; unknown names (suggestions, never Sam, renderer refuses
a missing snapshot); casting precedence, stability, selection pool, Noa fixed, one character per role, unknown roles,
--no-auto-cast; drafts / extra role slots / wardrobe validation; wardrobe change from its frame; planner fork = M7 on 3
real stories + new role nouns + "police officer" = one role; stage fork = M4 on 3 real stories; every age x stature fits
the drawing; staging with heavy / child / elderly bodies (heights, scales, hand-over gap >= both torsos); body-overlap
detection; QC face radius x head scale; every outfit / hair / accessory / build / age / skin / preset renders finite SVG;
production refuses unknown cast characters / bad syntax before any voice (exit 2, no output folder); preservation hashes.
Not unit-tested (checked by renders and by eye instead): the look of each drawing, demo motion quality.

## Limitations (honest)
- **Flat 2D only.** Front-facing cutouts on billboards; turning is a horizontal squash; no true side / back views, no 3D
  model, no turnaround sheets (the sheets say so). Arcs stay capped by the V5.1 flat-character rule.
- **One skeleton for every body.** Build changes the drawn torso width, limb weight and hand size, not bone lengths or
  shoulder positions; a heavy torso is drawn around the same shoulders. Age changes head scale, drawing height and world
  scale, not arm / leg proportions. Skirts and coats are rigid shapes (they do not swing with the legs).
- Fixed in V5.3.1 (see above): container in front of a short face, child cut by the edge, Maria behind the worker,
  child head centre, temple pixels, CTA clipping / repetition, lighting preset jumps. Still true: the new face-hidden
  check models characters as torso + head boxes and only the rice container, bucket and paper bag as solid props;
  hands, ladles and thin props may pass in front of a face for a moment. Spacing moves marks at most 0.2 m per
  character; arms of neighbouring characters can still touch. A repetition variant changes the shot size only.
  Body-overlap checks are warnings.
- Hair front edges of custom characters are V4 shapes raised slightly (a little different from the same hair on
  Mia / Alex / Sam). Duplicating a V4 design gives the nearest custom options (similar, not pixel-identical).
- Automatic casting knows only the role words listed above; a named character is cast by name only when a registry
  character has exactly that name. Roles beyond the five V4 designs must be filled by casting or the run stops.
- Wardrobe changes are explicit per role and shot only; the planner never changes clothes on its own.
- **Not done / not claimed**: I did not listen to the new narration (only automatic checks: alignment 98.2%, sync,
  silences, peak). Visual checks were the contact sheets, 5 full-resolution story frames, preview sheets, line-up and the
  demo contact sheet - not every frame. No native-speaker / cultural review of the traditional clothing drawings. The
  nine characters and both script approvals are Claude test material awaiting your review.

## Files
New: `make-video-v53.cmd`, `make-characters-v53.cmd`, `v53/` — `make53.mjs`, `produce53.mjs`, `render53.mjs` (generated
forks), `verify53.mjs`, `characters/{schema,presets,builtins,registry,casting,rolescan}.ts`, `characters/creator.mjs`,
`characters/library/*.json`, `characters/selection.json`, `planner/{lexicon53,autoPlan53}.ts`, `rig/{stage53,bodies}.ts`,
`qc/{framing53,plan53}.ts`, `render/{Character53,Preview53,Scene53,Player53,Root}.tsx`, `render/{cast53,index}.ts`,
`tools/{preview53,svgkit,hashcheck}.mjs`, `tools/fork-*.mjs` (regenerate every fork from the unchanged source by
counted exact replacements), `tools/regress/*`, `tests/v53.test.ts`, `input/flood-barrier.en.txt`, `public/` (copy of
V5.2 assets), `data/`, `history/`, `approvals/`, `verify/`, `README-v53.md`, `package.json`, `tsconfig.json`.
Modified existing files: **none** outside `v53/` (V5.3.1 changed only V5.3's own files; V5.3 frozen in `../noa-v53-freeze-20261129`).
