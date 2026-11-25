@echo off
setlocal
cd /d "%~dp0"
node noa-produce-v400.cjs %*
exit /b %errorlevel%
