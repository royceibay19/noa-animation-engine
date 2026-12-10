@echo off
rem Noa V5 (M7) one-command production: make-video-v5.cmd path\to\narration.txt [--hook-seconds=auto^|3..9] [--plan-only]
rem Raw English narration -> approved Noa voice -> automatic storyboard -> staging -> hook -> QC -> 1080x1920 MP4 in out\m7-*.
rem Optional: set NOA_CONCURRENCY=1..4 (default 2, measured fastest on this PC; see m7\bench).
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  echo usage: make-video-v5.cmd path\to\narration.txt [--hook-seconds=auto^|3..9] [--plan-only]
  exit /b 2
)
node m7\produce.mjs %*
exit /b %errorlevel%
