# Save your work to your PRIVATE GitHub backup.
# Usage (in this folder):   .\save
# Optional:                 .\save "what I changed"          .\save "what I changed" v2.7.8
param([string]$Message = "", [string]$Tag = "")

$ErrorActionPreference = "Continue"
Set-Location $PSScriptRoot
$repo = "royceibay19/noa-animation-engine"
$gh = "C:\Program Files\GitHub CLI\gh.exe"

function Stop-Save($text) { Write-Host ""; Write-Host "STOPPED: $text" -ForegroundColor Red; Write-Host "Nothing was uploaded."; exit 1 }

# 1. Anything to save?
$changes = git status --short
if (-not $changes -and -not $Tag) { Write-Host "No changes to save. Everything is already backed up." -ForegroundColor Green; exit 0 }

if ($changes) {
  Write-Host "Files that changed:" -ForegroundColor Cyan
  git status --short

  # 2. Safety: block secrets and huge files
  git add -A
  $staged = git diff --cached --name-only
  foreach ($f in $staged) {
    if (-not (Test-Path $f)) { continue }
    if ((Get-Item $f).Length -gt 50MB) { git reset -q; Stop-Save "$f is bigger than 50 MB." }
    if ($f -match '(^|/)\.env|\.pem$|\.key$|credential|secret') { git reset -q; Stop-Save "$f looks like a secret file." }
    $hit = Select-String -Path $f -Pattern '(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)' -List -ErrorAction SilentlyContinue
    if ($hit) { git reset -q; Stop-Save "$f seems to contain a password, key or token (line $($hit.LineNumber))." }
  }

  # 3. Make sure the code still compiles
  Write-Host "Checking the code (TypeScript)..." -ForegroundColor Cyan
  npx --no-install tsc --noEmit -p .
  if ($LASTEXITCODE -ne 0) { git reset -q; Stop-Save "TypeScript found errors (shown above). Fix them, then run .\save again." }
  Write-Host "Code check passed." -ForegroundColor Green

  # 4. Commit
  if (-not $Message) { $Message = Read-Host "Describe what you changed (or press Enter for a default)" }
  if (-not $Message) { $Message = "Update " + (Get-Date -Format "yyyy-MM-dd HH:mm") }
  git commit -q -m $Message
}

# 5. Make sure GitHub repo is still PRIVATE before uploading
$vis = & $gh repo view $repo --json visibility --jq .visibility
if ($vis -ne "PRIVATE") { Stop-Save "the GitHub repository is not private (it is '$vis')." }

# 6. Upload
git push -q origin main
if ($LASTEXITCODE -ne 0) { Stop-Save "the upload failed (see message above). Your work is still saved on your PC." }

if ($Tag) {
  git tag -a $Tag -m $Tag
  git push -q origin $Tag
  Write-Host "Version $Tag saved." -ForegroundColor Green
}

Write-Host ""
Write-Host "Saved to GitHub (private): https://github.com/$repo" -ForegroundColor Green
git log --oneline -1

