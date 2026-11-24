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

  const script = `#!/usr/bin/env bash
set -euo pipefail

# Sharedots 1-Click Worker Onboarding Script (Linux / macOS)
# Generated dynamically by Sharedots Dashboard Control Plane

echo "========================================================"
echo "  ⚡ SHAREDOTS DISTRIBUTED COMPUTE WORKER ONBOARDING  "
echo "========================================================"

COORDINATOR="${coordinator}"
ROOM_ID="${room}"
TOKEN="${token}"
STATE_DIR="$HOME/.sharedots"

mkdir -p "$STATE_DIR/state" "$STATE_DIR/work"

echo "[1/3] Saving local worker configuration..."
cat <<EOF > "$STATE_DIR/worker-config.json"
{
  "coordinator": "$COORDINATOR",
  "roomId": "$ROOM_ID",
  "token": "$TOKEN",
  "joinedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")"
}
EOF

echo "[2/3] Checking Sharedots daemon binary..."
DAEMON_BIN=""
if command -v sharedots-daemon &> /dev/null; then
  DAEMON_BIN="sharedots-daemon"
elif [ -f "./target/release/sharedots-daemon" ]; then
  DAEMON_BIN="./target/release/sharedots-daemon"
elif [ -f "./target/debug/sharedots-daemon" ]; then
  DAEMON_BIN="./target/debug/sharedots-daemon"
elif command -v sharedots &> /dev/null; then
  DAEMON_BIN="sharedots"
fi

if [ -z "$DAEMON_BIN" ]; then
  echo "Notice: 'sharedots-daemon' not found in PATH."
  echo "Attempting to launch via sharedots CLI or background runner..."
  if command -v npx &> /dev/null; then
    npx -y @sharedots/cli worker start --coordinator "$COORDINATOR" --room "$ROOM_ID" --token "$TOKEN" &
    echo "✔ Background worker launched via npx runner."
    exit 0
  fi
fi

echo "[3/3] Launching worker daemon in background..."
if [ "$DAEMON_BIN" = "sharedots" ]; then
  sharedots worker start --coordinator "$COORDINATOR" --room "$ROOM_ID" --token "$TOKEN"
else
  nohup $DAEMON_BIN \\
    --coordinator "$COORDINATOR" \\
    --room-id "$ROOM_ID" \\
    --token "$TOKEN" \\
    --state-dir "$STATE_DIR/state" \\
    --work-dir "$STATE_DIR/work" \\
    >> "$STATE_DIR/worker.log" 2>&1 &
  WORKER_PID=$!
  echo $WORKER_PID > "$STATE_DIR/worker.pid"
  echo "✔ Worker started in background (PID $WORKER_PID)."
fi

echo ""
echo "✔ Node connected to room: $ROOM_ID"
echo "  Coordinator: $COORDINATOR"
echo "  Logs: $STATE_DIR/worker.log"
echo "========================================================"
`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "content-type": "text/x-shellscript; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
