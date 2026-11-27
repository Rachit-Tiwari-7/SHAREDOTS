export interface DecodedInvite {
  coordinatorUrl: string;
  roomId: string;
  token: string;
}

function toBase64Url(str: string): string {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(str, "utf8").toString("base64url");
  }
  const utf8Bytes = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
    String.fromCharCode(Number.parseInt(p1, 16)),
  );
  return btoa(utf8Bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): string {
  const normalized = b64url.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (typeof Buffer !== "undefined") {
    return Buffer.from(normalized, "base64url").toString("utf8");
  }
  let b64 = normalized.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  const raw = atob(b64);
  return decodeURIComponent(
    Array.prototype.map
      .call(raw, (c: string) => `%${(`00${c.charCodeAt(0).toString(16)}`).slice(-2)}`)
      .join(""),
  );
}

export function encodeInviteCode(coordinatorUrl: string, roomId: string, token: string): string {
  if (!coordinatorUrl || !roomId || !token) {
    throw new Error("coordinatorUrl, roomId, and token are required to encode an invite code");
  }
  const cleanUrl = coordinatorUrl.trim().replace(/\/+$/, "");
  const payload = JSON.stringify({
    c: cleanUrl,
    r: roomId.trim(),
    t: token.trim(),
  });
  const b64 = toBase64Url(payload);
  return `sd_join_${b64}`;
}

export function decodeInviteCode(rawInput: string): DecodedInvite | null {
  if (!rawInput || typeof rawInput !== "string") return null;
  const trimmed = rawInput.trim();

  // 1. Extract sd_join_ token if present in a URL, CLI command, fragment, or bare string
  const match = trimmed.match(/sd_join_[A-Za-z0-9_+/=-]+/);
  if (match) {
    const code = match[0];
    const b64 = code.slice("sd_join_".length);
    try {
      const jsonStr = fromBase64Url(b64);
      const data = JSON.parse(jsonStr) as Record<string, unknown>;
      if (
        typeof data.c === "string" &&
        typeof data.r === "string" &&
        typeof data.t === "string" &&
        data.c.trim() &&
        data.r.trim() &&
        data.t.trim()
      ) {
        return {
          coordinatorUrl: data.c.trim().replace(/\/+$/, ""),
          roomId: data.r.trim(),
          token: data.t.trim(),
        };
      }
    } catch {
      return null;
    }
  }

  // 2. Fallback: support dashboard/join URLs with ?room=...&token=...&coordinator=...
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const roomId = (parsed.searchParams.get("room") || parsed.searchParams.get("roomId") || "").trim();
      const token = (parsed.searchParams.get("token") || parsed.searchParams.get("secret") || "").trim();
      const coord = (parsed.searchParams.get("coordinator") || "https://sharedots.onrender.com")
        .trim()
        .replace(/\/+$/, "");
      if (roomId && token && coord) {
        return { coordinatorUrl: coord, roomId, token };
      }
    } catch {
      return null;
    }
  }

  return null;
}
