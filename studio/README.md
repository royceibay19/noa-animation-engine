# NOA Studio

Ask Claude for a new video: "Make a NOA Studio video about <topic>". Claude writes the script, you record it on elevenlabs.io, and send the MP3.

To render a video that already exists here again (from the `noa-v5-storyboard` folder, in PowerShell):

```powershell
node --no-warnings --experimental-strip-types studio\make.mjs turon "C:\path\to\voice.mp3" --hd
```

The finished video is in a new folder under `out\`, with a smaller `-small` copy.

Setting up on another PC: see `SETUP.md`.

For Claude: read `CATALOG.md` first. Tests: `node --no-warnings --experimental-strip-types --test studio/tests/*.test.mjs`.

To study a video and make your own version of it, say **ANALYZE REFERENCE VIDEO** and give the MP4. See `reference/README.md`.

## Cinematic Audio Director (audio/)

Gives a video its music, ambience, effects and pauses, timed to your narration. See [audio/README.md](audio/README.md).
