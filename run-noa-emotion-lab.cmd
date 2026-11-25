@echo off
cd /d "%~dp0"
if not exist ".venv-chatterbox\Scripts\python.exe" (
 echo Missing Chatterbox environment. Place these files in your Noa project folder.
 exit /b 1
)
".venv-chatterbox\Scripts\python.exe" "noa-emotion-lab.py"
if errorlevel 1 exit /b 1
explorer "%CD%\public\noa-emotion-lab"
