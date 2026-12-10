@echo off
node --experimental-strip-types "%~dp0v58-phase3-fix\repair.cjs" --test %*
exit /b %errorlevel%
