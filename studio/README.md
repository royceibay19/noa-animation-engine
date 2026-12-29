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

## Cinematic Studio (cinematic/)

`cinematic-studio.cmd` (in the folder above) opens the studio page at http://127.0.0.1:4747, on this PC only. It opens scene files from `cinematic/scenes/` and V4's `episode.json`, and plays them with the same picture code as the final render. Design and phases: `docs/superpowers/specs/2026-12-30-noa-cinematic-studio-design.md`.

```
node --no-warnings --experimental-strip-types studio\cinematic\render.mjs sample-champorado --still 60,300 [--hd]
node --no-warnings --experimental-strip-types studio\cinematic\render.mjs sample-champorado --video [--from 385 --to 444] [--hd]    silent for now
node --no-warnings --experimental-strip-types studio\cinematic\check-preview.mjs     proves the live page and the render are the same picture
node --no-warnings --experimental-strip-types studio\cinematic\scan.mjs              lists all assets, and what is missing, new or double
node --no-warnings --experimental-strip-types studio\cinematic\previews.mjs [--all]  takes the pictures of new or changed assets and measures them
node --no-warnings --experimental-strip-types studio\cinematic\check-app.mjs         uses every control on the page, saves and reopens (on copies)
node ..\noa-engine\node_modules\typescript\bin\tsc -p studio\tsconfig.json           type check
```

The panel on the left is the Asset Explorer: every character, place, prop, texture and material the project really has, with a picture. "Add to scene" puts it in a free spot the camera sees (small things on a table when there is one); "In scene" lists what is there, removes things and shows the asset check (missing, new, double). Materials and the finished background pictures are only to look at. Moving, turning and sizing by hand comes in Phase 5.

The panel on the right sets the camera, light, look and render settings of the scene that is on; only the quality is for the whole video. The look is a filter over the finished 3D picture (`cinematic/look.tsx`), so captions keep their own colours, and a scene without look settings is drawn exactly as before. On the floor plan, drag the camera to walk around the characters and drag the cross to look somewhere else. **Save** (or Ctrl+S) writes a scene file named after its title: a new title makes a new file, the same title updates it and keeps the version before in `cinematic/scenes/history/`. Another scene file is never replaced, and V4's own episode is saved as a copy.

The live page builds every scene once before Play is enabled (up to 8 scenes at a time). Very detailed places, such as the Mexico plaza, play slowly there (about 6 pictures a second); the render is not affected.
