@echo off
rem NOA make-video-v58 (V5.8 Phase 7): approved narration -> 1080x1920 30 fps videos. Help: make-video-v58.cmd --help
rem Paths may be relative to the folder you run this from, or absolute; quote paths that contain spaces.
setlocal
set "NOA_CWD=%CD%"
cd /d "%~dp0"
node --no-warnings --experimental-strip-types v58-phase7\make7.mjs %*
exit /b %ERRORLEVEL%
