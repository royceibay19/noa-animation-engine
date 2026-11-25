# Noa Animation Engine — V4.0

**Fully automated script-to-video production** for vertical (1080×1920, 30 FPS) cartoon shorts.
Write a story in a text file → the engine generates Noa's voice, transcribes word timings,
plans the scenes, type-checks the code and renders a finished MP4.

Built with [Remotion](https://www.remotion.dev/) 4, React 18, Three.js / React Three Fiber,
plus local Python tools: **Chatterbox** (voice) and **faster-whisper** (word timing).

> **Private project.** This repository is private. No open-source license has been granted.
> All rights reserved by the owner.

---

## 1. Requirements

| Tool | Version | Used for |
|---|---|---|
| Windows 10/11 | — | All scripts are `.cmd` / PowerShell |
| [Node.js](https://nodejs.org/) | LTS (18+) | Remotion engine |
| [Python](https://www.python.org/downloads/) | **3.11** (3.11.9 tested) | Voice + speech sync |
| Google Chrome | any recent | Rendering (`C:\Program Files\Google\Chrome\Application\chrome.exe`) |
| [Git](https://git-scm.com/) + [GitHub CLI](https://cli.github.com/) | any recent | Backups (`save.cmd`) |

Node packages are pinned in `package.json` (`remotion` / `@remotion/cli` / `@remotion/three` 4.0.300,
`three` 0.170.0, `@react-three/fiber` 8.17.10, `typescript` 5.7.3).

Python packages are pinned in:

| File | Environment folder | Purpose |
|---|---|---|
| `requirements-chatterbox.txt` | `.venv-chatterbox` | Noa's permanent Chatterbox voice |
| `requirements-sync.txt` | `.venv-sync` | faster-whisper word timings |
| `requirements-kokoro.txt` | `.noa-voice` | Older Kokoro voice (optional) |

---

## 2. Installation (new PC or after restore)

Open PowerShell in the project folder:

```powershell
npm install
```

```powershell
py -3.11 -m venv .venv-chatterbox
.venv-chatterbox\Scripts\python.exe -m pip install -r requirements-chatterbox.txt
```

```powershell
py -3.11 -m venv .venv-sync
.venv-sync\Scripts\python.exe -m pip install -r requirements-sync.txt
```

Optional (old Kokoro voice): `setup-noa-voice.cmd`

The first voice / transcription run downloads the AI models automatically (several GB).
They are stored in your user cache folder, **not** in this repository.

Check the engine:

```powershell
npx tsc --noEmit
```

---

## 3. Making a video

1. Write your narration in a text file, e.g. `my-story.txt` (one short line per sentence).
2. Run:

```powershell
.\make-video.cmd my-story.txt
```

The pipeline (`noa-produce-v400.cjs`) runs these steps:

| Step | What happens | Tool |
|---|---|---|
| 01 Voice generation | Text → `public/noa-permanent-preview/narration.wav` | `noa-permanent-voice.py` (Chatterbox) |
| 02 Speech recognition | Word timings → `src/speech-v3968.json` | `noa-transcribe-v400.py` (faster-whisper) |
| 03 Scene planning | Scenes → `src/automatic-direction.json` | `noa-plan-scenes.cjs` |
| 04 TypeScript check | `tsc --noEmit` | TypeScript |
| 05 Rendering | → `out/<story>-<time>/video.mp4` | Remotion `AutomaticDirectorPreview` |

Each run creates its own folder in `out/` with `video.mp4`, `script.txt`, the generated data and
`report.json`. The original voice / timing / plan files are **backed up and restored automatically**,
even if a step fails.

### Permanent voice settings (do not change)

Stored in `noa-permanent-profile.json`:

| Setting | Value |
|---|---|
| exaggeration | **1.10** |
| cfg_weight | **0.40** |
| speed | **0.80×** |

### Studio / previews

```powershell
npm run start
```

Opens Remotion Studio. Useful compositions: `AutomaticDirectorPreview` (the automated video),
`NoaEpisode`, `FinalProductionPreview`, `SynchronizedProductionPreview`, `WeatherDetailPreview`,
`WaterPreview`, `RiverbankPreview`, `DestructionPreview`, `CrowdPreview`, `ActionPreview`,
`EnvironmentPreview`, `WorldPreview`, `CharacterDesigner`.

Manual renders: `npm run preview` (quick test) · `npm run render` (`NoaEpisode` → `out/episode.mp4`).

---

## 4. Project layout

```
make-video.cmd            One-command production (story.txt -> MP4)
noa-produce-v400.cjs      Production pipeline
noa-plan-scenes.cjs       Automatic scene planner
noa-permanent-voice.py    Chatterbox voice (uses noa-permanent-profile.json)
noa-transcribe-v400.py    faster-whisper word timings
install-*.cjs, fix-*.cjs  Version upgrade/patch scripts (history of the engine)
save.cmd / save-to-github.ps1   Safe GitHub backup
src/
  Root.tsx                All compositions
  Episode.tsx, StoryDirector.ts, episode.json, speech*.json, automatic-direction.json
  ActionEngine, DestructionEngine, WaterInteraction, WeatherDirector, WeatherAssets,
  SceneEffects, SubtitleEngine, LightingSystem, AudioEngine, SceneTransition
  characters/noa/         Noa (2D/hybrid), FacialExpression, BodyExpression
  environments/sets/      Bedroom, Classroom, LivingRoom, FloodedStreet, Riverbank
  environments/           GlobalGraphics, procedural dressing, furniture, toon materials
  world/                  Persistent world, cinematic camera director, supporting cast
public/                   Narration, music.mp3, rain.mp3, thunder.mp3, voice previews
```

---

## 5. Backups

Save your work to the private GitHub repo with one command:

```powershell
.\save "what I changed"
```

With a new version number:

```powershell
.\save "what I changed" v4.0.1
```

The script: checks the repo is still **private**, refuses if GitHub has newer commits (never
force-pushes), blocks secrets / API keys / files over 50 MB / AI models / Python environments,
runs `tsc --noEmit`, **shows the file list and asks y/n**, commits, pushes, and verifies that
GitHub matches your PC.

### Not stored in GitHub (stays on your PC)

| Excluded | How to get it back |
|---|---|
| `node_modules/` | `npm install` |
| `.venv-chatterbox/`, `.venv-sync/`, `.noa-voice/` | Section 2 |
| AI model files (`*.pt`, `*.safetensors`, …) | Downloaded automatically on first run |
| `out/`, `*.mp4` | Re-render |
| `backups/`, `backup-*/`, `*.bak` | Local safety copies only |
| `.env`, keys, credentials | Never uploaded |

---

## 6. Restoring

**On a new PC:**

```powershell
gh repo clone royceibay19/noa-animation-engine
```

Then follow section 2.

**Go back to an older version (look only):**

```powershell
git checkout v2.7.7
```

Return to the latest:

```powershell
git checkout main
```

**Undo local changes to one file** (restores the last saved version):

```powershell
git checkout -- src/Episode.tsx
```

Versions: `v2.7.7` (first backup), `v4.0.0` (automated script-to-video production).
