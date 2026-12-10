@echo off
rem Noa V5.6 - visible cinematic narrator. Separate from make-video-v5/v51/v52/v53/v54/v55.cmd (unchanged).
rem   make-video-v56.cmd                                  interactive menu (same as V5.5)
rem   make-video-v56.cmd --topic="..." --lang=en --script-en=a.txt --approve [all V5.5 options]
rem Noa is visible while the narration plays: in the scene, as the story actor, or in a small fallback inset.
rem Outputs: out\v56-^<story^>-^<lang^>-^<time^>\ with narrator.json and narrator-qc.json. See v56\README-v56.md.
setlocal
cd /d "%~dp0"
node v56\make56.mjs %*
exit /b %errorlevel%
