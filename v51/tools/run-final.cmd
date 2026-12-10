@echo off
rem Final V5.1 renders with the final QC (after the occlusion-margin and real-wall fixes): demo, auto-camera comparisons,
rem and the new story re-using its freshly generated approved-settings voice (no second voice generation).
setlocal
pushd "%~dp0..\.."
node v51\demo51.mjs
call "%CD%\make-video-v51.cmd" m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history
call "%CD%\make-video-v51.cmd" stories\flood-story.txt --voice-wav=..\noa-engine\out\flood-story-1795637538330\narration.wav --voice-speech=timing\flood-story.speech.json --no-history
call "%CD%\make-video-v51.cmd" v51\input\unfinished-bridge.txt --voice-from=out\v51-unfinished-bridge-20261127-024152
popd
