@echo off
node --experimental-strip-types "%~dp0v58-phase3c1\preview.cjs" --render %*
exit /b %errorlevel%
