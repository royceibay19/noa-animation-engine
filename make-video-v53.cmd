@echo off
rem Noa V5.3 production with custom characters - separate from make-video-v5/v51/v52.cmd (unchanged).
rem   make-video-v53.cmd                                  interactive menu: topic, language, scripts, approval, casting, production
rem   make-video-v53.cmd --topic="..." --lang=en --script-en=a.txt --approve [--cast="maria=dr-reyes,clerk=sam"] [--wardrobe="maria@P05=filipiniana"]
rem                      [--no-auto-cast] [--allow-draft-characters] [--plan-only] + all V5.2 options
rem Characters: make-characters-v53.cmd. Outputs: out\v53-<story>-<lang>-<time>\. See v53\README-v53.md.
setlocal
cd /d "%~dp0"
node v53\make53.mjs %*
exit /b %errorlevel%
