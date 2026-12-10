@echo off
node --no-warnings --experimental-strip-types "%~dp0v58-phase4b\preview4b.mjs" %*
exit /b %errorlevel%
