$ErrorActionPreference = 'Stop'

$RepoUrl = if ($env:KIRA_HARNESS_REPO) { $env:KIRA_HARNESS_REPO } else { 'https://github.com/HuyKira/kira-harness.git' }
$InstallDir = if ($env:KIRA_HARNESS_HOME) { $env:KIRA_HARNESS_HOME } else { Join-Path $HOME '.kira-harness' }
$BinDir = Join-Path $env:LOCALAPPDATA 'kira-harness\bin'

Write-Host "`n=== Cai dat Kira Harness (https://kiraai.vn) ===`n" -ForegroundColor Magenta

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Write-Error "Chua cai dat Git. Hay tai Git tai https://git-scm.com/download/win roi chay lai."
  exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Chua cai dat Node.js. Kira Harness yeu cau Node.js >= 24 (https://nodejs.org/)."
  exit 1
}

$NodeMajor = [int](node -p 'process.versions.node.split(".")[0]')
if ($NodeMajor -lt 24) {
  Write-Error "Node.js hien tai qua cu. Kira Harness yeu cau Node.js >= 24."
  exit 1
}

if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Write-Host "Dang cai dat pnpm..." -ForegroundColor Cyan
  npm install -g pnpm@11.28.5
}

if (Test-Path (Join-Path $InstallDir '.git')) {
  Write-Host "Dang cap nhat Kira Harness tai $InstallDir..." -ForegroundColor Cyan
  git -C $InstallDir pull --ff-only
} else {
  Write-Host "Dang tai ma nguon Kira Harness vao $InstallDir..." -ForegroundColor Cyan
  git clone --depth 1 $RepoUrl $InstallDir
}

Push-Location $InstallDir
try {
  Write-Host "Dang cai dat thu vien..." -ForegroundColor Cyan
  pnpm install

  Write-Host "Dang bien dich Kira Harness..." -ForegroundColor Cyan
  pnpm run build:artifacts
} finally {
  Pop-Location
}

New-Item -ItemType Directory -Force -Path $BinDir | Out-Null
$CmdPath = Join-Path $BinDir 'kira.cmd'
@"
@echo off
cd /d "$InstallDir"
if "%~1"=="" (
  pnpm kira web
) else (
  pnpm kira %*
)
"@ | Set-Content -Path $CmdPath -Encoding ASCII

$UserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if ($UserPath -notlike "*$BinDir*") {
  [Environment]::SetEnvironmentVariable('Path', "$UserPath;$BinDir", 'User')
}

Write-Host "`n[OK] Cai dat Kira Harness thanh cong!" -ForegroundColor Green
Write-Host "  - Mo terminal moi va chay: kira web  (hoac chi can go: kira)"
Write-Host "  - Tai khoan & API Key:     https://kiraai.vn`n"
