# Save your work to your PRIVATE GitHub backup.
# Usage (in this folder):   .\save
# Optional:                 .\save "what I changed"          .\save "what I changed" v4.0.1
#
# Safety: never force-pushes, never deletes files, refuses if the repo is not
# private, refuses secrets / huge files / Python environments, runs the
# TypeScript check, and shows you the file list before anything is uploaded.
param([string]$Message = "", [string]$Tag = "", [switch]$Yes)

$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
$repo = "royceibay19/noa-animation-engine"
$gh = "C:\Program Files\GitHub CLI\gh.exe"

function Stop-Save($text) { Write-Host ""; Write-Host "STOPPED: $text" -ForegroundColor Red; Write-Host "Nothing was uploaded. Your files on this PC are unchanged."; exit 1 }

# 1. Repo must be PRIVATE before we do anything
$vis = & $gh repo view $repo --json visibility --jq .visibility
if ($vis -ne "PRIVATE") { Stop-Save "the GitHub repository is not private (it is '$vis')." }

# 2. Tag must be new and look like vX.Y.Z
if ($Tag) {
  if ($Tag -notmatch '^v\d+\.\d+\.\d+$') { Stop-Save "tag '$Tag' must look like v4.0.1" }
  if (git tag -l $Tag) { Stop-Save "tag $Tag already exists. Pick a new version number." }
}

# 3. GitHub must not have newer commits than this PC (we never force-push)
git fetch -q origin
$behind = git rev-list --count "HEAD..origin/main"
if ([int]$behind -gt 0) { Stop-Save "GitHub has $behind newer commit(s) than this PC. Ask for help before saving." }

# 4. Anything to save?
$changes = git status --short
if (-not $changes -and -not $Tag) {
  if ([int](git rev-list --count "origin/main..HEAD") -eq 0) { Write-Host "No changes to save. Everything is already backed up." -ForegroundColor Green; exit 0 }
}

if ($changes) {
  # 5. Stage and safety-check every file
  git add -A
  $staged = git diff --cached --name-only
  foreach ($f in $staged) {
    if ($f -match '(^|/)(\.venv[^/]*|\.noa-voice|node_modules|backups?)/') { git reset -q; Stop-Save "$f belongs to a folder that must not be uploaded (check .gitignore)." }
    if (-not (Test-Path -LiteralPath $f)) { continue }
    if ((Get-Item -LiteralPath $f).Length -gt 50MB) { git reset -q; Stop-Save "$f is bigger than 50 MB." }
    if ($f -match '(^|/)\.env|\.pem$|\.key$|credential|secret|\.(pt|pth|ckpt|safetensors|onnx)$') { git reset -q; Stop-Save "$f looks like a secret or AI model file." }
    $hit = Select-String -LiteralPath $f -Pattern '(sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|hf_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY)' -List -ErrorAction SilentlyContinue
    if ($hit) { git reset -q; Stop-Save "$f seems to contain a password, key or token (line $($hit.LineNumber))." }
  }

  # 6. Make sure the code still compiles
  Write-Host "Checking the code (TypeScript)..." -ForegroundColor Cyan
  npx --no-install tsc --noEmit -p .
  if ($LASTEXITCODE -ne 0) { git reset -q; Stop-Save "TypeScript found errors (shown above). Fix them, then run .\save again." }
  Write-Host "Code check passed." -ForegroundColor Green

  # 7. Show the list and ask before committing
  Write-Host ""
  Write-Host "These files will be saved to GitHub:" -ForegroundColor Cyan
  git diff --cached --name-status
  if (-not $Yes) {
    $ok = Read-Host "Upload these files? (y/n)"
    if ($ok -ne "y") { git reset -q; Write-Host "Cancelled. Nothing was uploaded."; exit 0 }
  }

  if (-not $Message) { $Message = Read-Host "Describe what you changed (or press Enter for a default)" }
  if (-not $Message) { $Message = "Update " + (Get-Date -Format "yyyy-MM-dd HH:mm") }
  git commit -q -m $Message
  if ($LASTEXITCODE -ne 0) { Stop-Save "the commit failed (see message above)." }
}

# 8. Upload (normal push only - never --force)
git push -q origin main
if ($LASTEXITCODE -ne 0) { Stop-Save "the upload failed (see message above). Your work is still committed on your PC." }

if ($Tag) {
  git tag -a $Tag -m $Tag
  git push -q origin $Tag
  if ($LASTEXITCODE -ne 0) { Stop-Save "the version tag upload failed." }
  Write-Host "Version $Tag saved." -ForegroundColor Green
}

# 9. Verify GitHub has the same commit as this PC
git fetch -q origin
if ((git rev-parse HEAD) -ne (git rev-parse origin/main)) { Stop-Save "GitHub does not match this PC after upload. Ask for help." }

Write-Host ""
Write-Host "Saved and verified on GitHub (private): https://github.com/$repo" -ForegroundColor Green
git log --oneline -1
