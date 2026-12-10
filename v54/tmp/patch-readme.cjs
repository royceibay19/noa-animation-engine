const fs = require('fs');
const f = 'v54/README-v54.md';
const lines = fs.readFileSync(f, 'utf8').split('\n');
const set = (startsWith, text) => {const i = lines.findIndex(l => l.startsWith(startsWith)); if (i < 0) throw Error(startsWith); lines[i] = text;};
set('| Environment showcase', '| Environment showcase (10 families, living world, day / night / rain / flood) | `out\\v54-showcase-20261129-194916\\showcase.mp4` (+ sheet, manifest, 4 full-res frames) | 40 s, 1080x1920, silent | render 133.8 s (9.0 fps); CPU avg ~20 %; RAM +1.0 GB |');
set('| Flood barrier', '| Flood barrier (approved narration bytes, V5.3.1 cast) | `out\\v54-flood-barrier-en-20261129-192847\\flood-barrier.mp4` | 37.70 s; **0 QC warnings / errors**; 0 silences; sync 0 ms; peak −2.4 dB | 254.6 s (render 136.5 s); CPU avg ~19 %; RAM +1.3 GB |');
set('| Unfinished bridge', '| Unfinished bridge (approved narration bytes) | `out\\v54-unfinished-bridge-en-20261129-193302\\unfinished-bridge.mp4` | 38.06 s; **0 warnings / errors**; sync 0 ms; peak −2.0 dB | 249.5 s (render 131.6 s) |');
set('| **New story "Short cup"**', '| **New story "Short cup"** (market + classroom; fresh voice, approved settings; TEST-ONLY approval) | voice generated in `out\\v54-short-cup-en-20261129-175144\\`; **final** (same voice bytes, fixed staging / framing): `out\\v54-short-cup-en-20261129-191354\\short-cup.mp4` | 34.82 s; 98.1 % words aligned; **0 QC warnings / errors** (first version: 9 warnings, see "Short-cup fixes"); sync 0 ms; peak −1.4 dB; 0 silences | 253.7 s (render 142.0 s); first run incl. voice 452.6 s (voice 178.9 s) |');
set('| V5.3.1 vs V5.4', '| V5.3.1 vs V5.4 | `out\\v54-compare-20261130b\\{flood-barrier,unfinished-bridge}\\compare-sheet.png` + `P01/P06/P09-v531.png / -v54.png` (final runs) | same shot moments, top V5.3.1 / bottom V5.4 | — |');
set('| Verification', '| Verification | `node v54\\verify54.mjs` | M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26, V5.2 15, V5.3 24, **V5.4 19** — all pass; tsc m3–m7, v51–v54 ok; baseline 4403/4403; backup 728/728; V4 tag v4.2.1 (untracked: only your instruction .txt files). After it, one data value changed (background sari-sari vendor spot, `world.ts`); the V5.4 suite was re-run: 19/19 | ~5 min |');
// flaws: replace the short-cup bullet
const i = lines.findIndex(l => l.startsWith('- **New story, market / classroom shots (9 QC warnings):**'));
let j = i + 1; while (j < lines.length && lines[j].startsWith('  ')) j++;
lines.splice(i, j - i, '- Short cup now passes QC with 0 warnings (see "Short-cup fixes"); the vendor / customer staging rules are verified on this story and by tests, not yet on many other counter scenes.');
// new section before "## Checks"
const k = lines.findIndex(l => l.startsWith('## Checks: exhaustive vs sampled'));
lines.splice(k, 0,
'## Short-cup fixes (9 QC warnings -> 0)',
'| warning | cause | fix (V5.4 only) |',
'|---|---|---|',
'| P03 / P07 vendor off screen, face cut, under captions; P08 vendor eye behind Lito | vendor got a front customer mark; hand-overs walked the receiver beside the giver (through the stall) | planner `positions54`: service roles (vendor, clerk, cashier, storekeeper) stand **behind the counter** where the counter lies between the customer marks and the back mark (market, sari-sari; the office already has every mark behind its counter); staging: a hand-over across a counter sends each person to the access point on **their own side**, ~0.4 m beside the giver\'s line, meeting over the counter, first spot where **both hands reach** (reach model); the hand-over waits for the receiver; nobody walks through the counter |',
'| P05 classroom: Lito off screen in an insert on the bag | "Lito counted again ... his bag" planned as count-money on a bag + INSERT framing | count-money needs coins / money (else inspect the object); actions on props are framed hands-and-face (MCU on the prop) instead of an insert; two or more people are never in a CU; a hand-over / offer between two people is an MS |',
'| P03 / P07 money hidden behind the stall | the short vendor carries props at chest height (0.70 m) - below the old 0.86 m stall, behind it | the slim front stall is a low 0.6 m vendor table, produce on the two outer trays, clear middle; per-section colliders at real heights; a held prop facing the receiver from the start of the hand-over; QC no longer counts the box a prop rests inside as hiding it (a table cannot hide what lies on it; a box in front still does - tested) |',
'| P06 low contrast (0.077) | pale market floor + walls | darker market floor with joints |',
'',
'Intermediate renders of this work (kept, not deleted): `out\\v54-short-cup-en-20261129-181104`, `-184154` (QC failed: the first counter attempt made it worse), `-184940`, `-185646`, `-190203`, `-190805`. Earlier V5.4 story / showcase runs and `out\\v54-compare-20261130` are also kept.',
'');
fs.writeFileSync(f, lines.join('\n')); console.log('ok');
