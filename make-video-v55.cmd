@echo off
rem Noa V5.5 - natural locomotion + animal system. Separate from make-video-v5/v51/v52/v53/v54.cmd (unchanged).
rem   make-video-v55.cmd                                  interactive menu: topic, language, scripts, animal preview, approval, casting, production
rem   make-video-v55.cmd --topic="..." --lang=en --script-en=a.txt --approve [--animals=auto^|off] [--animal-design=dog1=dog-black]
rem                      [--animal-remove=dog1] [--wildlife] [--turn-art=draft] [--plan-only] + all V5.4 options
rem Outputs: out\v55-^<story^>-^<lang^>-^<time^>\ with animal-manifest.json. See v55\README-v55.md.
setlocal
cd /d "%~dp0"
node v55\make55.mjs %*
exit /b %errorlevel%
