@echo off
rem Noa V5.1 (cinematic camera) one-command production - separate from make-video-v5.cmd, which is unchanged.
rem   make-video-v51.cmd path\to\narration.txt [--camera=auto^|legacy^|hold^|SHOT:family[@intensity],...] [--camera-intensity=0.3..1.5]
rem                      [--hook-seconds=auto^|3..9] [--plan-only] [--no-history] [--voice-from=run-folder]
rem families: dolly-in dolly-out truck pan tilt pedestal arc crane hold.  Output: out\v51-*  (V5 writes out\m7-*).
rem Optional: set NOA_CONCURRENCY=1..4 (default 2, measured fastest on this PC; see m7\bench).
setlocal
cd /d "%~dp0"
if "%~1"=="" (
  echo usage: make-video-v51.cmd path\to\narration.txt [--camera=auto^|legacy^|hold^|SHOT:family[@intensity],...] [--camera-intensity=0.3..1.5] [--hook-seconds=auto^|3..9] [--plan-only]
  exit /b 2
)
node v51\produce51.mjs %*
exit /b %errorlevel%
