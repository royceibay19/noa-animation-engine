# NOA Voice Engine V1.0: Phase 1 research and hardware report (2026-12-20)

Status: research only. Nothing installed, nothing downloaded, existing NOA Engine untouched. Waiting for the user's approval before any install.

## 1. This computer (read from Windows, not assumed)
| Part | Value |
|---|---|
| CPU | AMD Ryzen 5 5500, 6 cores / 12 threads |
| GPU | AMD Radeon RX 580 2048SP, 4 GB VRAM. **No NVIDIA / CUDA.** |
| RAM | 15.9 GB |
| Disk | C: 223 GB free of 477 GB; D: 838 GB free of 954 GB |
| OS | Windows 10 Pro |
| Python | 3.11.9 in `noa-engine\.venv-sync` (faster-whisper 1.2.1, onnxruntime, numpy; **no torch there**) |

Consequence: almost every modern TTS model assumes an NVIDIA GPU. On this PC the realistic path is **CPU-only inference**, so a 0.5–0.6 billion parameter model will be slower than real time (my estimate: several times slower; I have not measured it). The RX 580 will not be used.

## 2. What already exists locally (found, not installed by me)
- `noa-engine\.venv-chatterbox` with `chatterbox-tts==0.1.7` (the original English Chatterbox; "Noa's permanent voice"; profile exaggeration 1.1, cfg_weight 0.4, speed 0.75).
- Hugging Face cache (5.9 GB) holds: Chatterbox weights, Kokoro-82M, `facebook/mms-tts-tgl` (Meta's Tagalog voice), faster-whisper small / medium (used for word timing).
- The V5.8 pipeline notes mention an earlier local test voice (ZONOS3); it was labelled TEST, not publishable. I did not re-check it.
- Word timing, lip sync, audio director and mixing all work on any WAV/MP3, so a local voice plugs in at the same place as the ElevenLabs file (`videos/<name>/voice.mp3`).

## 3. Models compared (only what I verified from the sources below)
| Model | Tagalog? | Licence (commercial / monetised use) | Runs on this PC? | Emotion / cloning |
|---|---|---|---|---|
| **Meta MMS-TTS `tgl`** | Yes (one flat voice) | **CC-BY-NC 4.0: not allowed for monetised content** | Yes, small, CPU | No emotion; no cloning; not a deep male cinematic voice |
| **OmniVoice (k2-fsa)** | **Yes, listed as Filipino (`fil`)** | Code Apache 2.0; **weights CC-BY-NC: not allowed for monetised content** | 0.6B params; GPU examples only; CPU for the TTS model not stated | Voice cloning (3–10 s reference); few non-verbal tags; no free-text emotion control; README says it may be unstable for low-resource languages |
| **Chatterbox Multilingual (Resemble AI)** | **No.** 23 languages listed, Tagalog/Filipino not among them | MIT (weights licence inferred from Hugging Face metadata). **Repo retired August 2026, no updates** | Original English model already installed here; CPU speed unmeasured | `exaggeration` / `cfg_weight` emotion control; cloning from a reference clip |
| **Qwen3-TTS (Alibaba)** | Not in the 10 languages reported (zh, en, ja, ko, de, fr, ru, pt, es, it); must be checked with the model's own `get_supported_languages()` | Apache 2.0 | 0.6B and 1.7B variants; CPU speed unknown | Voice cloning (about 3 s); voice design by description |
| **Piper** | Could not confirm a Tagalog voice | MIT code, voices vary | Very fast on CPU | No emotion control |
| **XTTS-v2 (Coqui)** | Not Tagalog | Coqui Public Model License: non-commercial | | |
| **Fish Speech** | Not confirmed | Weights restricted (research / non-commercial; paid licence for commercial) | | |

## 4. Honest conclusion
I could not find an open-source model that is, all at once: verified Tagalog, licensed for monetised content, a deep warm male cinematic voice, and fast enough on this PC. The two that really speak Filipino (Meta MMS, OmniVoice) are non-commercial. The ones with commercial licences (Chatterbox, Qwen3-TTS) do not list Tagalog, so any Tagalog they produce would be an accented reading of Tagalog spelling. Whether that sounds acceptable has to be tested by listening, and I cannot listen; the user must judge.

## 5. Recommended three to test (Phase 3), subject to approval
1. **Chatterbox Multilingual (MIT)** with a reference clip of an authorised Filipino male voice, Tagalog text spoken through a close language setting (for example Malay or English). Experimental. Retired project.
2. **Qwen3-TTS 0.6B Base (Apache 2.0)**: first run `get_supported_languages()`; then clone the same reference clip and read the Pitong Minuto script. Experimental.
3. **OmniVoice (Filipino listed)**: **for a listening benchmark only**, because its weights are non-commercial. It shows how good native Filipino can sound, but its output must not be used in monetised videos unless the licence changes.

Why a reference voice matters: every option needs 10–30 seconds of an authorised recording (the user's own voice or a hired narrator with a written release). A fine-tune on more authorised recordings is the only route I see to a consistent, commercially clean Tagalog narrator, and that is a heavy job on a CPU-only PC.

## 6. Proposed install, if approved (separate module, existing system untouched)
- New folder `D:\noa-animation-engine-28sec\noa-voice-engine-v1\` with its own Python 3.11 virtual environment.
- Download sizes (my estimates, to be confirmed before download): PyTorch CPU about 0.3 GB; Qwen3-TTS 0.6B about 2–3 GB; Chatterbox Multilingual about 2–3 GB; OmniVoice about 2–3 GB. Total under 10 GB on D:.
- No paid services, no unofficial bypasses. Models downloaded once from Hugging Face; generation is then offline.
- Three short samples of the same Pitong Minuto lines for listening; a measured speed on this CPU for each.

## Sources
- https://huggingface.co/facebook/mms-tts-tgl (CC-BY-NC 4.0)
- https://huggingface.co/k2-fsa/OmniVoice and https://raw.githubusercontent.com/k2-fsa/OmniVoice/main/docs/languages.md (Filipino `fil`; weights CC-BY-NC)
- https://raw.githubusercontent.com/resemble-ai/chatterbox/master/README.md (23 languages, no Tagalog; MIT; retired Aug 2026)
- https://github.com/QwenLM/Qwen3-TTS (Apache 2.0; 10 languages reported)
- https://huggingface.co/rhasspy/piper-voices (Tagalog voice not confirmed)

---

## Phase 4 results (installed and tested 2026-12-20, folder `noa-voice-engine-v1`, existing NOA Engine untouched)
Same text for all: the first four lines of Pitong Minuto Part 1 (about 10 s of speech). No reference recording was available, so each model used its own default/built-in male voice. These are NOT clones of an authorised voice.

| Sample | Model / setting | Languages check | Speed on this PC (CPU) | Offline Tagalog recogniser heard the script back |
|---|---|---|---|---|
| A | Chatterbox Multilingual, `ms` (Malay) setting | Tagalog not in its 23 languages (confirmed in code) | 72.5 s for 9.5 s of audio (7.6x slower than real time) | 93.3% of words |
| (A2) | Chatterbox Multilingual, `en` setting | same | 70.5 s for 11.4 s | 78.3% |
| B | Qwen3-TTS 0.6B CustomVoice, speaker "Ryan" | Confirmed in code: auto, chinese, english, french, german, italian, japanese, korean, portuguese, russian, spanish. **No Tagalog** | 91.6 s for 16.8 s (5.5x slower) | 87.0% |
| C | OmniVoice, language `fil`, "male, low pitch" | `fil` supported. **Weights CC-BY-NC: test only** | 73.9 s for 9.1 s (8x slower) | 95.7% |

The recogniser percentage only measures whether words are clear. It does not measure accent, warmth or emotion; the user must listen. Loudness: A about -17.7 LUFS with a peak at -0.2 dBFS (very close to clipping); B -23.0; C -22.6.
Model loading takes 1.5–3 minutes each time (80–180 s). A 55-second narration would take roughly 5–8 minutes per part on this CPU.
Setup: `venv-qwen`, `venv-chatterbox`, `venv-omnivoice` (separate Python 3.11 environments), models cached in `hf-cache`, scripts `test_*.py`, `check_intelligibility.py`.

---

## Round 2 (after the user rejected samples A, B, C)
Two newer models list Tagalog and carry permissive licences. Facts below are from their own model cards / READMEs (read by a fetch agent); quality is NOT tested.
- **ZONOS3-Mini (Zyphra, Nov 2026):** 43 languages including "Tagalog" (no language code shown; text normalisation does not cover Tagalog). Weights Apache 2.0, code MIT. 800M total / about 100M active parameters; PyTorch weights about 9 GB; CPU supported through a C++/ggml server (CPU speed not stated); zero-shot cloning (reference up to 60 s); 27 preset voices; steering controls (emotion, pace, whisper, deep, soft ...) and speaking-rate / loudness controls; pause marker syntax not stated.
- **VoxCPM2 (OpenBMB, Apr 2026):** 30 languages including "Tagalog" (self-reported Tagalog word error rate 2.63% vs 4.00% for a rival). Apache 2.0 weights and code. 2B parameters, about 8 GB VRAM stated; official demo accepts `--device cpu` but no CPU speed is given; style by free-text instructions (speed, emotion); cloning needs a reference clip plus its exact transcript; pause control not stated; fine-tuning from 5–10 minutes of audio. Both pages forbid impersonation and ask that AI content be labelled.
Sources: https://huggingface.co/Zyphra/ZONOS3-Mini , https://github.com/Zyphra/ZONOS3-Mini , https://huggingface.co/openbmb/VoxCPM2 , https://github.com/OpenBMB/VoxCPM
