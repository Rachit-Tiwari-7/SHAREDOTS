import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const host = req.headers.get("host") ?? "localhost:3000";
  const protocol = req.headers.get("x-forwarded-proto") ?? "http";
  const defaultCoord = `${protocol}://${host.replace(/:3000$/, ":4000")}`;

  const rawCoord = url.searchParams.get("coordinator") || defaultCoord;
  const coordinator = rawCoord.replace(/\/+$/, "");
  const room = (url.searchParams.get("room") || "default-room").trim();
  const token = (url.searchParams.get("token") || "sec_default").trim();

  const script = `# Sharedots 1-Click Worker Onboarding Script (Windows PowerShell)
# Generated dynamically by Sharedots Dashboard Control Plane
$ErrorActionPreference = "Stop"

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  ⚡ SHAREDOTS WINDOWS WORKER ONBOARDING  " -ForegroundColor Cyan
Write-Host "========================================================" -ForegroundColor Cyan

$Coordinator = "${coordinator}"
$RoomId = "${room}"
$Token = "${token}"
$StateDir = Join-Path $Home ".sharedots"

New-Item -ItemType Directory -Force -Path (Join-Path $StateDir "state") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $StateDir "work") | Out-Null

Write-Host "[1/3] Saving local worker configuration..." -ForegroundColor Gray
$Config = @{
    coordinator = $Coordinator
    roomId = $RoomId
    token = $Token
    joinedAt = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
}
$Config | ConvertTo-Json | Set-Content (Join-Path $StateDir "worker-config.json") -Encoding UTF8

Write-Host "[2/3] Resolving Sharedots daemon executable..." -ForegroundColor Gray
$DaemonBin = $null
if (Get-Command "sharedots-daemon.exe" -ErrorAction SilentlyContinue) {
    $DaemonBin = "sharedots-daemon.exe"
} elseif (Test-Path ".\\target\\release\\sharedots-daemon.exe") {
    $DaemonBin = ".\\target\\release\\sharedots-daemon.exe"
} elseif (Test-Path ".\\target\\debug\\sharedots-daemon.exe") {
    $DaemonBin = ".\\target\\debug\\sharedots-daemon.exe"
} elseif (Get-Command "sharedots" -ErrorAction SilentlyContinue) {
    $DaemonBin = "sharedots"
}

Write-Host "[3/3] Starting worker in background..." -ForegroundColor Gray
if ($DaemonBin -eq "sharedots") {
    sharedots worker start --coordinator $Coordinator --room $RoomId --token $Token
} elseif ($DaemonBin) {
    $LogPath = Join-Path $StateDir "worker.log"
    $Proc = Start-Process -FilePath $DaemonBin -ArgumentList @(
        "--coordinator", $Coordinator,
        "--room-id", $RoomId,
        "--token", $Token,
        "--state-dir", (Join-Path $StateDir "state"),
        "--work-dir", (Join-Path $StateDir "work")
    ) -RedirectStandardOutput $LogPath -RedirectStandardError $LogPath -PassThru -WindowStyle Hidden
    $Proc.Id | Set-Content (Join-Path $StateDir "worker.pid")
    Write-Host "[OK] Worker daemon started with PID $($Proc.Id)." -ForegroundColor Green
} else {
    Write-Host "Notice: sharedots-daemon.exe not in PATH. Starting via npx..." -ForegroundColor Yellow
    Start-Process -FilePath "npx" -ArgumentList @("-y", "@sharedots/cli", "worker", "start", "--coordinator", $Coordinator, "--room", $RoomId, "--token", $Token) -WindowStyle Hidden
}

Write-Host ""
Write-Host "[OK] Connected to cluster room: $RoomId" -ForegroundColor Green
Write-Host "  Coordinator: $Coordinator" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan
`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
