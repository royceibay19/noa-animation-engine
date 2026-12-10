@echo off
rem NOA V5.8 Phase 4F - cinematic look (lighting rig, grade, contact shadows / AO, surface detail, motivated effects) + full QC + render + frame sheets
rem options: --quality off^|low^|high (default high)  --stills1080  --plan-only  --lang en^|tl
node --no-warnings --experimental-strip-types "%~dp0v58-phase4f\preview4f.mjs" %*
