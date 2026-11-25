# Build Sharedots Remote (.exe and .apk) and stage into apps/web-frontend/public/downloads/
$ErrorActionPreference = "Stop"

$CrossDeskRoot = Split-Path -Parent $PSScriptRoot
$RepoRoot = Split-Path -Parent (Split-Path -Parent $CrossDeskRoot)
$OutDir = Join-Path $RepoRoot "apps\web-frontend\public\downloads"

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

# 1. Windows Desktop (.exe)
if (-not (Get-Command xmake -ErrorAction SilentlyContinue)) {
  throw "xmake (>= 3.1.1) is required to build Windows .exe. Install via: winget install xmake"
}

Push-Location $CrossDeskRoot
try {
  xmake f -y -m release
  xmake
  $Exe = Get-ChildItem -Path (Join-Path $CrossDeskRoot "build") -Recurse -Filter "CrossDesk.exe" | Select-Object -First 1
  if ($Exe) {
    Copy-Item $Exe.FullName (Join-Path $OutDir "sharedots-remote-win64.exe") -Force
    Write-Host "Staged Windows binary to $OutDir\sharedots-remote-win64.exe"
  }
} finally {
  Pop-Location
}

# 2. Android Client (.apk)
$AndroidDir = Join-Path $CrossDeskRoot "apps\android"
Push-Location $AndroidDir
try {
  .\gradlew.bat assembleRelease
  $Apk = Get-ChildItem -Path (Join-Path $AndroidDir "app\build\outputs\apk\release") -Filter "*.apk" | Select-Object -First 1
  if ($Apk) {
    Copy-Item $Apk.FullName (Join-Path $OutDir "sharedots-remote-android.apk") -Force
    Write-Host "Staged Android APK to $OutDir\sharedots-remote-android.apk"
  }
} finally {
  Pop-Location
}
