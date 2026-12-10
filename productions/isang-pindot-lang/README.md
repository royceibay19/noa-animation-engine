# Isang Pindot Lang, Baon ka na sa Utang (Kuwento ni Jun)

The production style to reuse for new videos.

## The look
- Noa and the cast as big-head stickmen with moreno skin (`v58-phase7/stick/noa.ts`)
- One connected 3D barangay with trees, sky and vehicles (`v58-phase7/stick/BarangaySet.tsx`)
- Characters act; money cards and every spoken word appear on screen
- Camera goes to whoever Noa names, and swings from their side round to their front
- Background music and small sound effects made by code

## Files
| What | Where |
|---|---|
| Story (scenes, camera, acting) | `v58-phase7/stick/stories/kuwento-ni-jun.json` |
| Script | `v58-phase7/stick/stories/noa-kuwento-ni-jun.txt` |
| Word timing | `v58-phase7/stick/stories/noa-kuwento-ni-jun.speech.json` |
| Noa's voice (ElevenLabs) | `noa-voice.mp3` in this folder |
| Thumbnail | `thumbnail.png` in this folder |
| Finished video | the GitHub release "Isang Pindot Lang" (too big for the code folders) |

The released video was rendered before the new camera moves. Rendering again uses the new camera.

## Make the video again
```
cd /d D:\noa-animation-engine-28sec\noa-v5-storyboard
ffmpeg -i "productions\isang-pindot-lang\noa-voice.mp3" -ac 1 -ar 44100 -c:a pcm_s16le "%TEMP%\noa-voice.wav"
node --no-warnings --experimental-strip-types v58-phase7\stick\tools\narrated.mjs "%TEMP%\noa-voice.wav"
```
