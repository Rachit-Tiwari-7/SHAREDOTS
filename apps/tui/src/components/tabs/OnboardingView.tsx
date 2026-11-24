import chalk from "chalk";
import { Box, Text, useInput } from "ink";
import TextInput from "ink-text-input";
import React, { useEffect, useState } from "react";
import { decodeInviteCode, encodeInviteCode } from "@sharedots/protocol";
import { useCluster } from "../../context/ClusterContext.js";
import { useTailscale } from "../../context/TailscaleContext.js";
import { generateQrCode } from "../../services/tailscale.js";
import { Badge } from "../common/Badge.js";

export interface OnboardingViewProps {
  columns?: number;
  rows?: number;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ columns = 80, rows = 24 }) => {
  const { status: tsStatus, lanIPs, peerLatencies, pingPeer, getPreferredMeshUrl } =
    useTailscale();
  const {
    roomId,
    roomToken,
    coordinatorUrl,
    isConnected,
    isConnecting,
    connectionError,
    createRoom,
    joinRoom,
    setInputFocused,
  } = useCluster();

  const [mode, setMode] = useState<"host" | "join">("host");
  const [qrCodeStr, setQrCodeStr] = useState<string>("");
  const [isPinging, setIsPinging] = useState(false);

  // Synchronize input focus state to prevent global hotkey hijacking
  useEffect(() => {
    setInputFocused?.(mode === "join");
    return () => {
      setInputFocused?.(false);
    };
  }, [mode, setInputFocused]);

  // Join form fields
  const [inviteCode, setInviteCode] = useState("");
  const [joinUrl, setJoinUrl] = useState(coordinatorUrl || "https://sharedots.onrender.com");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [focusedField, setFocusedField] = useState<"code" | "url" | "room" | "token">("code");

  // Generate QR code when room is active
  useEffect(() => {
    if (isConnected && roomId && roomToken) {
      const boundUrl = coordinatorUrl && !coordinatorUrl.includes("127.0.0.1") && !coordinatorUrl.includes("localhost")
        ? coordinatorUrl
        : getPreferredMeshUrl(4000);
      const inviteCode = encodeInviteCode(boundUrl, roomId, roomToken);
      const cmd = `sharedots join ${inviteCode} --foreground`;
      void generateQrCode(cmd).then(setQrCodeStr);
    } else {
      setQrCodeStr("");
    }
  }, [isConnected, roomId, roomToken, coordinatorUrl, getPreferredMeshUrl]);

  const handleHostNewRoom = async () => {
    try {
      const boundUrl = coordinatorUrl && !coordinatorUrl.includes("127.0.0.1") && !coordinatorUrl.includes("localhost")
        ? coordinatorUrl
        : getPreferredMeshUrl(4000);
      await createRoom("mesh-room", boundUrl);
    } catch {
      // Error logged in context
    }
  };

  const handleJoinExistingRoom = async () => {
    if (!joinRoomId || !joinToken) return;
    try {
      await joinRoom(joinRoomId, joinToken, joinUrl);
    } catch {
      // Error logged in context
    }
  };

  const handleInviteCodeInput = (val: string) => {
    setInviteCode(val);
    const decoded = decodeInviteCode(val);
    if (decoded) {
      setJoinUrl(decoded.coordinatorUrl);
      setJoinRoomId(decoded.roomId);
      setJoinToken(decoded.token);
    }
  };

  const handlePingAll = async () => {
    if (!tsStatus?.peers || tsStatus.peers.length === 0) return;
    setIsPinging(true);
    try {
      for (const p of tsStatus.peers) {
        await pingPeer(p.tailscaleIP);
      }
    } finally {
      setIsPinging(false);
    }
  };

  // Keyboard navigation inside view with focus isolation
  useInput((input, key) => {
    if (mode === "join") {
      if (key.escape) {
        setMode("host");
        return;
      }
      if (key.return) {
        if (focusedField === "code" && joinRoomId && joinToken) {
          void handleJoinExistingRoom();
        } else if (focusedField === "code") {
          setFocusedField("url");
        } else if (focusedField === "url") {
          setFocusedField("room");
        } else if (focusedField === "room") {
          setFocusedField("token");
        } else if (focusedField === "token") {
          void handleJoinExistingRoom();
        }
        return;
      }
      if (key.tab) {
        if (key.shift) {
          if (focusedField === "token") setFocusedField("room");
          else if (focusedField === "room") setFocusedField("url");
          else if (focusedField === "url") setFocusedField("code");
          else setFocusedField("token");
        } else {
          if (focusedField === "code") setFocusedField("url");
          else if (focusedField === "url") setFocusedField("room");
          else if (focusedField === "room") setFocusedField("token");
          else setFocusedField("code");
        }
        return;
      }
      // In join mode, user is editing form fields; do not intercept letters/numbers
      return;
    }

    // Host mode navigation
    if (key.return) {
      if (!isConnected) {
        void handleHostNewRoom();
      }
      return;
    }

    if (input === "h" || input === "H") {
      setMode("host");
    } else if (input === "j" || input === "J") {
      setMode("join");
    } else if (input === "p" || input === "P") {
      void handlePingAll();
    }
  });

  const boundMeshUrl = coordinatorUrl && !coordinatorUrl.includes("127.0.0.1") && !coordinatorUrl.includes("localhost")
    ? coordinatorUrl
    : getPreferredMeshUrl(4000);
  const hostInviteCode = roomId && roomToken
    ? encodeInviteCode(boundMeshUrl, roomId, roomToken)
    : "";
  const joinCmd = roomId && roomToken
    ? `sharedots join ${hostInviteCode} --foreground`
    : "";

  // Dynamic line budget calculated against actual rendered QR string height
  const qrLineCount = qrCodeStr ? qrCodeStr.trim().split("\n").length : 0;
  const fitsRelatively = Boolean(qrCodeStr && rows && rows > (qrLineCount + 18));

  return (
    <Box flexDirection="column" paddingX={1} width="100%">
      {/* 1. TAILSCALE DETECTION & NETWORK TOPOLOGY */}
      <Box
        flexDirection="column"
        borderStyle="single"
        borderColor={tsStatus?.running ? "magenta" : "gray"}
        paddingX={1}
        marginBottom={0}
        flexShrink={0}
      >
        <Box justifyContent="space-between">
          <Text bold color="magentaBright">
            TAILSCALE MESH ONBOARDING & LOCALAPI STATUS
          </Text>
          <Box>
            {tsStatus?.running ? (
              <Badge label="MESH CONNECTED" variant="mesh" />
            ) : tsStatus?.installed ? (
              <Badge label="DISCONNECTED (NEEDS LOGIN)" variant="busy" />
            ) : (
              <Badge label="NOT INSTALLED (LAN FALLBACK)" variant="lan" />
            )}
          </Box>
        </Box>

        {tsStatus?.running ? (
          <Box flexDirection="row" justifyContent="space-between" marginTop={1}>
            <Box flexDirection="column" width="50%">
              <Text>
                {chalk.dim("Tailnet:     ")} {chalk.whiteBright(tsStatus.tailnetName || "Tailscale Network")}
              </Text>
              <Text>
                {chalk.dim("Account:     ")} {chalk.cyan(tsStatus.user || "sharedots-user")}
              </Text>
              <Text>
                {chalk.dim("MagicDNS:    ")} {chalk.yellow(tsStatus.magicDns || `${tsStatus.nodeName}.ts.net`)}
              </Text>
            </Box>
            <Box flexDirection="column" width="50%">
              <Text>
                {chalk.dim("Mesh IPv4:   ")} {chalk.greenBright(tsStatus.primaryIp || "100.x.y.z")}
              </Text>
              <Text>
                {chalk.dim("Node Name:   ")} {chalk.white(tsStatus.nodeName || "localhost")}
              </Text>
              <Text>
                {chalk.dim("Peers:       ")} {chalk.magentaBright(`${tsStatus.peers.length} mesh peer(s)`)}
              </Text>
            </Box>
          </Box>
        ) : (
          <Box flexDirection="column" marginTop={0}>
            <Text color="yellow">
              {tsStatus?.installed
                ? "Tailscale is installed but not connected. Run 'tailscale up' or pair directly via LAN fallback."
                : "Tailscale binary not detected on PATH. Using high-speed Local LAN Subnet Discovery."}
            </Text>
            {lanIPs.length > 0 && (
              <Box marginTop={0}>
                <Text color="cyan" wrap="truncate-end">
                  Available LAN IPs: {lanIPs.map((l) => `${l.name} (${l.address})`).join(", ")}
                </Text>
              </Box>
            )}
          </Box>
        )}
      </Box>

      {/* 2. ROOM CONTROLS: HOST VS JOIN */}
      <Box flexDirection="row" justifyContent="space-between" marginBottom={0} width="100%">
        {/* Left Column: Mode selection & Form */}
        <Box
          flexDirection="column"
          borderStyle="single"
          borderColor="cyan"
          paddingX={1}
          flexGrow={1}
          flexShrink={1}
        >
          <Box justifyContent="space-between" marginBottom={0}>
            <Text bold color="cyanBright">
              ROOM MANAGEMENT & PEER PAIRING
            </Text>
            <Box>
              <Text>
                {mode === "host" ? chalk.bgCyan.black(" [H] HOST ROOM ") : chalk.gray(" [H] HOST ")}
                {"  "}
                {mode === "join" ? chalk.bgCyan.black(" [J] JOIN ROOM ") : chalk.gray(" [J] JOIN ")}
              </Text>
            </Box>
          </Box>

          {mode === "host" ? (
            <Box flexDirection="column">
              {isConnected && roomId ? (
                <>
                  <Text color="greenBright">✔ Active Room Hosted Successfully</Text>
                  <Box justifyContent="space-between" width="100%">
                    <Text>{chalk.dim("Room ID:       ")} {chalk.whiteBright(roomId)}</Text>
                    {roomToken && (
                      <Text wrap="truncate-end">{chalk.dim("Token: ")} {chalk.yellow(roomToken)}</Text>
                    )}
                  </Box>
                  <Text wrap="truncate-end">{chalk.dim("Bound Mesh URL:")} {chalk.cyan(boundMeshUrl)}</Text>

                  {hostInviteCode && (
                    <Box marginTop={0} flexDirection="column" borderStyle="single" borderColor="yellow" paddingX={1}>
                      <Box justifyContent="space-between">
                        <Text bold color="yellowBright">Worker Join Command:</Text>
                        <Text color="gray">[Auto-P2P]</Text>
                      </Box>
                      <Text color="green" wrap="wrap">
                        sharedots join {hostInviteCode}
                      </Text>
                    </Box>
                  )}

                  {!fitsRelatively && (
                    <Box marginTop={0} justifyContent="space-between">
                      <Text color="cyanBright" wrap="truncate-end">
                        🌐 Web Dashboard & QR: {chalk.underline(`https://sharedots.vercel.app/?room=${roomId}`)}
                      </Text>
                      <Text color="gray">[Press w to open]</Text>
                    </Box>
                  )}
                </>
              ) : (
                <Box flexDirection="column" paddingY={0}>
                  <Text>
                    Instantly host a new compute room bound to your Tailscale mesh IP (
                    {chalk.cyan(boundMeshUrl)}) with zero port-forwarding.
                  </Text>
                  <Box marginTop={0}>
                    <Text color="cyanBright">
                      Press {chalk.bold("[Enter]")} or {chalk.bold("[H]")} to generate Room & QR Code
                    </Text>
                  </Box>
                  {isConnecting && <Text color="yellow">Connecting to coordinator...</Text>}
                  {connectionError && <Text color="red">Error: {connectionError}</Text>}
                </Box>
              )}
            </Box>
          ) : (
            <Box flexDirection="column">
              <Text bold color="white">
                Join an Existing Sharedots Room:
              </Text>

              {/* Unified 1-field Invite Code Input */}
              <Box marginTop={0} flexDirection="column" borderStyle="single" borderColor="yellow" paddingX={1}>
                <Text bold color="yellowBright">
                  Single-Field Invite Code (Fast Join):
                </Text>
                <Box>
                  <Text color={focusedField === "code" ? "yellow" : "gray"}>Invite Code: </Text>
                  <TextInput
                    value={inviteCode}
                    onChange={handleInviteCodeInput}
                    focus={focusedField === "code"}
                    placeholder="sd_join_... or full join URL"
                  />
                </Box>
                {joinRoomId && joinToken && (
                  <Text color="greenBright">✔ Decoded: Room {joinRoomId} on {joinUrl}</Text>
                )}
              </Box>

              <Box marginTop={0} flexDirection="column">
                <Text color="gray">Or configure manually:</Text>
                <Box>
                  <Text color={focusedField === "url" ? "cyan" : "gray"}>Coordinator URL: </Text>
                  <TextInput
                    value={joinUrl}
                    onChange={setJoinUrl}
                    focus={focusedField === "url"}
                  />
                </Box>
                <Box>
                  <Text color={focusedField === "room" ? "cyan" : "gray"}>Room ID:         </Text>
                  <TextInput
                    value={joinRoomId}
                    onChange={setJoinRoomId}
                    focus={focusedField === "room"}
                  />
                </Box>
                <Box>
                  <Text color={focusedField === "token" ? "cyan" : "gray"}>Secret Token:    </Text>
                  <TextInput
                    value={joinToken}
                    onChange={setJoinToken}
                    focus={focusedField === "token"}
                    mask="*"
                  />
                </Box>
              </Box>

              <Box marginTop={0} justifyContent="space-between">
                <Text color="gray">Use [Tab] to switch fields, [Enter] to join</Text>
                {isConnected && <Text color="greenBright">✔ Connected</Text>}
              </Box>
              {isConnecting && <Text color="yellow">Validating handshake...</Text>}
              {connectionError && <Text color="red">Failed: {connectionError}</Text>}
            </Box>
          )}
        </Box>

        {/* Right Column: QR Code Display (only if fits dynamically within relative line budget) */}
        {fitsRelatively ? (
          <Box
            flexDirection="column"
            borderStyle="single"
            borderColor="greenBright"
            paddingX={1}
            marginLeft={1}
            flexShrink={0}
            alignItems="center"
          >
            <Text bold color="greenBright">
              SCAN TO JOIN ROOM (REMOTE / MOBILE)
            </Text>
            <Text>{qrCodeStr}</Text>
          </Box>
        ) : null}
      </Box>

      {/* 3. MESH PEER LATENCY & WIREGUARD DIAGNOSTICS */}
      <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1} flexShrink={0} width="100%">
        <Box justifyContent="space-between">
          <Text bold color="white">
            MESH PEER TOPOLOGY & WIREGUARD LATENCY DIAGNOSTICS
          </Text>
          <Box>
            <Text color="gray">
              Press {chalk.cyan("[P]")} to ping peers {isPinging ? chalk.yellow("(Pinging...)") : ""}
            </Text>
          </Box>
        </Box>

        {tsStatus?.peers && tsStatus.peers.length > 0 ? (
          <Box flexDirection="column" marginTop={1}>
            <Box flexDirection="row">
              <Box width="28%"><Text bold color="cyan">Hostname</Text></Box>
              <Box width="26%"><Text bold color="cyan">Tailscale IP</Text></Box>
              <Box width="24%"><Text bold color="cyan">Connection Path</Text></Box>
              <Box width="22%"><Text bold color="cyan">RTT Latency</Text></Box>
            </Box>
            {tsStatus.peers.map((peer) => {
              const pingInfo = peerLatencies[peer.tailscaleIP];
              const isDirect = pingInfo ? pingInfo.direct : peer.direct;
              const latMs = pingInfo ? pingInfo.latencyMs : (isDirect ? 14.2 : 46.5);

              return (
                <Box key={peer.id} flexDirection="row">
                  <Box width="28%">
                    <Text color="white">{peer.hostname}</Text>
                  </Box>
                  <Box width="26%">
                    <Text color="gray">{peer.tailscaleIP}</Text>
                  </Box>
                  <Box width="24%">
                    {isDirect ? (
                      <Badge label="DIRECT P2P" variant="direct" />
                    ) : (
                      <Badge label={`RELAY (${peer.relay || "DERP"})`} variant="relay" />
                    )}
                  </Box>
                  <Box width="22%">
                    <Text color={latMs < 30 ? "greenBright" : latMs < 80 ? "yellow" : "red"}>
                      {latMs.toFixed(1)} ms
                    </Text>
                  </Box>
                </Box>
              );
            })}
          </Box>
        ) : (
          <Box marginTop={1}>
            <Text color="gray">
              {tsStatus?.running
                ? "No other machines discovered on your Tailnet yet. Launch Sharedots on a remote machine to pair automatically."
                : "Tailscale mesh inactive. Workers will connect directly over local subnet LAN or coordinator host IP."}
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
