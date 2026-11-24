import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "./[...path]/route";

describe("Coordinator Proxy Route Handler", () => {
  it("proxies request to default coordinator https://sharedots.onrender.com when not overridden", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const req = new NextRequest("http://localhost:3000/api/coordinator/health");
    const res = await GET(req, { params: { path: ["health"] } });

    expect(fetchSpy).toHaveBeenCalled();
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("https://sharedots.onrender.com/api/health");
    expect(res.status).toBe(200);

    fetchSpy.mockRestore();
  });

  it("respects x-sharedots-coordinator header override", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ workers: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const req = new NextRequest("http://localhost:3000/api/coordinator/workers", {
      headers: {
        "x-sharedots-coordinator": "http://100.94.12.5:4000",
      },
    });
    const res = await GET(req, { params: { path: ["workers"] } });

    expect(fetchSpy).toHaveBeenCalled();
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("http://100.94.12.5:4000/api/workers");

    fetchSpy.mockRestore();
  });

  it("respects coordinator query parameter override", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ rooms: [] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const req = new NextRequest("http://localhost:3000/api/coordinator/rooms?coordinator=http%3A%2F%2F192.168.1.50%3A4000");
    const res = await GET(req, { params: { path: ["rooms"] } });

    expect(fetchSpy).toHaveBeenCalled();
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("http://192.168.1.50:4000/api/rooms");

    fetchSpy.mockRestore();
  });

  it("transparently signs requests with room and token query parameters", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ jobId: "job-123" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const req = new NextRequest("http://localhost:3000/api/coordinator/jobs?room=mesh-test-room&token=sec_secret_123", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ spec: { name: "test-job" } }),
    });

    const res = await POST(req, { params: { path: ["jobs"] } });

    expect(fetchSpy).toHaveBeenCalled();
    const calledUrl = fetchSpy.mock.calls[0]?.[0] as string;
    expect(calledUrl).toBe("https://sharedots.onrender.com/api/jobs?room=mesh-test-room");
    expect(calledUrl).not.toContain("token=");
    const headers = fetchSpy.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers["x-sharedots-room"]).toBe("mesh-test-room");
    expect(headers["x-sharedots-sig"]).toBeDefined();
    expect(headers["x-sharedots-ts"]).toBeDefined();

    fetchSpy.mockRestore();
  });
});
