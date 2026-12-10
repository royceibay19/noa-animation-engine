@echo off
rem V5.1 comparison renders from EXISTING approved narration (no new voice). V5 camera (--camera=legacy) vs V5.1 auto camera,
rem identical everything else; --no-history so both variants get the same hook and history is not touched.
setlocal
pushd "%~dp0..\.."
call "%CD%\make-video-v51.cmd" m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history --camera=legacy
call "%CD%\make-video-v51.cmd" m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history
call "%CD%\make-video-v51.cmd" stories\flood-story.txt --voice-wav=..\noa-engine\out\flood-story-1795637538330\narration.wav --voice-speech=timing\flood-story.speech.json --no-history --camera=legacy
call "%CD%\make-video-v51.cmd" stories\flood-story.txt --voice-wav=..\noa-engine\out\flood-story-1795637538330\narration.wav --voice-speech=timing\flood-story.speech.json --no-history
popd
