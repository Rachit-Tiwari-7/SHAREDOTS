import { describe, expect, it } from "vitest";
import {
  DEFAULT_COORDINATOR_URL,
  DOWNLOAD_ASSETS,
  LOCAL_COORDINATOR_URL,
  SITE_META,
  getSiteUrl,
} from "./siteConfig";

describe("siteConfig", () => {
  it("normalizes default coordinator and site URLs without trailing slashes", () => {
    expect(DEFAULT_COORDINATOR_URL.endsWith("/")).toBe(false);
    expect(LOCAL_COORDINATOR_URL.endsWith("/")).toBe(false);
    expect(getSiteUrl().endsWith("/")).toBe(false);
    expect(SITE_META.name).toBe("Sharedots");
  });

  it("points web downloads to the single-file Windows installer (.exe) and Android APK", () => {
    expect(DOWNLOAD_ASSETS.windowsInstaller.endsWith(".exe")).toBe(true);
    expect(DOWNLOAD_ASSETS.windowsInstaller).not.toContain(".zip");
    expect(DOWNLOAD_ASSETS.androidApk.endsWith(".apk")).toBe(true);
  });
});
