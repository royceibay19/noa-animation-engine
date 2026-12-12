# Setting up NOA Studio on a PC (or restoring it)

The repository holds the studio's code, drawings, story files and scripts. It does **not** hold recordings or finished videos (`out/` is left out), so keep your MP3s and videos somewhere safe too.

## Versions it was built with (Windows 10)

- Node.js 26.13 and FFmpeg 9.1, both on the PATH
- Google Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe`
- Python 3.11 with `faster-whisper` 1.2.1 (model `medium`)

## Folder layout

The studio looks for its tools next to the project, in a folder called `noa-engine`:

```
<any folder>\
  noa-engine\
    node_modules\
    .venv-sync\
  noa-v5-storyboard\     <- this repository
    studio\
```

## Install the tools (PowerShell, inside `noa-engine`)

```powershell
npm install remotion@4.0.300 @remotion/bundler@4.0.300 @remotion/renderer@4.0.300 @remotion/three@4.0.300 @react-three/fiber@8.17.10 three@0.170.0 react@18.3.1 react-dom@18.3.1
```

```powershell
python -m venv .venv-sync
```

```powershell
.\.venv-sync\Scripts\pip.exe install faster-whisper==1.2.1
```

The studio runs offline, so download the speech model once:

```powershell
.\.venv-sync\Scripts\python.exe -c "from faster_whisper import WhisperModel; WhisperModel('medium', device='cpu', compute_type='int8')"
```

## Check that it works (inside `noa-v5-storyboard`)

```powershell
node --no-warnings --experimental-strip-types --test studio/tests/*.test.mjs
```
