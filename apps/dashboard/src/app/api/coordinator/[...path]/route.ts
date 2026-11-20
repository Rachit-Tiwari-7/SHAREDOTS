import { NextRequest, NextResponse } from "next/server";

const COORDINATOR_URL = (process.env.COORDINATOR_URL ?? "http://127.0.0.1:4000").replace(/\/$/, "");
const COORDINATOR_API_KEY = process.env.SHAREDOTS_API_KEY?.trim() || undefined;

async function proxy(req: NextRequest, params: { path: string[] }) {
  const targetPath = `/api/${params.path.join("/")}`;
  const qs = req.nextUrl.search;
  const targetUrl = `${COORDINATOR_URL}${targetPath}${qs}`;

  try {
    const headers: Record<string, string> = {
      "content-type": req.headers.get("content-type") ?? "application/json",
    };
    if (COORDINATOR_API_KEY) {
      headers["x-sharedots-api-key"] = COORDINATOR_API_KEY;
    }
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: req.method !== "GET" && req.method !== "HEAD" ? await req.text() : undefined,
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
        coordinatorUrl: COORDINATOR_URL,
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
