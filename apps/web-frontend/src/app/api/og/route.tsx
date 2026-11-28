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

/** Map nav kind → short label shown on the card */
const NAV_LABEL: Record<string, string> = {
  help: "Help & Reference",
  "workspace-guide": "ML Workspace Guide",
};

function truncate(str: string, max: number): string {
  return str.length <= max ? str : str.slice(0, max - 1) + "…";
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
              {/* Logo dot cluster */}
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  background: BRAND_GREEN,
                  boxShadow: "0 0 18px rgba(185,240,70,0.53)",
                }}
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
                Read the docs →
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
