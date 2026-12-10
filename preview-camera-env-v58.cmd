@echo off
node --no-warnings --experimental-strip-types "%~dp0v58-phase3c2\preview.cjs" --render %*
exit /b %errorlevel%

