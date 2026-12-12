# NOA Studio: one place to make videos in the new style

Date: 2026-12-12. Status: waiting for your approval.

## What you asked for

"I really want this to be in my engine and do lot of video like this." You will ask me each time you want a new video.

## What you will do for each new video

1. Tell me the topic.
2. I write the Tagalog script with expression tags.
3. You record it on elevenlabs.io and send me the MP3.
4. I arrange the scenes using the studio, check test pictures, and render.
5. You get the HD video (1080x1920) and a smaller copy to preview.

## Goals

- A new video reuses the same cast, places, props, camera moves, captions and sounds as the turon and heist videos.
- Only things a story has never needed before are drawn new, and they stay in the studio for next time.
- One command turns a script, scenes and an MP3 into the finished video.

## Not included for now

- Making a video without me (no story-file editor or app).
- Thumbnails and post captions (you can still ask for them per video).
- Automatic voice. Only your recording is used.
- Uploading or posting anywhere.
- Changing any finished video or its folder.

## Ways to build it

| Way | Good | Bad |
|---|---|---|
| **A. One studio folder, with copies of the proven parts (my pick)** | Old videos cannot break; everything is in one place | More moving work up front |
| B. A studio that borrows from the old video folders | Less work now | Parts stay scattered; changing one can break an old video |
| C. Copy the last video folder each time | Nothing to build | Copies drift apart and fixes are lost |

## What goes in the studio (`noa-v5-storyboard/studio/`)

- **Cast:** Noa, Aling Nena, school girl, office worker, guard, boss, dealer, hacker, with all faces and arm poses.
- **Places:** Aling Nena's store, street, kitchen, market stall, school, office, bank vault, night scene. Each is one ready piece a scene can drop in.
- **Props:** everything from the turon and heist videos.
- **Effects:** camera moves and jump cuts, banners, stickers, pop-ups, yellow key-word captions, sound effects and music.
- **Videos:** `studio/videos/<name>/` holds that video's script, scene list and scenes. The turon video is the first one and the model to start from.
- **A list for me** (`studio/CATALOG.md`): what exists and how to use it, so later sessions reuse instead of redrawing.

## The one command

`node studio/make.mjs <video name> "<voice.mp3>" [--hd]`

It converts the MP3, finds the time of each word (offline, on your PC), matches the words to the script, places the scenes, renders, mixes the sound and sets the loudness. Output goes to a new folder under `out/`. It stops with a clear message if the recording does not match the script (less than 80% match) or a scene's starting words are never said.

## Rules that carry over

- Free local tools only. Voice stays 16-bit WAV inside the pipeline; audio is encoded at 128k.
- Finished videos, earlier folders and earlier outputs are never edited or deleted.
- Food sits on a banana leaf, hands connect to arms, Aling Nena has grey hair.
- No real bank brands or real people on screen.

## How we know it works

1. The turon video, rebuilt from the studio with your same voice file, looks like the one you approved.
2. The word timing made by the one command is close enough that captions and cuts land on the right words.
3. The studio imports nothing from the older video folders.
4. Then your next topic is the first real new video.

## Left to the builder

File names inside the studio, how the shared places are split up, and the test list.
