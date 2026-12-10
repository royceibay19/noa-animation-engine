# Noa V5.2 — bilingual production (English / Tagalog / both)

Separate fork in `v52/` with its own entrypoint `make-video-v52.cmd`. V4, M0–M7, V5.1 and every earlier output are
byte-identical to the baseline recorded before V5.2 work (`v52/verify/baseline-*-sha256.txt`: 2,334 project files incl.
`out/` and `v51/`, plus V4's profile, voice script and approved take). The approved English voice is unchanged.

## Status (2026-11-27) — paused for your decisions
- **English: done.** Full production through V5.2, identical to V5.1 (pixel-identical frames, identical camera and QC).
- **Tagalog: everything except the voice.** No Tagalog voice engine is approved (you required commercial-safe and no
  TTS downloads; every CPU-practical Tagalog TTS found is non-commercial). So there are **no voice auditions** and no
  Tagalog MP4. See `v52/VOICE-tl.md` for the evaluation and options.
- Tagalog on-screen texts (`v52/lang/strings.ts`) and the Tagalog test script are **Claude drafts that need your review**.

## Commands
```powershell
make-video-v52.cmd                                    # interactive menu: topic -> language -> scripts -> approval -> production
make-video-v52.cmd --topic="Unfinished bridge" --lang=both --draft
    # topic only -> v52\drafts\<topic>\draft-request.md (brief for Claude; no local planner/LLM is installed)
make-video-v52.cmd --topic="..." --lang=en   --script-en=a.en.txt --approve
make-video-v52.cmd --topic="..." --lang=both --script-en=a.en.txt --script-tl=a.tl.txt --approve --approve-tl-strings --voice-wav-tl=tagalog.wav
make-video-v52.cmd --topic="..." --lang=both --script-en=... --script-tl=... --approved=v52\approvals\<file>.json
    # pass-through: --camera=  --camera-intensity=  --hook-seconds=  --plan-only  --no-history  --voice-from-en=<run>  --voice-from-tl=<run>
node v52/verify52.mjs                                 # all suites (M1-M7, V5.1, V5.2), tsc, baseline hashes, V4 state
cd v52; node --test tests/v52.test.ts                 # V5.2 tests
node v52/tools/regress/pixel-regress.mjs <v52 en run> # English pixel regression V5.1 vs V5.2 players
node v52/tools/regress/tl-text-preview.mjs <v52 en run> <tagalog.txt>   # PREVIEW of Tagalog texts (estimated timing, no voice)
```
Approval = `v52/approvals/<topic>-<time>.json` with the sha256 of each approved script (and whether the Tagalog
on-screen texts are approved). Production refuses scripts whose bytes differ from the approval.

## How Tagalog works
- **Shared semantic storyboard:** planned once from the approved English script (M7 planner + unchanged M1 validator).
  The Tagalog script must be parallel (one sentence per English sentence). `v52/lang/parity.ts` refuses mismatched
  sentence counts, numbers, peso amounts, names, negation (hindi/wala/huwag ↔ not/no/never/nobody) and questions,
  and warns on odd length ratios. This catches mechanical mistranslations; it cannot prove meaning.
- **Timing per language:** the Tagalog narration is transcribed with faster-whisper **medium** (language `tl`), aligned
  to the Tagalog script (`v52/lang/timing-tl.ts`: NFC Unicode, contractions 'di/'yan/ako'y/libo't, spelling variants,
  unscripted-speech detection; match threshold 0.85, same as M7). Each English anchor gets its time from the same
  Tagalog sentence, so cuts follow the Tagalog voice.
- **Captions:** M3's algorithm with Tagalog + English (Taglish) binding words, linker forms (mag-isang, maraming),
  Tagalog numerals / "piso". English captions are M3's own function.
- **Hook / CTA / outro:** Tagalog captions and hook titles come from the Tagalog text; comment CTA from the closing
  Tagalog question (Bakit → "BAKIT SA TINGIN MO?", yes/no → "OO O HINDI? / I-COMMENT SA IBABA"); notes, overlay labels,
  brand line and subscribe button localised. The claim-vs-reality split hook is excluded in Tagalog (its labels come from
  English sign text).
- **Never mixing voices:** a supplied recording is language-checked by multilingual Whisper (English approved take:
  detected en p=1.00, rejected as tl p=0.00); `--voice-from` across languages is refused; each language gets its own run
  folder, history (`v52/history/en`, `v52/history/tl`), narration file and log.
- Camera (8 moves + safety), staging, music-start fix, QC thresholds, TheQuietWhy outro: unchanged V5.1 code.

## Results
| run | command | output | time |
|---|---|---|---|
| both-mode test | `make-video-v52.cmd --topic="Unfinished bridge" --lang=both --script-en=v52\input\unfinished-bridge.en.txt --script-tl=v52\input\unfinished-bridge.tl.txt --approve --voice-from-en=out\v51-unfinished-bridge-20261127-024152` | EN: `out/v52-unfinished-bridge-en-20261127-045541/unfinished-bridge.mp4` — rendered, 38.06 s 1080×1920, 0 silences, sync 0 ms, peak −1.6 dB, 10 camera decisions identical to V5.1. TL: stopped before writing (Tagalog texts not approved; would next stop on "no approved Tagalog voice engine") | EN render 128.2 s, total 233.2 s |
| English pixel regression | `node v52/tools/regress/pixel-regress.mjs out/v52-unfinished-bridge-en-20261127-045541` | 7 frames (hook, captions, story, CTA, outro, subscribe) V5.1 vs V5.2 player: PSNR = inf (identical) | ~2 min |
| Tagalog text preview | `node v52/tools/regress/tl-text-preview.mjs out/v52-unfinished-bridge-en-20261127-045541 v52/input/unfinished-bridge.tl.txt` | `out/v52-unfinished-bridge-en-20261127-045541/tl-text-preview/tl-text-preview-sheet.png` — **preview only: estimated timing, no voice, draft texts** | ~1.5 min |
The approval file `v52/approvals/unfinished-bridge-20261127-045541.json` was created by Claude with `--approve` for this
test run and is labelled as NOT a user approval.

## Tests (V5.2: 15/15; `verify52`: VERIFY OK)
Unicode (NFC ñ, curly quotes), contractions, Tagalog numerals + peso amounts, code switching, Tagalog caption rules,
parity (good pair + 6 kinds of mismatch), alignment (contractions, variants, dropped and unscripted words, wrong-language
transcript), shared timing, localisation (English strings literally equal to the V5.1 sources), English regression
(captions == M3, text bands == M6 on every frame, camera + framing + findings == V5.1), missing model (exit 3, no
download), voice-language guard (real recording), approval / parity / strings / voice / language-mixing gates (exit 2,
no output folder), topic-only drafting request, preservation. Prior suites: M1 28, M3 11, M4 10, M5 12, M6 17, M7 14, V5.1 26.

## Licences
faster-whisper (MIT) + Systran faster-whisper-medium weights (MIT, OpenAI Whisper) — downloaded with approval, 1.5 GB.
Chatterbox (MIT, English voice, unchanged). Tagalog TTS candidates: see `v52/VOICE-tl.md` (MMS / Piper / OmniVoice
weights non-commercial; MOSS-TTS v1.5 Apache-2.0 but 4–8B).

## Limitations (honest)
- No Tagalog voice → no Tagalog video, no auditions, no listening. Nothing about Tagalog speech quality is claimed.
- Tagalog alignment and captions were tested on synthetic transcripts only; faster-whisper medium's real Tagalog word
  accuracy on Noa-style speech is untested (needs a Tagalog recording).
- Tagalog planning needs the approved English script (shared storyboard). A Tagalog-only story without an English
  version is not supported: the planner, analyzer and validator are English rule-based.
- Topic-only input produces a drafting brief for Claude; there is no local script writer.
- In-scene sign text and the claim-vs-reality hook labels come from the English plan (signs stay English in Tagalog videos).
- Parity checks are mechanical; a fluent but wrong translation can pass. The Tagalog test script and UI strings are
  Claude drafts — native-speaker review is needed.
- Tagalog input validation keeps M7's 45-word sentence limit (Tagalog sentences are often longer than English ones).

## Files
New: `make-video-v52.cmd`; `v52/` — `make52.mjs`, `produce52.mjs`, `render52.mjs`, `verify52.mjs`, `lang/{tl,parity,
strings,captions52,timing-tl}.ts`, `qc/{plan52,bands52}.ts`, `render/{Scene52,Player52,Brand52,Captions52,Root}.tsx`,
`render/index.ts`, `voice/{v52_transcribe.py,engines.json}`, `tests/v52.test.ts`, `tools/{hashcheck.mjs,probe-lang.mjs,
regress/*}`, `input/unfinished-bridge.{en,tl}.txt`, `VOICE-tl.md`, `README-v52.md`, `package.json`, `tsconfig.json`,
`public/` (copy of V5.1 assets + narration), `data/`, `history/en/`, `approvals/`, `verify/`. Modified existing files: **none**.
