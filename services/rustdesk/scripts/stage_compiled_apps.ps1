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

# 1. Stage Windows Release bundle (Remote-Dots.exe + DLLs + data/) and build single-file Setup.exe
if ($Target -in @("all", "windows")) {
    $WinReleaseDir = Join-Path $RustDeskRoot "flutter\build\windows\x64\runner\Release"
    $WinExe = Join-Path $WinReleaseDir "Remote-Dots.exe"
    $WinZipCompiled = Join-Path $CompiledRoot "sharedots-remote-win64.zip"
    $WinSetupCompiled = Join-Path $CompiledRoot "Remote-Dots-Setup.exe"
    $WinSetupWeb = Join-Path $WebDownloadsDir "Remote-Dots-Setup.exe"

    if (Test-Path $WinExe) {
        Write-Host "Staging Windows Release from $WinReleaseDir -> $CompiledWinDir"
        Get-ChildItem $CompiledWinDir -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
        Copy-Item -Path (Join-Path $WinReleaseDir "*") -Destination $CompiledWinDir -Recurse -Force

        if (-not $SkipZip) {
            if (Test-Path $WinZipCompiled) { Remove-Item $WinZipCompiled -Force }
            Compress-Archive -Path (Join-Path $CompiledWinDir "*") -DestinationPath $WinZipCompiled -CompressionLevel Optimal
            Write-Host "Updated payload archive $WinZipCompiled"
        }
    } else {
        Write-Warning "Windows Release not found at $WinExe -- using existing zip payload if present."
    }

    if (Test-Path $WinZipCompiled) {
        $BuildInstallerScript = Join-Path $PSScriptRoot "build_windows_installer.ps1"
        & $BuildInstallerScript -ZipPath $WinZipCompiled -OutputExePath $WinSetupCompiled
        Copy-Item -Path $WinSetupCompiled -Destination $WinSetupWeb -Force
        Write-Host "Updated installer $WinSetupCompiled and $WinSetupWeb"
    } else {
        Write-Warning "Windows zip payload not found at $WinZipCompiled -- skipping installer generation."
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
        Write-Warning "Android APK not found at $AndroidApkSrc -- skipping Android staging."
    }
}
