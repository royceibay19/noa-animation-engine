@echo off
rem Noa V5.3 character creator - menu (no arguments) or: list, show, options, presets, create, edit, duplicate, preview, approve, select, lineup, demo, clearance
rem   make-characters-v53.cmd create --name="Maria" --presentation=female --skin=morena --hair=long --preset=teacher
rem   make-characters-v53.cmd preview maria
rem   make-characters-v53.cmd approve maria --by="your name"
rem Data: v53\characters\library\ (one JSON per character, versions appended). See v53\README-v53.md.
setlocal
cd /d "%~dp0"
node v53\characters\creator.mjs %*
exit /b %errorlevel%
