@echo off
rem Opens NOA Cinematic Studio in the browser. Keep the window open while you work.
node --no-warnings --experimental-strip-types "%~dp0studio\cinematic\serve.mjs" --open %*
if errorlevel 1 pause
