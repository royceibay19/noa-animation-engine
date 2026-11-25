@echo off
setlocal
cd /d "%~dp0"
".venv-chatterbox\Scripts\python.exe" "%~dp0noa-permanent-voice.py" %*
exit /b %errorlevel%
