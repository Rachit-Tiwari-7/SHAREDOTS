param(
    [string]$ZipPath,
    [string]$OutputExePath
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..\..")).Path
if (-not $ZipPath) {
    $ZipPath = Join-Path $RepoRoot "compiled_apps\sharedots-remote-win64.zip"
}
if (-not $OutputExePath) {
    $OutputExePath = Join-Path $RepoRoot "compiled_apps\Remote-Dots-Setup.exe"
}

if (-not (Test-Path $ZipPath)) {
    throw "Source Windows zip payload not found at $ZipPath"
}

$Rustc = Get-Command "rustc" -ErrorAction SilentlyContinue
if (-not $Rustc) {
    throw "rustc was not found on PATH; cannot compile native single-file Remote-Dots-Setup.exe."
}

$StubSource = Join-Path $PSScriptRoot "windows_installer_stub.rs"
if (-not (Test-Path $StubSource)) {
    throw "Installer Rust source not found at $StubSource"
}

$OutDir = Split-Path -Parent $OutputExePath
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$StagingDir = Join-Path ([System.IO.Path]::GetTempPath()) ("remotedots-setup-build-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $StagingDir | Out-Null

try {
    $InstallPs1Path = Join-Path $StagingDir "install-remote-dots.ps1"
    $InstallPs1 = @'
param(
    [Parameter(Mandatory = $true)]
    [string]$PayloadZip
)

$ErrorActionPreference = "Stop"

$InstallDir = Join-Path $env:LOCALAPPDATA "Programs\Remote-Dots"
Write-Host "Staging Remote-Dots files..." -ForegroundColor Cyan

# Stop any running Remote-Dots instance before replacing DLLs/executable
Get-Process -Name "Remote-Dots" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 400

New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
Expand-Archive -LiteralPath $PayloadZip -DestinationPath $InstallDir -Force

$AppExe = Join-Path $InstallDir "Remote-Dots.exe"
if (-not (Test-Path $AppExe)) {
    throw "Installation failed: Remote-Dots.exe not found in $InstallDir"
}

# Clear any stale stop-service = 'Y' flag so --silent-install always registers and starts the service
$ConfigDir = Join-Path $env:APPDATA "Remote-Dots\config"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
foreach ($CfgName in @("Remote-Dots2.toml", "Remote-Dots.toml")) {
    $CfgPath = Join-Path $ConfigDir $CfgName
    if (Test-Path $CfgPath) {
        $Lines = Get-Content -LiteralPath $CfgPath -ErrorAction SilentlyContinue
        if ($Lines) {
            $Filtered = @($Lines | Where-Object { $_ -notmatch '^\s*stop-service\s*=' })
            if ($Filtered.Count -ne $Lines.Count) {
                [System.IO.File]::WriteAllLines($CfgPath, [string[]]$Filtered, $Utf8NoBom)
            }
        }
    }
}

# Attempt full system-service install (--silent-install) so Remote-Dots starts at Windows boot
# and works across UAC prompts / lock screen without requiring manual "Install" or "Start service".
$SystemDir = Join-Path $env:ProgramFiles "Remote-Dots"
$SystemExe = Join-Path $SystemDir "Remote-Dots.exe"
$SystemInstalled = $false
$RegRunPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"

function Wait-RemoteDotsServiceRunning {
    param([int]$Attempts = 15, [int]$DelayMs = 300)
    for ($i = 0; $i -lt $Attempts; $i++) {
        $svc = Get-Service -Name "Remote-Dots" -ErrorAction SilentlyContinue
        if ($svc -and $svc.Status -eq 'Running') {
            return $svc
        }
        Start-Sleep -Milliseconds $DelayMs
    }
    return (Get-Service -Name "Remote-Dots" -ErrorAction SilentlyContinue)
}

try {
    Write-Host "Configuring Remote-Dots Windows service and boot auto-start (accept UAC prompt once)..." -ForegroundColor Cyan
    $proc = Start-Process -FilePath $AppExe -ArgumentList "--silent-install" -WorkingDirectory $InstallDir -PassThru
    $deadline = (Get-Date).AddSeconds(45)
    while (-not $proc.HasExited -and (Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 300
        $svcCheck = Get-Service -Name "Remote-Dots" -ErrorAction SilentlyContinue
        if ($svcCheck -and $svcCheck.Status -eq 'Running') {
            break
        }
    }
    Start-Sleep -Milliseconds 600
    if (Test-Path $SystemExe) {
        $svc = Wait-RemoteDotsServiceRunning -Attempts 10 -DelayMs 300
        if (-not $svc -or $svc.Status -ne 'Running') {
            Write-Host "Ensuring Remote-Dots Windows service is registered and running..." -ForegroundColor Cyan
            try {
                Start-Process -FilePath $SystemExe -ArgumentList @('--service-control', 'create-service', 'Remote-Dots', $SystemExe) -Verb RunAs -PassThru -Wait | Out-Null
            } catch {
                # User may have cancelled UAC or service control exited non-zero
            }
            $svc = Wait-RemoteDotsServiceRunning -Attempts 15 -DelayMs 300
        }
        if ($svc -and $svc.Status -eq 'Running') {
            $SystemInstalled = $true
        }
    }
} catch {
    $SystemInstalled = $false
}

if ($SystemInstalled) {
    # Clean up temporary per-user staging/duplicates if a previous non-service install existed
    Remove-Item -Path (Join-Path ([Environment]::GetFolderPath("Desktop")) "Remote-Dots.lnk") -Force -ErrorAction SilentlyContinue
    Remove-Item -Path (Join-Path ([Environment]::GetFolderPath("Programs")) "Remote-Dots.lnk") -Force -ErrorAction SilentlyContinue
    Remove-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Remote-Dots" -Recurse -Force -ErrorAction SilentlyContinue
    Remove-ItemProperty -Path $RegRunPath -Name "Remote-Dots" -ErrorAction SilentlyContinue
    Remove-Item -Path $InstallDir -Recurse -Force -ErrorAction SilentlyContinue

    # Wait briefly for the service's --server IPC pipe before opening the GUI so it connects cleanly without "Start service"
    for ($i = 0; $i -lt 20; $i++) {
        try {
            $pipeNames = [System.IO.Directory]::GetFiles("\\.\pipe\", "Remote-Dots*")
            if ($pipeNames -contains "\\.\pipe\Remote-Dots\query") { break }
        } catch {
            # Ignore transient pipe enumeration errors while service starts
        }
        Start-Sleep -Milliseconds 250
    }

    Write-Host "Remote-Dots system service installed and running automatically!" -ForegroundColor Green
    Start-Process -FilePath $SystemExe -WorkingDirectory $SystemDir
    exit 0
}

Write-Warning "System service install was skipped or declined; falling back to per-user install with login tray auto-start."

# Generate clean per-user uninstaller script
$UninstallScript = Join-Path $InstallDir "uninstall-remote-dots.ps1"
$UninstallBody = @"
Get-Process -Name "Remote-Dots" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300
Remove-Item -Path "`$env:USERPROFILE\Desktop\Remote-Dots.lnk" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "`$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Remote-Dots.lnk" -Force -ErrorAction SilentlyContinue
Remove-Item -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Remote-Dots" -Recurse -Force -ErrorAction SilentlyContinue
Remove-ItemProperty -Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Run" -Name "Remote-Dots" -ErrorAction SilentlyContinue
Remove-Item -Path "$InstallDir" -Recurse -Force -ErrorAction SilentlyContinue
"@
Set-Content -Path $UninstallScript -Value $UninstallBody -Encoding UTF8

# Create Desktop and Start Menu shortcuts
$WshShell = New-Object -ComObject WScript.Shell
$DesktopShortcut = Join-Path ([Environment]::GetFolderPath("Desktop")) "Remote-Dots.lnk"
$StartMenuShortcut = Join-Path ([Environment]::GetFolderPath("Programs")) "Remote-Dots.lnk"

foreach ($ShortcutPath in @($DesktopShortcut, $StartMenuShortcut)) {
    $Shortcut = $WshShell.CreateShortcut($ShortcutPath)
    $Shortcut.TargetPath = $AppExe
    $Shortcut.WorkingDirectory = $InstallDir
    $Shortcut.IconLocation = "$AppExe,0"
    $Shortcut.Description = "Sharedots Remote-Dots P2P Remote Desktop"
    $Shortcut.Save()
}

# Register per-user Apps & Features entry and lightweight tray login startup
$RegPath = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Remote-Dots"
New-Item -Path $RegPath -Force | Out-Null
Set-ItemProperty -Path $RegPath -Name "DisplayName" -Value "Remote-Dots Desktop"
Set-ItemProperty -Path $RegPath -Name "Publisher" -Value "Sharedots"
Set-ItemProperty -Path $RegPath -Name "InstallLocation" -Value $InstallDir
Set-ItemProperty -Path $RegPath -Name "DisplayIcon" -Value "$AppExe,0"
Set-ItemProperty -Path $RegPath -Name "UninstallString" -Value "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$UninstallScript`""
Set-ItemProperty -Path $RegPath -Name "NoModify" -Value 1 -Type DWord
Set-ItemProperty -Path $RegPath -Name "NoRepair" -Value 1 -Type DWord

New-Item -Path $RegRunPath -Force | Out-Null
Set-ItemProperty -Path $RegRunPath -Name "Remote-Dots" -Value "`"$AppExe`" --tray"

Write-Host "Remote-Dots installed with login tray auto-start! Launching application..." -ForegroundColor Green
Start-Process -FilePath $AppExe -WorkingDirectory $InstallDir
'@
    Set-Content -Path $InstallPs1Path -Value $InstallPs1 -Encoding UTF8

    if (Test-Path $OutputExePath) {
        Remove-Item $OutputExePath -Force
    }

    $env:REMOTE_DOTS_PAYLOAD_ZIP = (Resolve-Path $ZipPath).Path
    $env:REMOTE_DOTS_INSTALL_PS1 = $InstallPs1Path

    & $Rustc.Source $StubSource "-C" "opt-level=2" "-C" "debuginfo=0" "-o" $OutputExePath
    $PdbPath = [System.IO.Path]::ChangeExtension($OutputExePath, ".pdb")
    Remove-Item -Path $PdbPath -Force -ErrorAction SilentlyContinue
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $OutputExePath)) {
        throw "rustc failed to compile installer (exit code $LASTEXITCODE)"
    }

    $Info = Get-Item $OutputExePath
    Write-Host "Built Windows installer: $($Info.FullName) ($([Math]::Round($Info.Length / 1MB, 2)) MB)" -ForegroundColor Green
}
finally {
    Remove-Item Env:REMOTE_DOTS_PAYLOAD_ZIP -ErrorAction SilentlyContinue
    Remove-Item Env:REMOTE_DOTS_INSTALL_PS1 -ErrorAction SilentlyContinue
    Remove-Item -Path $StagingDir -Recurse -Force -ErrorAction SilentlyContinue
}
