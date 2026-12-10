@echo off
rem NOA V5.8 Phase 5 - advanced visual synchronization: meaning-word anchors, feasible action timing, narrator timing, sync QC + manifest,
rem render (narration-only preview-5.mp4) + optional synthesized Foley / ambience mix (preview-5-mix.mp4) + anchor sheets
rem options: --plan-only  --no-foley  --quality off^|low^|high  --before ^<4F render dir^>  --lang en^|tl
node --no-warnings --experimental-strip-types "%~dp0v58-phase5\preview5.mjs" %*
