@echo off
node --no-warnings --experimental-strip-types "%~dp0v58-phase4d\preview4d.mjs" %*
exit /b %errorlevel%
