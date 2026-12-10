@echo off
rem Noa V5.2 bilingual production (English / Tagalog / both) - separate from make-video-v5.cmd and make-video-v51.cmd (unchanged).
rem   make-video-v52.cmd                                   interactive menu: topic, language, scripts, approval, production
rem   make-video-v52.cmd --topic="..." --lang=en^|tl^|both --draft
rem   make-video-v52.cmd --topic="..." --lang=both --script-en=a.txt --script-tl=b.txt --approve --approve-tl-strings --voice-wav-tl=tl.wav
rem   make-video-v52.cmd --topic="..." --lang=en --script-en=a.txt --approved=v52\approvals\x.json
rem Outputs: out\v52-<story>-en-<time>\ and out\v52-<story>-tl-<time>\ (one MP4 per language). See v52\README-v52.md.
setlocal
cd /d "%~dp0"
node v52\make52.mjs %*
exit /b %errorlevel%
