# V5.4 implementation plan (written after the inventory, before any V5.4 code)

## Inventory (what exists)
- Pipeline V5.3.1: `make-video-v53.cmd` → `v53/make53.mjs` (topic → language → script approval → casting) →
  `v53/produce53.mjs` (voice → transcript → M7 planner fork `autoPlan53` → casting → M1 validator → `stage53`
  (fork of M4 staging, profile bodies) → V5.1 camera selection (8 families + legacy) → hook → V5.3 QC
  (`framing53`/`plan53`) → `render53.mjs` (pixel QC, render, post-render QC, audio sync).
  Renderer: `v53/render/Scene53.tsx` (`SetFor` picks a set per location run) + `Player53.tsx`.
  V5.3 files are *generated forks* (`v53/tools/fork-*.mjs`, counted exact replacements of unchanged sources).
- Environments today (7 locations, `m4/rig/locations.ts` data + sets): barangay street doorstep (M3, one facade
  row), family kitchen (M3), government office (M4, boxes), flooded street / riverbank / bedroom (V4 sets),
  mind space (M4). V4 also has ClassroomSet / LivingRoomSet (not wired), a box `Vehicle` and `Building`
  (TrafficWorldPreview), `LandscapeDetails` (rain / wind / foliage), Geometry / ToonMaterial / SeededRandom.
- No pedestrians, no traffic, no sari-sari store, market, classroom, hospital, polling area or construction site in
  production; the planner rejects stories set there.
- QC knows character bodies and a few solid props as occluders; set geometry (walls, trees, signs, vehicles) is not
  modelled, so the camera is never checked against it.

## Approach (all new code in `v54/`; nothing outside `v54/` + `make-video-v54.cmd` is modified)
1. **Environment kit** `v54/env/kit.tsx`: shared geometries/materials, instanced repeated parts (windows, roof
   sheets, sidewalk slabs, leaves, rain), modules: house / store facade (door, windows with grilles, corrugated or
   tile roof, awning, generic shop signs), sidewalk + curb + open drainage with grates, utility poles + wires,
   trees / shrubs / potted plants with wind sway, furniture (desks, chairs, benches, counters, beds, shelves, stalls).
2. **Location families as data** `v54/env/families.ts`: a seeded generator per family returns ONE layout object used
   by the renderer, the staging library (marks, anchors, subjects, paths, entrance), the QC (collider boxes) and the
   living-world planner (sidewalk / lane paths). Families: barangay street (improved), sari-sari store, market,
   government office (improved), home kitchen (improved), classroom, hospital ward, polling area, riverbank (improved:
   embankment, debris, sign), flood-control construction (unfinished wall / bridge piers, rebar, stakes, barriers).
   Bedroom, flooded street and mind space are kept (legacy sets) and get colliders. Neutral generic signage only
   (no real seals, no factual claims).
3. **Living world** `v54/env/world.ts`: background pedestrians as extra performer actors (same rig, foot planting)
   on sidewalk paths, context activities (vendors, queue, patients), vehicles (jeepney / tricycle / car) on lanes;
   deterministic timing from the seed, spacing check pedestrians↔pedestrians and vehicles↔vehicles/people, kept away
   from the story marks and camera corridors; bounded counts per quality preset; distant extras drawn at lower
   texture resolution. Weather: rain, puddles with ripples, wind sway; continuity per location run.
4. **Cinematic** (`v54/qc/`): camera clearance against the layout colliders + moving vehicles (camera never inside or
   within the near-plane of geometry), line-of-sight checks for faces AND active props against set geometry and
   extras; fallback chain (solved move → hold → wider size → legacy framing) with a logged reason per shot; restrained
   fog per family for depth; extras/vehicles never in front of story faces. V5.1 families, selection, V5.3.1 exposure
   safeguards, hook, captions, CTA, music, SFX unchanged (forks). Staging fixes in a V5.4 stage fork: ladle path kept
   off the face, shoulder spacing.
5. **Production** `make-video-v54.cmd` → forks of make53/produce53/render53: planner fork with family cues read in
   context (entities, actions, negation: a negated/absent place is not used as the setting; "never finished" →
   unfinished construction state), `--env=v54|legacy` comparison mode, `--quality=draft|standard|high`, a
   deterministic seed (story text hash, or `--seed=`) and `env-manifest.json` in every output. Unknown actions /
   locations reported, script approval + language menu + casting unchanged, Tagalog voice stays paused.
6. **Performance**: measure CPU %, RAM (system + Chrome) and render time per preset; memory guard; concurrency 2.
7. **Tests / renders**: V5.4 suite; environment showcase (≥ 6 families); flood-barrier and unfinished-bridge with the
   approved narration bytes; one original test story in a new location (fresh English voice, approved settings,
   test-only approval); V5.3.1 vs V5.4 contact sheets + full-resolution frames; all prior suites + baselines;
   `README-v54.md`.

## Explicitly not in scope
3D character conversion, Tagalog voice, publishing / pushing, paid or downloaded assets.
