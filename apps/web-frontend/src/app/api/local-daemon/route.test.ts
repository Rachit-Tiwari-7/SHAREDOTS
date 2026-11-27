import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("/api/local-daemon", () => {
  const originalEnv = { ...process.env };
  const tempDirs: string[] = [];

  afterEach(() => {
    process.env = { ...originalEnv };
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop()!;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses local process spawning when request is hosted on Vercel or remote host", async () => {
    process.env.VERCEL = "1";
    const req = new NextRequest("https://sharedots.vercel.app/api/local-daemon", {
      method: "POST",
      headers: { host: "sharedots.vercel.app", "content-type": "application/json" },
      body: JSON.stringify({
        coordinatorUrl: "https://sharedots.onrender.com",
        roomId: "room-abc12345",
        token: "sec_123",
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.canControlLocalDaemon).toBe(false);
    expect(data.hosted).toBe(true);
    expect(data.started).toBe(false);
  });

  it("validates required fields on POST", async () => {
    const req = new NextRequest("http://localhost:3000/api/local-daemon", {
      method: "POST",
      headers: { host: "localhost:3000", "content-type": "application/json" },
      body: JSON.stringify({ coordinatorUrl: "http://localhost:4000" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("reports local status safely on localhost GET", async () => {
    delete process.env.VERCEL;
    delete process.env.RENDER;
    const tmpHome = mkdtempSync(path.join(os.tmpdir(), "sharedots-daemon-route-"));
    mkdirSync(tmpHome, { recursive: true });
    tempDirs.push(tmpHome);
    process.env.SHAREDOTS_HOME = tmpHome;

    const req = new NextRequest("http://localhost:3000/api/local-daemon", {
      headers: { host: "localhost:3000" },
    });

    const res = await GET(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.canControlLocalDaemon).toBe(true);
    expect(data.hosted).toBe(false);
    expect(data.running).toBe(false);
    expect(data.pid).toBeNull();
  });
});
