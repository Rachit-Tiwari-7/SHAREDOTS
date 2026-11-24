import { NextRequest, NextResponse } from "next/server";
import { computeRequestSignature } from "@sharedots/protocol";

const DEFAULT_COORDINATOR_URL = (process.env.COORDINATOR_URL ?? "https://sharedots.onrender.com").replace(/\/$/, "");
const COORDINATOR_API_KEY = process.env.SHAREDOTS_API_KEY?.trim() || undefined;

async function proxy(req: NextRequest, params: { path: string[] }) {
  const targetPath = `/api/${params.path.join("/")}`;
  const customCoord = req.headers.get("x-sharedots-coordinator") ?? req.nextUrl.searchParams.get("coordinator");
  const coordinatorUrl = (customCoord || DEFAULT_COORDINATOR_URL).replace(/\/$/, "");

  const upstreamParams = new URLSearchParams(req.nextUrl.searchParams);
  upstreamParams.delete("coordinator");
  upstreamParams.delete("token");
  const upstreamQs = upstreamParams.toString() ? `?${upstreamParams.toString()}` : "";
  const targetUrl = `${coordinatorUrl}${targetPath}${upstreamQs}`;

  try {
    const headers: Record<string, string> = {
      "content-type": req.headers.get("content-type") ?? "application/json",
    };
    if (COORDINATOR_API_KEY) {
      headers["x-sharedots-api-key"] = COORDINATOR_API_KEY;
    }

    let bodyStr: string | undefined;
    if (req.method !== "GET" && req.method !== "HEAD") {
      bodyStr = await req.text();
    }

    // Transparent HMAC signing for room-authenticated endpoints (jobs submission & cancellation)
    let roomId = req.headers.get("x-sharedots-room") ?? req.nextUrl.searchParams.get("room") ?? undefined;
    let roomToken = req.headers.get("x-sharedots-token") ?? req.nextUrl.searchParams.get("token") ?? undefined;

    if (bodyStr && (!roomId || !roomToken)) {
      try {
        const parsedBody = JSON.parse(bodyStr) as Record<string, unknown>;
        if (typeof parsedBody.roomId === "string" && !roomId) {
          roomId = parsedBody.roomId;
        }
        if (typeof parsedBody.token === "string" && !roomToken) {
          roomToken = parsedBody.token;
        } else if (typeof parsedBody.roomSecret === "string" && !roomToken) {
          roomToken = parsedBody.roomSecret;
        }
      } catch {
        // Not JSON or empty body
      }
    }

    // Default room fallback if not explicitly provided
    if (!roomId) {
      roomId = process.env.SHAREDOTS_ROOM_ID ?? "default-room";
    }
    if (!roomToken) {
      roomToken = process.env.SHAREDOTS_TOKEN ?? "sec_default";
    }

    // If client hasn't pre-signed the request, generate HMAC signature transparently
    if (roomId && roomToken && !req.headers.get("x-sharedots-sig")) {
      const tsSec = Math.floor(Date.now() / 1000);
      const sig = computeRequestSignature(roomToken, req.method, targetPath, tsSec, roomId);
      headers["x-sharedots-room"] = roomId;
      headers["x-sharedots-ts"] = String(tsSec);
      headers["x-sharedots-sig"] = sig;
    } else {
      // Forward any explicit client auth headers
      if (req.headers.get("x-sharedots-room")) headers["x-sharedots-room"] = req.headers.get("x-sharedots-room")!;
      if (req.headers.get("x-sharedots-ts")) headers["x-sharedots-ts"] = req.headers.get("x-sharedots-ts")!;
      if (req.headers.get("x-sharedots-sig")) headers["x-sharedots-sig"] = req.headers.get("x-sharedots-sig")!;
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: bodyStr,
      cache: "no-store",
    });

    const body = await upstream.text();
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Coordinator unreachable",
        coordinatorUrl,
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 503 },
    );
  }
}

export async function GET(req: NextRequest, context: { params: { path: string[] } }) {
  return proxy(req, context.params);
}

export async function POST(req: NextRequest, context: { params: { path: string[] } }) {
  return proxy(req, context.params);
}

export async function PUT(req: NextRequest, context: { params: { path: string[] } }) {
  return proxy(req, context.params);
}

export async function DELETE(req: NextRequest, context: { params: { path: string[] } }) {
  return proxy(req, context.params);
}
