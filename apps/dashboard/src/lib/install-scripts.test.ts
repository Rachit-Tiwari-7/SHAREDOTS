import { describe, expect, it } from "vitest";
import { GET as getSh } from "../../../web-frontend/src/app/api/install.sh/route";
import { GET as getPs1 } from "../../../web-frontend/src/app/api/install.ps1/route";
import { NextRequest } from "next/server";

describe("Dashboard Onboarding Script Endpoints", () => {
  it("generates valid bash install script with coordinator and room parameters", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/install.sh?coordinator=http://100.84.12.9:4000&room=test-room-1&token=sec_abc",
    );
    const res = await getSh(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/x-shellscript");

    const text = await res.text();
    expect(text).toContain('#!/usr/bin/env bash');
    expect(text).toContain('COORDINATOR="http://100.84.12.9:4000"');
    expect(text).toContain('ROOM_ID="test-room-1"');
    expect(text).toContain('TOKEN="sec_abc"');
    expect(text).toContain('worker-config.json');
    expect(text).toContain('sharedots-daemon');
  });

  it("generates valid PowerShell install script with coordinator and room parameters", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/install.ps1?coordinator=http://100.84.12.9:4000&room=win-room-2&token=sec_xyz",
    );
    const res = await getPs1(req);
    expect(res.status).toBe(200);

    const text = await res.text();
    expect(text).toContain('$Coordinator = "http://100.84.12.9:4000"');
    expect(text).toContain('$RoomId = "win-room-2"');
    expect(text).toContain('$Token = "sec_xyz"');
    expect(text).toContain('worker-config.json');
    expect(text).toContain('Start-Process');
  });
});
