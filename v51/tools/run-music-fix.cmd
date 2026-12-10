@echo off
rem Re-render after the V5.1 music-start shift (existing approved narration / the new story's fresh voice; no new voice).
setlocal
pushd "%~dp0..\.."
call "%CD%\make-video-v51.cmd" m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history --camera=legacy
call "%CD%\make-video-v51.cmd" m7\input\unpaid-fee.txt --voice-from=out\m7-unpaid-fee-20261126-200033 --no-history
call "%CD%\make-video-v51.cmd" stories\flood-story.txt --voice-wav=..\noa-engine\out\flood-story-1795637538330\narration.wav --voice-speech=timing\flood-story.speech.json --no-history
call "%CD%\make-video-v51.cmd" v51\input\unfinished-bridge.txt --voice-from=out\v51-unfinished-bridge-20261127-024152
popd
