import { describe, expect, it } from "vitest";
import { pickDoodleTraits } from "./DoodleAvatar";

describe("pickDoodleTraits", () => {
  it("returns identical doodle traits for the same user seed (case/whitespace insensitive)", () => {
    const first = pickDoodleTraits("rikikumkar@gmail.com");
    const second = pickDoodleTraits("  Rikikumkar@GMAIL.COM ");
    expect(first).toEqual(second);
  });

  it("generates distinct doodle traits across different user accounts", () => {
    const users = [
      "rikikumkar@gmail.com",
      "alice@sharedots.dev",
      "bob@compute.mesh",
      "charlie@gpu.cluster",
      "dana@wasm.edge",
    ];
    const signatures = new Set(
      users.map((u) => JSON.stringify(pickDoodleTraits(u)))
    );
    expect(signatures.size).toBe(users.length);
  });
});
