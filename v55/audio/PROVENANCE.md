# V5.5 animal sounds and artwork - provenance

## Sounds
- Generator: `v55/audio/animals-synth.mjs` (`node v55\audio\animals-synth.mjs`).
- Every file is synthesized from code (pulse and noise sources, formant filters, pitch / amplitude contours).
  No recordings, no samples, no downloads, no third-party material, no paid service.
- Licence: CC0-1.0 (created by this project's code), so usable commercially.
- Output: `v55/public/sfx/animals/*.wav` + `manifest.json` (duration, peak, RMS, SHA-256 per file; hashes are tested).
- Files: dog_bark, puppy_yip, dog_whimper, cat_meow, cat_purr, hen_cluck, rooster_crow, bird_chirp, wing_flap,
  cow_moo, carabao_low, pig_oink, goat_bleat, birds_ambience.
- **Not auditioned.** Claude measured the files but did not listen to them. Whether each one sounds like its animal
  is unverified and needs your ears.

## Artwork
- `v55/render/AnimalArt55.tsx` (animals), `v55/render/Character55.tsx` (`TurnSvg`: three-quarter / profile / back),
  `v55/render/props55.tsx` (food bowl). Original procedural SVG written for this project; no external assets.
- **All of it is DRAFT and not approved.** Turn artwork is off unless `--turn-art=draft` is passed.
