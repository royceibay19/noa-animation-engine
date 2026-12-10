# Tagalog voice — evaluation and status (2026-11-27)

**Status: no Tagalog voice engine approved for production.** On 2026-11-27 you approved Meta MMS-TTS Tagalog
(CC-BY-NC 4.0) for NON-MONETISED tests: 4 auditions x 2 variants are in `out/v52-tl-auditions-20261127-133301/` (see AUDITIONS.md there).
Waiting for your listening approval before any Tagalog production.

The English Noa voice is unchanged: Chatterbox with the approved profile (exaggeration 1.10, cfg 0.40, speed 0.75) and the
reference `noa-engine/public/noa-110-cfg040.wav`.

## Installed tools (inspected)
| tool | where | Tagalog? |
|---|---|---|
| chatterbox-tts 0.1.7 (English `ChatterboxTTS`, multilingual `ChatterboxMultilingualTTS`, voice conversion `ChatterboxVC`) | `noa-engine/.venv-chatterbox` (torch 2.6 CPU) | **No.** The multilingual list has 23 languages (ar da de el en es fi fr he hi it ja ko ms nl no pl pt ru sv sw tr zh). Malay ≠ Tagalog. VC weights are cached (MIT), so VC could give a Tagalog engine Noa's timbre. |
| Kokoro 82M | HF cache | No |
| faster-whisper small.en | `.venv-sync` | English only |
| **faster-whisper medium** (downloaded with your approval, 1.5 GB, MIT) | `.venv-sync` | Transcription / timing / language detection only (Whisper `tl`) |

## Candidates researched (none downloaded: your answer was "no TTS downloads, must be commercial-safe")
| model | Tagalog | licence (weights) | CPU on Ryzen 5 5500 / 16 GB | verdict |
|---|---|---|---|---|
| Meta MMS-TTS `facebook/mms-tts-tgl` (VITS ~36M) | yes | CC-BY-NC 4.0 | fast | non-commercial |
| Piper `IhorShevchuk/piper-voice-tl-filipino` | yes | CC BY-NC-SA 4.0 | very fast | non-commercial |
| OmniVoice (k2-fsa, 0.6B, cloning) | unverified (language list page down) | code Apache-2.0, **weights CC-BY-NC** | CPU path undocumented | non-commercial |
| MOSS-TTS v1.5 (8B) / Local-Transformer v1.5 (4B) (OpenMOSS) | **yes** | **Apache-2.0** | not practical in PyTorch (8B fp32 = 32 GB); a llama.cpp CPU path exists, unbenchmarked | only commercial-safe candidate found |
| MOSS-TTS-Nano (0.1B) | no (20 languages) | Apache-2.0 | CPU-friendly | no Tagalog |
| Cloud voices (e.g. Microsoft fil-PH) | yes | paid / cloud | n/a | needs your explicit approval |

Sources: github.com/OpenMOSS/MOSS-TTS, huggingface.co/OpenMOSS-Team/MOSS-TTS-v1.5, github.com/OpenMOSS/MOSS-TTS-Nano,
github.com/k2-fsa/OmniVoice, huggingface.co/k2-fsa/OmniVoice, huggingface.co/facebook/mms-tts-tgl,
huggingface.co/IhorShevchuk/piper-voice-tl-filipino. Licences must still be re-read on each repository before any download.

## What works today
- A Tagalog narration **recorded by a person** (you or a voice actor with consent): `--voice-wav-tl=<file.wav>`. It is
  language-checked (multilingual Whisper) and transcribed with faster-whisper medium.
- Everything else in the Tagalog path is implemented and tested without audio: parity, captions, alignment, hook/CTA/outro
  text, QC bands.

## Options for you to decide
1. Approve evaluating **MOSS-TTS Local-Transformer v1.5 via llama.cpp on CPU** (Apache-2.0, large download, speed unknown;
   I would benchmark one short sentence first and stop).
2. Accept a non-commercial engine for non-monetised tests only (MMS-TTS + Noa-timbre conversion via the cached Chatterbox VC).
3. A recorded human narration per video.
4. A paid / cloud voice (needs your explicit approval; uploads text).

## Commercial-licence research (2026-11-27, no downloads)
| model | Tagalog | licence | size / CPU path | notes |
|---|---|---|---|---|
| **ZONOS3-Mini** (Zyphra) | listed (43 languages; "Southeast Asia: ... Tagalog"); Tagalog text not normalised by it | weights Apache-2.0, code MIT | MoE ~800M total / ~100M active; C++/ggml server for CPU or Vulkan; default GGUF set ≈ 1.16 GB (backbone Q4/Q8 663 MB + decoder 452 MB + speaker encoder 45 MB) | cloning from reference audio, no transcript; 44.1 kHz; no CPU speed stated; needs building Zyphra's ggml server; Python 3.12 for the PyTorch path |
| **VoxCPM2** (OpenBMB) | listed (30 languages; internal Tagalog WER 4.0%) | weights + code Apache-2.0 ("free for commercial use") | 2B params, 4.96 GB; `device cpu` supported but no CPU speed stated (RTF ~1.76 Q8 GGUF on Apple M4 Pro); community GGUF | cloning with or without transcript; 48 kHz; heavy deps (funasr, modelscope, gradio, torchcodec) -> separate venv |
| MOSS-TTS v1.5 | yes | Apache-2.0 | 4-8B | too heavy for this PC |
| eSpeak NG | **no** Tagalog in its 136-language list | GPL-3.0 | tiny | - |
| Piper official voices | no fil/tl voice found | voices vary | tiny | only the non-commercial community Filipino voice exists |
| Chatterbox multilingual | no | MIT | installed | - |

