# Barangay acting: build plan

Spec: docs/superpowers/specs/2026-12-10-noa-barangay-acting-design.md (approved 2026-12-10).
All code in v58-phase7/stick/. Test: `node --no-warnings --test --experimental-strip-types "v58-phase7/stick/tests/*.test.mjs"`.
Never edit v54/, v57/, earlier v58-* folders or the approved narration. Each task ends with a clip for the user.

## Task 1: the barangay
- `barangay.ts`: SPOTS (work x0, house x4.5, street x9, store x13.5, booth x18), HALF 1.7, tourAt(t) -> {x, spot, moving}.
- `BarangaySet.tsx`: ground, five places (open fronts), PhStreet reused for the street; signs from SPOTS with logos.
- Composition NOA-Barangay + tools/tour.mjs renders the camera tour.
- Tests: tests/barangay.test.mjs (order, no overlap, tour visits all with no jumps, every sign has its own logo).

## Task 2: actors
- Scene list with `actors` (who, from, to, action, face) and `lines` (speaker, text); cast Noa, Jun, Liza, Bea, Aling Nena, Rico.
- Walk with gait.ts, face the speaker, only the speaker's mouth moves, Noa looks at the camera and nobody looks at Noa.
- Clip: scenes 4 and 5 of the script.

## Task 3: the whole story, silent with captions (speaker names), money cards.

## Task 4: one WAV aligned to the lines (labels stripped), music, loudness, final checks.
