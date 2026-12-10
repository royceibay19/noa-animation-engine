@echo off
node --experimental-strip-types "%~dp0v58-phase3\physical.cjs" --preview %*
exit /b %errorlevel%
