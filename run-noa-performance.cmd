@echo off
cd /d "%~dp0"
if not exist ".venv-chatterbox\Scripts\python.exe" exit /b 1
".venv-chatterbox\Scripts\python.exe" "noa-performance-director.py" %*
exit /b %errorlevel%
