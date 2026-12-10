@echo off
rem Noa V5.4 production with the cinematic environment engine - separate from make-video-v5/v51/v52/v53.cmd (unchanged).
rem   make-video-v54.cmd                                  interactive menu: topic, language, scripts, approval, casting, production
rem   make-video-v54.cmd --topic="..." --lang=en --script-en=a.txt --approve [--env=v54^|legacy] [--quality=draft^|standard^|high] [--seed=N]
rem                      + all V5.3 options (--cast, --wardrobe, --camera, --voice-from-en, --no-history, --plan-only ...)
rem Outputs: out\v54-^<story^>-^<lang^>-^<time^>\ with env-manifest.json. See v54\README-v54.md.
setlocal
cd /d "%~dp0"
node v54\make54.mjs %*
exit /b %errorlevel%
