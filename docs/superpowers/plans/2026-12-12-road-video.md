# Road video and studio upgrade: build plan

Spec: `docs/superpowers/specs/2026-12-12-road-video-design.md` (approved 2026-12-12). Built inline in one session.

## Constraints
- 540x960 composition, 30 fps, HD = scale 2. No new packages. Studio imports nothing outside `studio/`.
- Turon must render as approved: new files or opt-in settings only.
- Voice is the user's ElevenLabs recording. Estimated word times are for pictures only.

## Review Focus
- A light or car asked for before its first change or after its path ends: holds the first or last state.
- Camera stops with equal times or a single stop: no NaN, camera holds.
- A recording whose wording differs from the script: already refused by `align` (existing test).
- Driver faces on a car heading up or down the screen: still face the camera.
- Turon scene times and pictures: unchanged (existing test plus picture compare).

## Task 1: traffic and camera logic, timing estimate
Files: `studio/lib/traffic.ts`, `studio/lib/path.ts`, `studio/engine/estimate.mjs`, `studio/tests/road.test.mjs`
- `lightAt(t, changes: [number, Lamp][]) -> Lamp`; `along(points: [x,z][], d) -> {x, z, heading}`; `smoothAt(t, stops) -> {pos, look}`; `estimate(script) -> Speech`.
- Tests first: held end states, passes through every stop without halting at it, estimate covers every script word in order.

## Task 2: road kit, gold light, guard vest
Files: `studio/parts/props/road.tsx`, `studio/parts/looks.tsx`; opt-in changes to `parts/set.tsx` (`Light` shadow size), `parts/stage.tsx` and `engine/types.ts` (`gold` grade), `lib/toon.ts` (`vest`).

## Task 3: the video folder and picture sheet (user checks here)
Files: `studio/videos/kanto/{script.txt,record.txt,story.ts,scenes.tsx,speech-estimate.json}`. All nine scenes, rough framing. Test: the story's phrases are all found in the estimate.

## Task 4 (after the user's pictures feedback): car interior and the unbroken opening, as a short clip
## Task 5: finish the scenes, sounds, catalog
## Task 6: render from the user's recording; user watches with sound
