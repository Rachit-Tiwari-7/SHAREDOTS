import chalk from "chalk";
import { Box, Text, useInput, useStdout } from "ink";
import TextInput from "ink-text-input";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { copyTextToClipboard } from "@sharedots/presets";
import { decodeInviteCode, encodeInviteCode } from "@sharedots/protocol";
import { useCluster } from "../../context/ClusterContext.js";
import { constructDashboardBridgeUrl } from "../../services/dashboard-bridge.js";
import { generateQrCode, getLocalLanIPs } from "../../services/network.js";
import { Badge } from "../common/Badge.js";
import { CircuitLogo } from "../common/CircuitLogo.js";

export interface OnboardingViewProps {
  columns?: number;
  rows?: number;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ columns, rows }) => {
  const { stdout } = useStdout();
  const [liveDims, setLiveDims] = useState<{ columns: number; rows: number }>({
    columns: stdout?.columns || 80,
    rows: stdout?.rows || 24,
  });

  useEffect(() => {
    if ((columns !== undefined && rows !== undefined) || !stdout) return;
    const onResize = () => {
      setLiveDims({
        columns: stdout.columns || 80,
        rows: stdout.rows || 24,
      });
    };
    stdout.on("resize", onResize);
    return () => {
      stdout.off("resize", onResize);
    };
  }, [columns, rows, stdout]);

  const effectiveColumns = columns ?? liveDims.columns;
  const effectiveRows = rows ?? liveDims.rows;
  const showCircuitLogo = effectiveColumns >= 60 && effectiveRows >= 20;
  const lanIPs = useMemo(() => getLocalLanIPs(), []);
  const {
    roomId,
    roomToken,
    coordinatorUrl,
    isConnected,
    isConnecting,
    connectionError,
    workers,
    createRoom,
    joinRoom,
    refreshWorkers,
    setInputFocused,
  } = useCluster();

  const [mode, setMode] = useState<"host" | "join">("host");
  const [isEditingJoin, setIsEditingJoin] = useState<boolean>(false);
  const [qrCodeStr, setQrCodeStr] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const copyTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastAutoJoinedKeyRef = useRef<string>("");

  const getPreferredCoordinatorUrl = () => {
    if (coordinatorUrl && !coordinatorUrl.includes("127.0.0.1") && !coordinatorUrl.includes("localhost")) {
      return coordinatorUrl;
    }
    if (lanIPs.length > 0 && lanIPs[0]) {
      return `http://${lanIPs[0].address}:4000`;
    }
    return coordinatorUrl || "https://sharedots.onrender.com";
  };

  // Synchronize input focus state only while actively editing Join text inputs
  useEffect(() => {
    setInputFocused?.(mode === "join" && isEditingJoin);
    return () => {
      setInputFocused?.(false);
    };
  }, [mode, isEditingJoin, setInputFocused]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Join form fields
  const [inviteCode, setInviteCode] = useState("");
  const [joinUrl, setJoinUrl] = useState(coordinatorUrl || "https://sharedots.onrender.com");
  const [joinRoomId, setJoinRoomId] = useState("");
  const [joinToken, setJoinToken] = useState("");
  const [focusedField, setFocusedField] = useState<"code" | "url" | "room" | "token">("code");

  // Generate QR code when room is active
  useEffect(() => {
    if (isConnected && roomId && roomToken) {
      const boundUrl = getPreferredCoordinatorUrl();
      const inviteCode = encodeInviteCode(boundUrl, roomId, roomToken);
      const cmd = `sharedots join ${inviteCode} --foreground`;
      void generateQrCode(cmd).then(setQrCodeStr);
    } else {
      setQrCodeStr("");
    }
  }, [isConnected, roomId, roomToken, coordinatorUrl, lanIPs]);

  const handleHostNewRoom = async () => {
    try {
      const boundUrl = getPreferredCoordinatorUrl();
      await createRoom("mesh-room", boundUrl);
    } catch {
      // Error logged in context
    }
  };

  const handleJoinExistingRoom = async (
    rId = joinRoomId,
    tok = joinToken,
    url = joinUrl,
  ) => {
    if (!rId || !tok) return;
    setIsEditingJoin(false);
    setInputFocused?.(false);
    try {
      await joinRoom(rId, tok, url);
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
      // Exit input capture synchronously so global hotkeys (like 'w') work right away
      setIsEditingJoin(false);
      setInputFocused?.(false);

      const joinKey = `${decoded.coordinatorUrl}|${decoded.roomId}|${decoded.token}`;
      if (lastAutoJoinedKeyRef.current !== joinKey) {
        lastAutoJoinedKeyRef.current = joinKey;
        void handleJoinExistingRoom(decoded.roomId, decoded.token, decoded.coordinatorUrl);
      }
    }
  };

  const handleCopyText = (text: string, label = "Invite code") => {
    if (!text) return;
    const copied = copyTextToClipboard(text);
    setCopyFeedback(
      copied
        ? `✔ ${label} copied to clipboard`
        : `${label}: ${text}`,
    );
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopyFeedback(null), 2500);
  };

  const handleRefreshAll = async () => {
    setIsRefreshing(true);
    try {
      await refreshWorkers();
    } finally {
      setIsRefreshing(false);
    }
  };

  const boundMeshUrl = getPreferredCoordinatorUrl();
  const activeInviteCoord = mode === "join" && coordinatorUrl ? coordinatorUrl : boundMeshUrl;
  const hostInviteCode = roomId && roomToken
    ? encodeInviteCode(activeInviteCoord, roomId, roomToken)
    : "";

  // Keyboard navigation inside view with focus isolation
  useInput((input, key) => {
    if (mode === "join" && isEditingJoin) {
      if (key.escape) {
        setIsEditingJoin(false);
        setInputFocused?.(false);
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
      // While editing join fields, do not intercept letters/numbers
      return;
    }

    // Decoded/idle Join mode hotkeys (global hotkeys like 'w', '1-5', 'q' remain unlocked!)
    if (mode === "join") {
      if (key.escape || input === "h" || input === "H") {
        setIsEditingJoin(false);
        setInputFocused?.(false);
        setMode("host");
        return;
      }
      if (input === "i" || input === "I" || input === "e" || input === "E" || input === "j" || input === "J") {
        setFocusedField("code");
        setIsEditingJoin(true);
        setInputFocused?.(true);
        return;
      }
      if ((input === "c" || input === "C") && hostInviteCode) {
        handleCopyText(hostInviteCode, "Invite code");
        return;
      }
      if (key.return && joinRoomId && joinToken) {
        void handleJoinExistingRoom();
        return;
      }
      if (input === "p" || input === "P") {
        void handleRefreshAll();
      }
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
      setIsEditingJoin(false);
      setInputFocused?.(false);
      setMode("host");
    } else if (input === "j" || input === "J") {
      lastAutoJoinedKeyRef.current = "";
      setFocusedField("code");
      setIsEditingJoin(true);
      setInputFocused?.(true);
      setMode("join");
    } else if ((input === "c" || input === "C") && hostInviteCode) {
      handleCopyText(hostInviteCode, "Invite code");
    } else if (input === "p" || input === "P") {
      void handleRefreshAll();
    }
  });

  const joinCmd = roomId && roomToken
    ? `sharedots join ${hostInviteCode} --foreground`
    : "";
  const dashboardBridgeUrl = roomId
    ? constructDashboardBridgeUrl({
        coordinatorUrl: coordinatorUrl || boundMeshUrl,
        roomId,
        roomToken,
      }).hostedUrl
    : "";

  // Dynamic line budget calculated against actual rendered QR string height
  const qrLineCount = qrCodeStr ? qrCodeStr.trim().split("\n").length : 0;
  const fitsRelatively = Boolean(qrCodeStr && effectiveRows > (qrLineCount + 18));

  return (
    <Box flexDirection="column" paddingX={1} width="100%" minWidth={0}>
      {/* TOP SECTION: Status + Room Management (Left) & CircuitLogo (Right when >= 60x20) */}
      <Box flexDirection="row" width="100%" minWidth={0} flexShrink={0} alignItems="flex-start">
        <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
          {/* 1. COORDINATOR & NETWORK STATUS */}
          <Box
            flexDirection="column"
            borderStyle="single"
            borderColor={isConnected ? "green" : "cyan"}
            paddingX={1}
            marginBottom={0}
            flexShrink={0}
            minWidth={0}
          >
            <Box justifyContent="space-between" minWidth={0}>
              <Text bold color="cyanBright" wrap="truncate-end">
                {showCircuitLogo ? "COORDINATOR & CLUSTER NETWORK STATUS" : "◈ SHAREDOTS MESH │ STATUS"}
              </Text>
              <Box flexShrink={0} marginLeft={1}>
                {isConnected ? (
                  <Badge label="COORDINATOR CONNECTED" variant="mesh" />
                ) : (
                  <Badge label="READY (HTTPS / LAN)" variant="lan" />
                )}
              </Box>
            </Box>

            <Box flexDirection="column" marginTop={0} minWidth={0}>
              <Text color="white" wrap="truncate-end">
                {chalk.dim("Coordinator: ")} {chalk.cyan(coordinatorUrl || "https://sharedots.onrender.com")}
              </Text>
              {lanIPs.length > 0 && (
                <Box marginTop={0} minWidth={0}>
                  <Text color="cyan" wrap="truncate-end">
                    Local LAN IPs: {lanIPs.map((l) => `${l.name} (${l.address})`).join(", ")}
                  </Text>
                </Box>
              )}
            </Box>
          </Box>

          {/* 2. ROOM CONTROLS: HOST VS JOIN */}
          <Box flexDirection="row" justifyContent="space-between" marginBottom={0} width="100%" minWidth={0}>
            {/* Left Column: Mode selection & Form */}
            <Box
              flexDirection="column"
              borderStyle="single"
              borderColor="cyan"
              paddingX={1}
              flexGrow={1}
              flexShrink={1}
              minWidth={0}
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
                  <Box justifyContent="space-between" width="100%" minWidth={0}>
                    <Box flexShrink={0} marginRight={2}>
                      <Text>{chalk.dim("Room ID:")} {chalk.whiteBright(roomId)}</Text>
                    </Box>
                    {roomToken && (
                      <Box flexShrink={1} minWidth={0}>
                        <Text wrap="truncate-end">{chalk.dim("Token:")} {chalk.yellow(roomToken)}</Text>
                      </Box>
                    )}
                  </Box>
                  <Text wrap="truncate-end">{chalk.dim("Bound Mesh URL:")} {chalk.cyan(boundMeshUrl)}</Text>

                  {hostInviteCode && (
                    <Box marginTop={0} flexDirection="column">
                      <Box justifyContent="space-between">
                        <Text bold color="yellowBright">
                          Pastable Invite Code {chalk.cyan("[C] Copy")}:
                        </Text>
                        <Text color="gray">
                          {copyFeedback ? chalk.greenBright(copyFeedback) : "[Auto-P2P]"}
                        </Text>
                      </Box>
                      <Text color="greenBright" wrap="truncate-end">
                        {hostInviteCode}
                      </Text>
                      <Text color="gray" wrap="truncate-end">
                        CLI: sharedots join {hostInviteCode}
                      </Text>
                    </Box>
                  )}

                  {!fitsRelatively && dashboardBridgeUrl && (
                    <Box marginTop={0} justifyContent="space-between" width="100%" minWidth={0}>
                      <Box flexShrink={1} minWidth={0}>
                        <Text color="cyanBright" wrap="truncate-end">
                          🌐 Web Dashboard: {chalk.underline(dashboardBridgeUrl)}
                        </Text>
                      </Box>
                      <Box flexShrink={0} marginLeft={1}>
                        <Text color="gray">[Press w to open]</Text>
                      </Box>
                    </Box>
                  )}
                </>
              ) : (
                <Box flexDirection="column" paddingY={0}>
                  <Text>
                    Instantly host a new compute room on{" "}
                    {chalk.cyan(boundMeshUrl)} with zero port-forwarding.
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
              <Box marginTop={0} flexDirection="column" borderStyle="single" borderColor={isEditingJoin ? "yellow" : "green"} paddingX={1}>
                <Box justifyContent="space-between" minWidth={0}>
                  <Text bold color={isEditingJoin ? "yellowBright" : "greenBright"} wrap="truncate-end">
                    {isEditingJoin ? "Invite Code (Paste sd_join_...):" : "Invite Code (Hotkeys Active):"}
                  </Text>
                  <Box flexShrink={0} marginLeft={1}>
                    <Text color="gray">
                      {isEditingJoin ? "[Esc] Cancel" : "[I] Edit [W] Web"}
                    </Text>
                  </Box>
                </Box>
                <Box>
                  <Text color={isEditingJoin && focusedField === "code" ? "yellow" : "gray"}>Invite Code: </Text>
                  <TextInput
                    value={inviteCode}
                    onChange={handleInviteCodeInput}
                    focus={isEditingJoin && focusedField === "code"}
                    placeholder="sd_join_... or full join URL"
                  />
                </Box>
                {joinRoomId && joinToken && (
                  <Text color="greenBright">
                    ✔ Decoded: Room {joinRoomId} on {joinUrl} — Press [w] for Web Dashboard
                  </Text>
                )}
              </Box>

              <Box marginTop={0} flexDirection="column">
                <Text color="gray">Or configure manually:</Text>
                <Box>
                  <Text color={isEditingJoin && focusedField === "url" ? "cyan" : "gray"}>Coordinator URL: </Text>
                  <TextInput
                    value={joinUrl}
                    onChange={setJoinUrl}
                    focus={isEditingJoin && focusedField === "url"}
                  />
                </Box>
                <Box>
                  <Text color={isEditingJoin && focusedField === "room" ? "cyan" : "gray"}>Room ID:         </Text>
                  <TextInput
                    value={joinRoomId}
                    onChange={setJoinRoomId}
                    focus={isEditingJoin && focusedField === "room"}
                  />
                </Box>
                <Box>
                  <Text color={isEditingJoin && focusedField === "token" ? "cyan" : "gray"}>Secret Token:    </Text>
                  <TextInput
                    value={joinToken}
                    onChange={setJoinToken}
                    focus={isEditingJoin && focusedField === "token"}
                    mask="*"
                  />
                </Box>
              </Box>

              <Box marginTop={0} justifyContent="space-between">
                <Text color="gray">
                  {isEditingJoin
                    ? "[Tab] Switch fields  [Enter] Join  [Esc] Cancel"
                    : "[W] Open Dashboard  [C] Copy Code  [I] Edit  [H] Host"}
                </Text>
                {copyFeedback ? (
                  <Text color="greenBright">{copyFeedback}</Text>
                ) : (
                  isConnected && <Text color="greenBright">✔ Connected</Text>
                )}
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
        </Box>

        {/* Animated Circuit Logo (hidden gracefully when terminal < 60x20) */}
        {showCircuitLogo && (
          <Box
            flexDirection="column"
            borderStyle="single"
            borderColor="cyan"
            marginLeft={1}
            flexShrink={0}
            alignItems="center"
          >
            <CircuitLogo paused={isEditingJoin || isConnected} intervalMs={180} />
          </Box>
        )}
      </Box>

      {/* 3. CONNECTED CLUSTER NODES */}
      <Box flexDirection="column" borderStyle="single" borderColor="gray" paddingX={1} flexShrink={1} width="100%" minWidth={0} overflow="hidden">
        <Box justifyContent="space-between">
          <Text bold color="white">
            CONNECTED CLUSTER NODES
          </Text>
          <Box>
            <Text color="gray">
              Press {chalk.cyan("[P]")} to refresh nodes {isRefreshing ? chalk.yellow("(Refreshing...)") : ""}
            </Text>
          </Box>
        </Box>

        {workers.length > 0 ? (
          <Box flexDirection="column" marginTop={1}>
            <Box flexDirection="row">
              <Box width="28%"><Text bold color="cyan">Hostname</Text></Box>
              <Box width="26%"><Text bold color="cyan">IP Address</Text></Box>
              <Box width="24%"><Text bold color="cyan">Status</Text></Box>
              <Box width="22%"><Text bold color="cyan">RTT Latency</Text></Box>
            </Box>
            {workers.map((w) => (
              <Box key={w.workerId} flexDirection="row">
                <Box width="28%">
                  <Text color="white">{w.hostname}</Text>
                </Box>
                <Box width="26%">
                  <Text color="gray">{w.ip}</Text>
                </Box>
                <Box width="24%">
                  <Badge
                    label={w.status}
                    variant={w.status === "IDLE" ? "direct" : w.status === "BUSY" ? "busy" : "relay"}
                  />
                </Box>
                <Box width="22%">
                  <Text color={w.latencyMs < 30 ? "greenBright" : w.latencyMs < 80 ? "yellow" : "red"}>
                    {w.latencyMs.toFixed(1)} ms
                  </Text>
                </Box>
              </Box>
            ))}
          </Box>
        ) : (
          <Box marginTop={0}>
            <Text color="gray" wrap="truncate-end">
              No worker nodes connected to this room yet. Run &apos;sharedots join&apos; on a machine to connect via HTTPS.
            </Text>
          </Box>
        )}
      </Box>
    </Box>
  );
};
