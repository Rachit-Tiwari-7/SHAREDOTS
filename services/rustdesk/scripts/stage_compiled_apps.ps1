param(
    [ValidateSet("all", "windows", "android")]
    [string]$Target = "all",
    [switch]$SkipZip
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
$RustDeskRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path

$CompiledRoot = Join-Path $RepoRoot "compiled_apps"
$CompiledWinDir = Join-Path $CompiledRoot "windows"
$CompiledAndroidDir = Join-Path $CompiledRoot "android"
$WebDownloadsDir = Join-Path $RepoRoot "apps\web-frontend\public\downloads"

New-Item -ItemType Directory -Force -Path $CompiledWinDir, $CompiledAndroidDir, $WebDownloadsDir | Out-Null

# 1. Stage Windows Release bundle (Remote-Dots.exe + DLLs + data/)
if ($Target -in @("all", "windows")) {
    $WinReleaseDir = Join-Path $RustDeskRoot "flutter\build\windows\x64\runner\Release"
    $WinExe = Join-Path $WinReleaseDir "Remote-Dots.exe"
    if (Test-Path $WinExe) {
        Write-Host "Staging Windows Release from $WinReleaseDir -> $CompiledWinDir"
        Get-ChildItem $CompiledWinDir -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
        Copy-Item -Path (Join-Path $WinReleaseDir "*") -Destination $CompiledWinDir -Recurse -Force

        if (-not $SkipZip) {
            $WinZipCompiled = Join-Path $CompiledRoot "sharedots-remote-win64.zip"
            $WinZipWeb = Join-Path $WebDownloadsDir "sharedots-remote-win64.zip"
            if (Test-Path $WinZipCompiled) { Remove-Item $WinZipCompiled -Force }
            Compress-Archive -Path (Join-Path $CompiledWinDir "*") -DestinationPath $WinZipCompiled -CompressionLevel Optimal
            Copy-Item -Path $WinZipCompiled -Destination $WinZipWeb -Force
            Write-Host "Updated $WinZipCompiled and $WinZipWeb"
        }
    } else {
        Write-Warning "Windows Release not found at $WinExe — skipping Windows staging."
    }
}

# 2. Stage Android Release APK
if ($Target -in @("all", "android")) {
    $AndroidApkSrc = Join-Path $RustDeskRoot "flutter\build\app\outputs\flutter-apk\app-release.apk"
    if (Test-Path $AndroidApkSrc) {
        $AndroidApkCompiled = Join-Path $CompiledAndroidDir "sharedots-remote-android.apk"
        $AndroidApkWeb = Join-Path $WebDownloadsDir "sharedots-remote-android.apk"
        Copy-Item -Path $AndroidApkSrc -Destination $AndroidApkCompiled -Force
        Copy-Item -Path $AndroidApkSrc -Destination $AndroidApkWeb -Force
        Write-Host "Updated $AndroidApkCompiled and $AndroidApkWeb"
    } else {
        Write-Warning "Android APK not found at $AndroidApkSrc — skipping Android staging."
    }
}
