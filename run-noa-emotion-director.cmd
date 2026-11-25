@echo off
cd /d "%~dp0"
if not exist ".venv-chatterbox\Scripts\python.exe" exit /b 1
".venv-chatterbox\Scripts\python.exe" "noa-emotion-director.py" %*
exit /b %errorlevel%
