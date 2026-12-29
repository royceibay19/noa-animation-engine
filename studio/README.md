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
node --no-warnings --experimental-strip-types studio\cinematic\render.mjs sample-champorado --video [--from 385 --to 444] [--hd]    with its sound
node --no-warnings --experimental-strip-types studio\cinematic\check-preview.mjs     proves the live page and the render are the same picture
node --no-warnings --experimental-strip-types studio\cinematic\scan.mjs              lists all assets, and what is missing, new or double
node --no-warnings --experimental-strip-types studio\cinematic\previews.mjs [--all]  takes the pictures of new or changed assets and measures them
node --no-warnings --experimental-strip-types studio\cinematic\check-app.mjs         uses every control on the page, saves and reopens (on copies)
node ..\noa-engine\node_modules\typescript\bin\tsc -p studio\tsconfig.json           type check
```

The panel on the left is the Asset Explorer: every character, place, prop, texture and material the project really has, with a picture. "Add to scene" puts it in a free spot the camera sees (small things on a table when there is one); "In scene" lists what is there, removes things and shows the asset check (missing, new, double). Materials and the finished background pictures are only to look at.

Click a character or thing in the picture to pick it, or use "In scene" or the floor plan in the **Object** tab. Drag it to move it over the floor; the three round handles lift, turn and size it. The Object tab does the same with sliders, and has "Set down" (onto the table, crate or floor below), "Copy", "Remove" and "Reset object". What stands on a table moves with it, and someone who walks takes the whole path along. The box and handles are only on the page, never in the picture (`cinematic/app/hands.tsx`); the calculations are in `cinematic/place.ts`. Escape lets go, Delete removes.

The **timeline** at the bottom has a row for scenes, camera, the face and body of the picked character, mouth, narration, music, places and effects. Click something to open its controls on the right; drag it, or drag its edges, to another moment (it catches on words, cuts and the playhead; hold Alt to stop that; arrow keys move one frame, Delete takes it out). "Smaller" folds it to the scenes, Zoom shows the words. The narration is the clock: when a cut moves, or a scene is split or removed, everyone's acting stays on the words it was on and the length of the video stays the same. Only the end of the last scene changes the length. Scenes cannot change places, as the narration is one recording. The calculations are in `cinematic/timing.ts`.

New in a scene file, all optional: `sound` (levels, music, places, effects), `leave` (when someone sets off), a lens for one camera shot (`fov`), and `part` (written by Split, so breathing and rain run on over the cut). A pose that is halfway a change (a third of a second) at a split is finished at once.

**Sound** is made by one mixer (`cinematic/mix.py`, with the recipe and library of `audio/`): the page plays the same WAV that the finished video gets. A file without `sound` keeps its narration as recorded. With sounds, the voice, music and effects are balanced and the whole is brought to -15 LUFS. "Suggest sound" asks the audio director, without writing in its history. The mixes are kept in the temporary folder `noa-cinematic-sound` (the newest 16).

**Undo** and **Redo** (Ctrl+Z, Ctrl+Y) cover every change to the scene file: things, camera, light, look, render settings and quality, up to 200 steps, also after saving. One drag is one step. If the change was in another scene, the page goes there. Reloading the page or opening another file starts a new history.

The panel on the right sets the camera, light, look and render settings of the scene that is on; only the quality is for the whole video. The look is a filter over the finished 3D picture (`cinematic/look.tsx`), so captions keep their own colours, and a scene without look settings is drawn exactly as before. On the floor plan, drag the camera to walk around the characters and drag the cross to look somewhere else. **Save** (or Ctrl+S) writes a scene file named after its title: a new title makes a new file, the same title updates it and keeps the version before in `cinematic/scenes/history/`. Another scene file is never replaced, and V4's own episode is saved as a copy.

The live page builds every scene once before Play is enabled (up to 8 scenes at a time). Very detailed places, such as the Mexico plaza, play slowly there (about 6 pictures a second); the render is not affected.
