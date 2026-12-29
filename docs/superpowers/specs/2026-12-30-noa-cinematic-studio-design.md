# Design: NOA Cinematic Studio V1

Approved 2026-12-30: approach A below, starting with the backup and the viewport.

## Why

The user wants to build scenes, place characters, control camera and light, time acting to narration, preview and render, in one professional dark interface, without editing code. It is an upgrade of NOA, not a new project.

## Approaches

- **A, chosen by the user: a new folder on the current engine** (`studio/cinematic/`). It uses today's cast, places, props and audio director, and opens V4 episodes. Cost: a new scene file format.
- B: build inside V4 (`noa-engine`). Already uses JSON, but the folder is frozen and lacks the newer cast and props.
- C: plan shots over pre-rendered Blender rooms, as in Lata. Closest to that look, but light and angle cannot change live.

## Rules

- `noa-engine` is read, never written. Earlier videos keep rendering exactly as before.
- Characters keep their designs. Noa stays a flat drawing unless the user approves a 3D one.
- One picture component draws both the live preview and the final render, so they cannot drift apart.
- No button without a working function. Panels appear in the phase that makes them work.
- No new packages. Remotion Player, Three.js and esbuild are already in `noa-engine/node_modules`.
- The camera holds still by default (constant motion made the user dizzy). Movement is always a choice.
- The live 3D look is the champorado look, not the Blender look of Lata and Tahian.

## The scene file

JSON, one file per video in `studio/cinematic/scenes/`. Times are whole frames at 30 FPS, and `fps`, `durationInFrames`, `startFrame` and `endFrame` mean what they mean in V4's `episode.json`. Frames inside a scene count from that scene's start.

```
{format, version, title, fps, durationInFrames, frame, speech, voice, captions,
 scenes: [{id, startFrame, endFrame, place, light, camera, actors[], props[]}]}
```

- An asset is named by the file and part it really is: `places/mexico#Basket` is `Basket` in `parts/places/mexico.tsx`. Nothing is invented, and the Phase 4 scan uses the same names.
- Names starting with `v4:` are drawn by V4's own code: `v4:flood`, `v4:sam`.
- Unknown names, gaps between scenes and bad numbers are refused with a message that says where.
- A V4 episode is converted when it is opened. Defaults that V4 fills in by itself (props, companions, camera) are written out. The V4 file is not changed.

## Phases

0. Safety: backup, commit, type-check, reference pictures.
1. Scene file and live viewport, V4 episodes.
2. Interface, camera and light.
3. Cinematic look.
4. Asset Explorer.
5. Characters and props, saving, undo.
6. Timeline and sound.
7. 9:16 and 16:9, resolution, Render button.

The user approves each phase before the next one starts. Phases 0 and 1 were approved together.

## Phase 1 in detail

| File in `studio/cinematic/` | Job |
|---|---|
| `names.ts` | The names a scene file may use |
| `format.ts` | Types, checking, which scene is on |
| `v4import.ts` | V4 episode to scene file |
| `cinema.tsx` | The picture: used by preview and render |
| `world.tsx`, `v4.tsx` | Draw studio scenes and V4 scenes |
| `load.mjs` | Reads a file with its word times |
| `serve.mjs`, `app/` | The local page: open, play, pause, reset, scrub |
| `render.mjs` | Pictures and silent video from a scene file |

The page is served to this PC only (127.0.0.1).

Shared files changed: `parts/set.tsx` and `parts/person3d.tsx` (they called a function that throws inside a live player) and `engine/render.mjs` (one optional setting). Older videos must give the same pictures afterwards.

**Done when:** the same frame from the preview and from the renderer match, an imported V4 frame matches V4's own render, older frames are unchanged, and the type-check and all tests pass.

**Not in Phase 1:** camera, light and look controls, editing, saving, 16:9, and finished videos with sound.
