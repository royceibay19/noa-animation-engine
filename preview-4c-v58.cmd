@echo off
node --no-warnings --experimental-strip-types "%~dp0v58-phase4c\preview4c.mjs" %*
exit /b %errorlevel%
