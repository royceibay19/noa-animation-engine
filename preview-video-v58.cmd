@echo off
node --experimental-strip-types "%~dp0v58-phase3c\preview.cjs" --render %*
exit /b %errorlevel%
