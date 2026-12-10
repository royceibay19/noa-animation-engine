@echo off
node --experimental-strip-types "%~dp0v58-phase3b\advanced.cjs" --preview %*
exit /b %errorlevel%
