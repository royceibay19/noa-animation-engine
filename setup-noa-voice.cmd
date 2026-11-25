@echo off
cd /d "%~dp0"
py -3.11 -m venv .noa-voice || exit /b 1
.noa-voice\Scripts\python.exe -m pip install --upgrade pip || exit /b 1
.noa-voice\Scripts\python.exe -m pip install kokoro==0.9.4 soundfile || exit /b 1
call generate-noa-voice.cmd
