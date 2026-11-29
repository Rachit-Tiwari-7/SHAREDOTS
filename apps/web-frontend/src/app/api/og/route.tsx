import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { DOCS_SECTION_MAP } from "@/features/help/docsSectionMeta";

export const runtime = "edge";

const BRAND_GREEN = "#B9F046";
const BRAND_DARK = "#0A0F1A";
const BRAND_MID = "#111827";
const BRAND_BORDER = "#1E2D3D";
const TEXT_PRIMARY = "#F1F5F9";
const TEXT_MUTED = "#94A3B8";

/** Map nav kind -> short label shown on the card */
const NAV_LABEL: Record<string, string> = {
  help: "Help & Reference",
  "workspace-guide": "ML Workspace Guide",
};

function truncate(str: string, max: number): string {
  return str.length <= max ? str : str.slice(0, max - 1) + "\u2026";
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sectionId = searchParams.get("section") ?? "";
  const entry = sectionId ? DOCS_SECTION_MAP[sectionId] ?? null : null;

  const title = entry?.title ?? "Sharedots Docs";
  const description = entry?.description ?? "Distributed compute mesh documentation.";
  const navLabel = entry ? (NAV_LABEL[entry.nav] ?? entry.nav) : "Docs";

  // Decide display layout based on title length
  const titleFontSize = title.length > 60 ? 38 : title.length > 40 ? 44 : 52;

  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          background: BRAND_DARK,
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Subtle radial glow top-left */}
        <div
          style={{
            position: "absolute",
            top: -120,
            left: -80,
            width: 560,
            height: 560,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(185,240,70,0.13) 0%, transparent 70%)",
          }}
        />
        {/* Subtle bottom-right glow */}
        <div
          style={{
            position: "absolute",
            bottom: -100,
            right: -60,
            width: 400,
            height: 400,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(110,231,183,0.08) 0%, transparent 70%)",
          }}
        />

        {/* Top border accent line */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            background: `linear-gradient(90deg, ${BRAND_GREEN} 0%, #6EE7B7 60%, transparent 100%)`,
          }}
        />

        {/* Card content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "60px 72px 56px",
            height: "100%",
            position: "relative",
          }}
        >
          {/* Top: logo + nav breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* Sharedots wordmark */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {/* Sharedots icon */}
              <img
                src={"data:image/png;base64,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"}
                alt="Sharedots"
                width={32}
                height={32}
                style={{ borderRadius: 6, display: "block" }}
              />
              <span
                style={{
                  fontSize: 22,
                  fontWeight: 700,
                  color: TEXT_PRIMARY,
                  letterSpacing: "-0.02em",
                }}
              >
                Sharedots
              </span>
            </div>

            {/* Separator */}
            <div
              style={{
                width: 1,
                height: 20,
                background: BRAND_BORDER,
                margin: "0 4px",
              }}
            />

            {/* Nav breadcrumb pill */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: BRAND_MID,
                border: `1px solid ${BRAND_BORDER}`,
                borderRadius: 8,
                padding: "4px 14px",
              }}
            >
              <span style={{ fontSize: 14, color: TEXT_MUTED, fontWeight: 500 }}>
                {navLabel}
              </span>
            </div>
          </div>

          {/* Middle: main section title */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 20,
              flex: 1,
              justifyContent: "center",
              paddingTop: 32,
              paddingBottom: 24,
            }}
          >
            <h1
              style={{
                fontSize: titleFontSize,
                fontWeight: 800,
                color: TEXT_PRIMARY,
                lineHeight: 1.15,
                letterSpacing: "-0.03em",
                margin: 0,
              }}
            >
              {truncate(title, 90)}
            </h1>

            {description && (
              <p
                style={{
                  fontSize: 20,
                  color: TEXT_MUTED,
                  lineHeight: 1.55,
                  margin: 0,
                  maxWidth: 860,
                  fontWeight: 400,
                }}
              >
                {truncate(description, 150)}
              </p>
            )}
          </div>

          {/* Bottom: domain + "read the docs" CTA */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 16, color: TEXT_MUTED, fontWeight: 400 }}>
              sharedots.dev/dashboard
            </span>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(185,240,70,0.09)",
                border: "1px solid rgba(185,240,70,0.27)",
                borderRadius: 10,
                padding: "8px 20px",
              }}
            >
              <span style={{ fontSize: 15, color: BRAND_GREEN, fontWeight: 600 }}>
                {"Read the docs \u2192"}
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
