@echo off
setlocal
cd /d "%~dp0"
node v57\make56.mjs %*
exit /b %errorlevel%
