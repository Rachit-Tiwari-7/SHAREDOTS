import { describe, expect, it } from "vitest";
import {
  DOCS_SECTION_ENTRIES,
  DOCS_SECTION_MAP,
  buildSectionSharePath,
  buildWhatsAppShareUrl,
  resolveDocsSeoMetadata,
} from "./docsSectionMeta";

describe("Documentation Section Deep-Links & SEO Metadata", () => {
  it("builds crawler-friendly query + hash deep-link paths", () => {
    expect(buildSectionSharePath("help", "help-ml-workspace")).toBe(
      "/dashboard?nav=help&section=help-ml-workspace#help-ml-workspace",
    );
    expect(buildSectionSharePath("workspace-guide", "ws-guide-kaggle")).toBe(
      "/dashboard?nav=workspace-guide&section=ws-guide-kaggle#ws-guide-kaggle",
    );
  });

  it("encodes WhatsApp share links with title and canonical section URL", () => {
    const wa = buildWhatsAppShareUrl(
      "https://sharedots.dev/dashboard?nav=help&section=help-use-cli#help-use-cli",
      "Use the Sharedots CLI — Sharedots Docs",
    );
    expect(wa).toContain("https://wa.me/?text=");
    expect(decodeURIComponent(wa)).toContain("help-use-cli");
  });

  it("resolves section-specific SEO metadata and allows indexing for public docs links", () => {
    const meta = resolveDocsSeoMetadata("help", "help-ml-workspace");
    expect(meta.isPublicDocs).toBe(true);
    expect(meta.nav).toBe("help");
    expect(meta.title).toContain("ML Workspace");
    expect(meta.canonicalPath).toBe("/dashboard?nav=help&section=help-ml-workspace");

    const dashPrivate = resolveDocsSeoMetadata("overview", null);
    expect(dashPrivate.isPublicDocs).toBe(false);
    expect(dashPrivate.canonicalPath).toBe("/dashboard");
  });

  it("keeps all registered section IDs unique", () => {
    expect(Object.keys(DOCS_SECTION_MAP).length).toBe(DOCS_SECTION_ENTRIES.length);
  });
});
