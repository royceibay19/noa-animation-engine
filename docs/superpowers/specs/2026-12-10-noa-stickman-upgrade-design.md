# NOA upgrade: stickman storytelling style

Date: 2026-12-10 · Status: **waiting for approval**

## What you want, and why
Make NOA's videos feel like the reference page you chose (study: `..\..\..\..\style-study\STICKMAN-STYLE-GUIDE.md`):
a big-head stickman acting out money and debt stories in warm 3D sets, with fast captions and a lively Filipino
voice. The style is borrowed; the character, voice, name and stories are your own.

## Goals
- Noa redrawn as a stickman, shown **inside** the scene as the main character (front, side and back).
- Long warm shadows, a camera that always moves, blurred fast pans, split screen.
- Captions of 2-4 words, money cards with rolling numbers, emotion effects.
- A new young male Filipino voice.
- Stories driven by a **scene list** that Claude writes with you, rendered exactly as written.
- First result: your debt story (about 60 s, 1080x1920) in the new style.

## Not in this upgrade
- Restyling the other characters.
- Automatic scene guessing improvements (the old planner stays as it is).
- Product-origin, what-if or family-drama sets.
- Automatic posting.

## It fails if
- It copies the reference page's character, watermark, catchphrase, voice or scripts.
- Noa still looks like a small talking head in a corner.
- A scene shows something different from its line in the scene list.

## Approaches considered
| | Approach | Trade-off |
|---|---|---|
| A | New engine folder beside V5.8 | V5.8 never at risk; some duplicated code |
| **B (your choice)** | Upgrade V5.8 directly | Reuses rendering, timing, safety checks; old camera and quality checks must be adapted |

## How it is built

**Safety.** Work happens on a new git branch, `v5.9-stickman`. V5.8 stays untouched on the GitHub `v5.8` branch, and
switching back is one command. Code changes go in `v58-phase7\`; older folders are read, not edited. Your approved
debt narration and existing videos are kept.

**What the current code gives us**
- Characters are SVG drawings placed on flat panels in a 3D scene (`render\ScenePreview.tsx`), so a new drawing slots in.
- Noa's current drawing already has a large head, so the skeleton (and hand contacts) can stay.
- Draft side and back drawings exist for other characters (`v55\render\Character55.tsx`) and can guide Noa's.
- Word timing, rendering, resume and the voice approval step already work.

**Parts**
| Part | What it does |
|---|---|
| Noa drawing | New SVG: rounded-square head, thick outline, soft shading, patterned shirt; 3 views; 6 expressions |
| Scene list | `scenes.json`, one entry per spoken line: words, place, action, face, camera, effects, card. Replaces the planner when given (`--scenes`). An unknown value stops with a clear message |
| Look | Low warm key light, long shadows, leaf-shade patches, mood palettes, vignette |
| Camera | Slow push-in or drift on every shot; whip pan; dissolve; split screen |
| Captions | Heavy white text, black outline, 2-4 words, about 73% down, from the word timings |
| Cards and effects | Money card, ledger, before/after; sweat, tears, idea bulb, ?, !, coins, calendar, anger steam |
| Voice | Script to WAV with a free online Filipino male voice, speed and pitch adjusted; you approve it before use |
| Sound | Original simple background music made on your PC, existing sound effects, final level -14 LUFS |

## Order of work (you check after each)
1. Three Noa designs as pictures. You pick one.
2. Voice sample of the first lines. You approve or adjust.
3. Noa moving: idle, walk, turn, expressions (short clip).
4. A 15-second slice of the debt story with the new light, camera and captions.
5. Cards, effects, remaining scenes, music.
6. Full debt video. You watch and listen before it counts as done.

## My calls (change any)
- The story's character "Lito" becomes **Noa**, including in the spoken script.
- The small corner narrator is removed.
- Obvious spelling slips in the script ("psikolojia") are fixed so the voice pronounces them well.
- No watermark until you tell me the page name.
- Old quality checks that only make sense for the old look are replaced by matching new ones, listed to you, never
  silently switched off.

## Risks
- **Voice rights:** the free voice is Microsoft's through an unofficial tool, and others can use the same voice. Before
  monetized posting, move to the official service (free tier, needs your account).
- Your script text is sent to Microsoft to make the voice.
- Side and back views and walking are the hardest part and may take several rounds to look right.
- It will resemble the reference style, not match its polish on the first version.

## Left to the builder
File layout inside `v58-phase7\`, scene list field names, exact colours and timings (start from the study's
measurements), and tests for each new part.

## Done when
The debt video renders with one command, the existing tests that still apply pass, new parts have tests, and you have
watched it, listened to it and said yes.