Caveats: neither ZONOS3-Mini nor VoxCPM2 names its training data; licence terms read from model cards (not legal advice); both
forbid impersonation/fraud. Real Tagalog quality and CPU speed on the Ryzen 5 5500 are unknown until tested.

## Decision + further research (2026-11-27)
- **Rejected by you:** ZONOS3-Mini and VoxCPM2. MMS-TTS auditions: not approved (measured word accuracy below the
  0.85 production bar).
- **No other local engine with Tagalog found:** Ming-3.0-tts (MIT) = 7 languages, no Tagalog; Chatterbox Multilingual V3 =
  23 languages, no Tagalog (Chatterbox is now retired/unmaintained); Qwen3-TTS = 10 languages, no Tagalog; no community
  Tagalog fine-tunes of XTTS / F5-TTS / StyleTTS2 / Orpheus found. Remaining local commercial-licence candidate with
  Tagalog: MOSS-TTS v1.5 / Local-Transformer v1.5 (Apache-2.0, 4-8B, heavy for this PC).
- **Voices built for Filipino (cloud, paid, need your approval - text is uploaded):**
  | service | fil-PH voices | commercial use / free tier |
  |---|---|---|
  | Microsoft Azure Speech | fil-PH-BlessicaNeural (F), fil-PH-AngeloNeural (M), + "DragonHD" HD versions | free tier F0: 0.5 M neural characters / month; commercial terms not stated on the page read |
  | Google Cloud TTS | fil-PH Standard A-D, WaveNet A-D, Neural2 A / D (no Chirp 3 HD for fil-PH) | pricing page could not be read |
  | ElevenLabs | Filipino in Multilingual v2, Flash v2.5, v3, v4 (any voice, incl. a cloned one) | free 10k credits/month but **commercial use only on paid plans** (Starter and up) |
  Azure/Google voices are fixed voices (not Noa). ElevenLabs can clone a voice from a reference upload (Noa reference
  would be uploaded). The Google/Azure voice lists came from page summaries and must be re-checked on the live pages.

## ZONOS3-Mini test (2026-11-27, approved by you)
- Isolated install in `D:\noa-animation-engine-28sec\engines\` (portable uv + Python 3.12, CPU torch 2.9.1, model
  package; HF cache `engines\hf` 9.9 GB). No system-wide installs (a stray `python3.12.exe` shim uv created in
  `C:\Users\royce\.local\bin` was removed). Overrides: `pyicu-wheels` 2.15 (2.14 has no Windows wheel); one Windows
  path-comparison patch (`engines\zonos3-local-patches.diff`). Raw-reference cloning needs CUDA; speaker-embedding mode works on CPU.
- Auditions: `out/v52-tl-zonos3-auditions-20261127-143553/AUDITIONS.md`. Native ZONOS3 Tagalog passes the 0.85 word-match bar on all 4 lines; cloning Noa's
  English voice directly sounds English to Whisper; native + Noa-timbre conversion is the closest to "Noa speaking Tagalog".

## Azure AI Speech (fil-PH) — free tier and commercial licensing (research 2026-11-27, nothing signed up / sent)
- **Voices:** fil-PH-BlessicaNeural (F), fil-PH-AngeloNeural (M); HD versions fil-PH-Blessica/Angelo:DragonHDLatestNeural
  (public preview, multilingual, real-time only, HD regions incl. southeastasia). Footnote on all fil-PH voices:
  "Phonemes, custom lexicon, and visemes aren't supported" (HD page says alias-only lexicon; unclear for fil-PH).
- **Free tier F0:** "0.5 million characters free per month" (Neural); 20 requests / 60 s; 10 min audio per request;
  HD voices not listed in F0.
- **Commercial use — decisive clause (Microsoft Product Terms, Azure > Text-to-Speech Services):** "For Customers of the
  paid tier TTS Service only, Customer may use the audio output of prebuilt neural voices generated using the TTS Service,
  including for commercial purposes." => **free F0 output carries no commercial grant**; monetised videos need a paid
  (S0 / pay-as-you-go) Speech resource. Microsoft Q&A moderators (incl. "Microsoft External Staff") say the same for
  monetised YouTube (forum answers, not terms).
- Paid price: the pricing page did not render amounts; a Microsoft quotas page uses "$15 per million characters" as an
  example. A ~40 s narration is ~600 characters (~$0.01 at that rate) - to be confirmed on the live pricing page.
- **Other terms:** customer must have rights to the input text; Foundry Tools output may not be used to create/train a
  competing service; Code of Conduct requires disclosing synthetic voices (no attribution credit required per a
  Microsoft-staff forum answer). Real-time synthesis: Microsoft "doesn't retain or store the text" nor the audio.
- **Noa's voice:** Azure prebuilt voices are not Noa. Personal Voice / Custom Neural Voice are Limited Access (Custom
  Neural Voice only for Microsoft-managed customers; Personal Voice output "must not be publishable" in the app use case)
  => not usable for Noa. A Noa timbre would need the local Chatterbox VC applied to the Azure audio (no clause found that
  forbids modifying output; confirm before production).
- **Needs from you:** an Azure subscription with pay-as-you-go billing (payment method) for commercial use; approval to
  send script text to Azure.
Sources: learn.microsoft.com language-support, speech-services-quotas-and-limits, high-definition-voices, regions,
text-to-speech transparency-note / code-of-conduct / data-privacy-security, personal-voice-overview, limited-access;
azure.microsoft.com speech pricing + free-services; microsoft.com/licensing/terms/productoffering/MicrosoftAzure/allprograms;
Microsoft Q&A 5805156, 6045956.
