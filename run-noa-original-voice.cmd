@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv-chatterbox\Scripts\python.exe" (
 echo Chatterbox environment not found.
 exit /b 1
)
".venv-chatterbox\Scripts\python.exe" "%~dp0noa-original-voice.py" %*
exit /b %errorlevel%
