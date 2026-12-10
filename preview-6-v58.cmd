@echo off
rem NOA V5.8 Phase 6 - intelligent QC + generalization: any prepared story -> semantic plan -> sync -> bounded repair -> QA (classified)
rem -> render 540x960 30 fps (preview-6.mp4 narration only + preview-6-mix.mp4 Foley) with RUNNING / COMPLETE / FAILED / INTERRUPTED markers.
rem usage: preview-6-v58.cmd "<story folder>" [--plan-only] [--no-repair] [--no-foley] [--quality off^|low^|high] [--before ^<render dir^>]
rem exit codes: 0 complete, 2 usage / input, 3 blocking QC (no render), 4 render error, 5 output validation failed
rem prepare a new story first: node --no-warnings --experimental-strip-types v58-phase6\tools\prepare6.mjs --from "<out dir>" [--cast "<cast.json>"]
setlocal
if "%~1"=="" (
  echo usage: preview-6-v58.cmd "<story folder>" [--plan-only] [--no-repair] [--no-foley] [--quality off^|low^|high]
  exit /b 2
)
node --no-warnings --experimental-strip-types "%~dp0v58-phase6\preview6.mjs" %*
exit /b %ERRORLEVEL%
