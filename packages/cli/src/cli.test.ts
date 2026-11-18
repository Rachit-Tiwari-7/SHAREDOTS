import { describe, expect, it } from "vitest";
import { parseFlags } from "./index.js";

describe("@sharedots/cli argument parser", () => {
  it("parses positional commands and flag values cleanly", () => {
    const parsed = parseFlags([
      "worker",
      "start",
      "--cpu-limit",
      "50",
      "--memory-limit=4096",
      "--gpu",
    ]);
    expect(parsed.positional).toEqual(["worker", "start"]);
    expect(parsed.flags["cpu-limit"]).toBe("50");
    expect(parsed.flags["memory-limit"]).toBe("4096");
    expect(parsed.flags.gpu).toBe(true);
  });
});
