const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const renderStyledEmailLink = (email: string): string => {
  const safeEmail = escapeHtml(email);
  return `<a href="mailto:${safeEmail}" style="color:#09090b;font-weight:600;text-decoration:none;">${safeEmail}</a>`;
};

const renderPreviewCard = (href: string): string => `
<div style="margin:0 0 22px;border-radius:10px;overflow:hidden;border:1px solid #e9e5ff;background-color:#09090b;">
  <a href="${escapeHtml(href)}" style="display:block;text-decoration:none;">
    <img src="cid:sharedots-preview" width="532" alt="Sharedots Mesh Control Plane Preview" style="display:block;width:100%;height:auto;border:0;" />
  </a>
</div>`;

interface SharedotsEmailLayoutParams {
  title: string;
  sectionTag: string;
  heading: string;
  introHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
  previewHref?: string;
  previewAfterExtra?: boolean;
  extraBodyHtml?: string;
  highlightsTitle?: string;
  highlights?: Array<{ title: string; body: string }>;
  footerHtml: string;
}

const renderSharedotsEmail = ({
  title,
  sectionTag,
  heading,
  introHtml,
  ctaLabel,
  ctaUrl,
  secondaryLabel,
  secondaryUrl,
  previewHref,
  previewAfterExtra = false,
  extraBodyHtml,
  highlightsTitle,
  highlights,
  footerHtml,
}: SharedotsEmailLayoutParams): string => {
  const safeTitle = escapeHtml(title);
  const safeTag = escapeHtml(sectionTag);
  const safeHeading = escapeHtml(heading);
  const safeCtaLabel = escapeHtml(ctaLabel);
  const safeCtaUrl = escapeHtml(ctaUrl);

  const previewHtml = previewHref ? renderPreviewCard(previewHref) : "";

  const highlightRows =
    highlights && highlights.length > 0
      ? highlights
          .map(
            (item, index) => `
      <tr>
        <td style="padding:${index === 0 ? "0" : "10px"} 0 ${index === highlights.length - 1 ? "0" : "10px"};${index < highlights.length - 1 ? "border-bottom:1px solid #f4f4f5;" : ""}">
          <div style="font-size:13.5px;line-height:1.45;color:#4c1d95;font-weight:700;margin:0 0 2px;">${escapeHtml(item.title)}</div>
          <div style="font-size:13px;line-height:1.5;color:#52525b;margin:0;">${item.body}</div>
        </td>
      </tr>`
          )
          .join("")
      : "";

  const highlightsSection =
    highlights && highlights.length > 0
      ? `
              <div style="height:1px;background-color:#f0f0f2;margin:0 0 18px;"></div>
              ${highlightsTitle ? `<p style="margin:0 0 12px;font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6d28d9;">${escapeHtml(highlightsTitle)}</p>` : ""}
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                ${highlightRows}
              </table>`
      : "";

  const secondaryHtml =
    secondaryLabel && secondaryUrl
      ? `<a href="${escapeHtml(secondaryUrl)}" style="display:inline-block;margin-left:16px;font-size:13.5px;font-weight:500;color:#6d28d9;text-decoration:none;vertical-align:middle;">${escapeHtml(secondaryLabel)} &rarr;</a>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    @media only screen and (max-width: 600px) {
      .sd-outer { padding: 14px 8px !important; }
      .sd-card { padding: 22px 18px !important; border-radius: 10px !important; }
      .sd-h1 { font-size: 19px !important; }
      .sd-col { display: block !important; width: 100% !important; padding-left: 0 !important; padding-right: 0 !important; padding-bottom: 10px !important; box-sizing: border-box !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#18181b;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;">
    <tr>
      <td align="center" class="sd-outer" style="padding:32px 16px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;">
          <tr>
            <td class="sd-card" style="padding:32px 34px 28px;text-align:left;">
              <!-- Header -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="vertical-align:middle;"><img src="cid:sharedots-icon" width="24" height="24" alt="Sharedots" style="display:block;width:24px;height:24px;border-radius:6px;border:0;" /></td>
                        <td style="padding-left:9px;font-size:15px;font-weight:700;color:#09090b;letter-spacing:-0.02em;vertical-align:middle;">Sharedots</td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;font-size:12px;font-weight:600;color:#6d28d9;">
                    ${safeTag}
                  </td>
                </tr>
              </table>

              <div style="height:1px;background-color:#f0f0f2;margin:18px 0 24px;"></div>

              <!-- Body -->
              <h1 class="sd-h1" style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:700;color:#4c1d95;letter-spacing:-0.025em;">
                ${safeHeading}
              </h1>
              <div style="margin:0 0 22px;font-size:14.5px;line-height:1.62;color:#3f3f46;">
                ${introHtml}
              </div>

              <!-- CTA -->
              <div style="margin:0 0 22px;">
                <a href="${safeCtaUrl}" style="display:inline-block;padding:10px 18px;border-radius:7px;background-color:#09090b;color:#ffffff;font-size:13.5px;font-weight:600;text-decoration:none;vertical-align:middle;">
                  ${safeCtaLabel}
                </a>${secondaryHtml}
              </div>

              ${!previewAfterExtra ? previewHtml : ""}
              ${extraBodyHtml || ""}
              ${previewAfterExtra ? previewHtml : ""}
              ${highlightsSection}

              <!-- Footer -->
              <div style="height:1px;background-color:#f0f0f2;margin:24px 0 16px;"></div>
              <div style="font-size:12px;line-height:1.6;color:#71717a;">
                ${footerHtml}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};

export const verifyEmailTemplate = (
  url: string,
  code?: string
) => {
  const resolvedCode =
    code || (url.includes("code=") ? url.split("code=").pop()?.split("&")[0] : "");
  const safeCode = resolvedCode ? escapeHtml(resolvedCode) : "";
  const originHref = (() => {
    try {
      return new URL(url).origin;
    } catch {
      return url;
    }
  })();

  return {
    subject: "Confirm your Sharedots account",
    text: `Welcome to Sharedots — confirm your email address by opening ${url}${resolvedCode ? ` or entering verification code: ${resolvedCode}` : ""}`,
    html: renderSharedotsEmail({
      title: "Confirm your Sharedots account",
      sectionTag: "Verification",
      heading: "Confirm your email address.",
      introHtml: `<p style="margin:0;">Confirm your email to finish verifying your Sharedots compute mesh account.</p>`,
      ctaLabel: "Confirm account",
      ctaUrl: url,
      previewHref: originHref,
      previewAfterExtra: true,
      extraBodyHtml: safeCode
        ? `<p style="margin:0 0 8px;font-size:12.5px;color:#52525b;">Or paste this verification code on the confirmation screen:</p><div style="display:inline-block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:700;letter-spacing:0.06em;color:#4c1d95;background-color:#f5f3ff;border:1px solid #ddd6fe;border-radius:7px;padding:9px 14px;margin:0 0 20px;">${safeCode}</div>`
        : undefined,
      footerHtml: `<p style="margin:0 0 4px;">If you did not create a Sharedots account, you can safely ignore this email.</p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};

export const passwordResetTemplate = (url: string) => {
  const originHref = (() => {
    try {
      return new URL(url).origin;
    } catch {
      return url;
    }
  })();

  return {
    subject: "Reset your Sharedots password",
    text: `We received a request to reset your Sharedots account password. Click the following link to reset your password: ${url}`,
    html: renderSharedotsEmail({
      title: "Reset your Sharedots password",
      sectionTag: "Security",
      heading: "Reset your password.",
      introHtml: `<p style="margin:0;">We received a request to reset the password for your Sharedots account. Use the button below to choose a new password.</p>`,
      ctaLabel: "Reset password",
      ctaUrl: url,
      previewHref: originHref,
      footerHtml: `<p style="margin:0 0 4px;">If you did not request a password reset, you can safely ignore this email — your password won&apos;t change.</p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};

export interface NewsletterWelcomeParams {
  email: string;
  appUrl: string;
  unsubscribeUrl: string;
}

export const newsletterWelcomeTemplate = ({
  email,
  appUrl,
  unsubscribeUrl,
}: NewsletterWelcomeParams) => {
  const cleanAppUrl = appUrl.replace(/\/+$/, "");
  const dashboardUrl = `${cleanAppUrl}/dashboard`;
  const styledEmail = renderStyledEmailLink(email);
  const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);

  return {
    subject: "You're subscribed to Sharedots release updates",
    text: [
      `Thanks for subscribing to Sharedots updates (${email}).`,
      "",
      "You'll receive concise release notes when we ship:",
      "- Compute Mesh & SDKs: Python @remote, TypeScript SDK, WASM, and OCI runtimes.",
      "- GPU & Live Telemetry: Multi-node scheduling, hardware metrics, and TUI log streaming.",
      "- Remote-Dots P2P Builds: 60fps desktop streaming updates for Windows, macOS, Linux, and Android.",
      "",
      `Open Dashboard: ${dashboardUrl}`,
      `Landing Page: ${cleanAppUrl}`,
      "",
      `Unsubscribe: ${unsubscribeUrl}`,
    ].join("\n"),
    html: renderSharedotsEmail({
      title: "Sharedots Newsletter",
      sectionTag: "Release Updates",
      heading: "You're on the Sharedots release list.",
      introHtml: `<p style="margin:0;">Thanks for subscribing with ${styledEmail}. We send short, technical release notes whenever we ship new SDK versions, distributed ML improvements, or Remote-Dots desktop builds.</p>`,
      ctaLabel: "Open Dashboard",
      ctaUrl: dashboardUrl,
      secondaryLabel: "Visit Sharedots",
      secondaryUrl: cleanAppUrl,
      previewHref: dashboardUrl,
      highlightsTitle: "What you'll get",
      highlights: [
        {
          title: "Compute Mesh & SDKs",
          body: "Updates to Python <code style=\"font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px;color:#18181b;background:#f4f4f5;padding:1px 5px;border-radius:4px;\">@remote</code>, TypeScript SDK, WASM, and OCI worker sandboxes.",
        },
        {
          title: "GPU & Live Telemetry",
          body: "CUDA/WebGPU scheduling notes, Task Manager hardware metrics, and TUI log streaming.",
        },
        {
          title: "Remote-Dots P2P Desktops",
          body: "Encrypted 60fps remote desktop releases for Windows, macOS, Linux, and Android.",
        },
      ],
      footerHtml: `<p style="margin:0 0 4px;">Subscribed as ${styledEmail}. <a href="${safeUnsubscribeUrl}" style="color:#18181b;text-decoration:underline;">Unsubscribe</a></p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};

export const newsletterUnsubscribedTemplate = ({
  email,
  appUrl,
}: {
  email: string;
  appUrl: string;
}) => {
  const safeEmail = escapeHtml(email);
  const safeAppUrl = escapeHtml(appUrl.replace(/\/+$/, ""));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unsubscribed — Sharedots</title>
</head>
<body style="margin:0;padding:48px 16px;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#18181b;">
  <div style="max-width:460px;margin:0 auto;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;padding:30px 28px;text-align:left;">
    <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:14px;">
      <tr>
        <td style="vertical-align:middle;"><img src="${safeAppUrl}/sharedots-icon.png" width="22" height="22" alt="Sharedots" style="display:block;width:22px;height:22px;border-radius:5px;border:0;" onerror="this.style.display='none'" /></td>
        <td style="padding-left:8px;font-size:14px;font-weight:700;color:#09090b;vertical-align:middle;">Sharedots</td>
      </tr>
    </table>
    <h1 style="margin:0 0 10px;font-size:19px;color:#09090b;letter-spacing:-0.02em;">You&apos;re unsubscribed</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#52525b;">
      <strong>${safeEmail}</strong> has been removed from Sharedots newsletter updates. You can re-subscribe anytime from the footer on Sharedots.
    </p>
    <a href="${safeAppUrl}" style="display:inline-block;padding:10px 18px;border-radius:7px;background-color:#09090b;color:#ffffff;font-size:13.5px;font-weight:600;text-decoration:none;">
      Return to Sharedots
    </a>
  </div>
</body>
</html>`;
};

export interface AccountCreatedParams {
  name?: string;
  email: string;
  appUrl: string;
  verified?: boolean;
}

const renderTileGrid = (
  items: Array<{ badge: string; title: string; body: string }>
): string => {
  const rows: string[] = [];
  for (let i = 0; i < items.length; i += 2) {
    const left = items[i];
    const right = items[i + 1];
    const renderTile = (item: typeof left, padSide: string) => `
      <td width="50%" valign="top" class="sd-col" style="${padSide}padding-bottom:10px;">
        <div style="background-color:#faf9ff;border:1px solid #e9e5ff;border-radius:10px;padding:13px 14px;min-height:84px;">
          <div style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#6d28d9;margin:0 0 4px;">
            ${escapeHtml(item.badge)}
          </div>
          <div style="font-size:13.5px;font-weight:700;color:#4c1d95;margin:0 0 4px;line-height:1.3;">
            ${escapeHtml(item.title)}
          </div>
          <div style="font-size:12px;line-height:1.5;color:#475569;margin:0;">
            ${escapeHtml(item.body)}
          </div>
        </div>
      </td>`;

    rows.push(`
      <tr>
        ${renderTile(left, "padding-right:5px;")}
        ${right ? renderTile(right, "padding-left:5px;") : '<td width="50%" class="sd-col"></td>'}
      </tr>`);
  }
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 14px;">${rows.join("")}</table>`;
};

const renderTerminalCard = ({
  filename,
  tag,
  codeHtml,
}: {
  filename: string;
  tag: string;
  codeHtml: string;
}): string => `
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#0f172a;border:1px solid #1e293b;border-radius:9px;overflow:hidden;margin:0 0 10px;">
  <tr>
    <td style="background-color:#1e293b;padding:7px 12px;border-bottom:1px solid #334155;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
        <tr>
          <td align="left" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#e2e8f0;font-weight:600;">
            <span style="color:#a78bfa;">&#9679;</span>&nbsp;&nbsp;${escapeHtml(filename)}
          </td>
          <td align="right" style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10.5px;color:#c4b5fd;">
            ${escapeHtml(tag)}
          </td>
        </tr>
      </table>
    </td>
  </tr>
  <tr>
    <td style="padding:11px 14px;">
      <div style="overflow-x:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;line-height:1.65;color:#e2e8f0;white-space:pre;">${codeHtml}</div>
    </td>
  </tr>
</table>`;

export const accountCreatedTemplate = ({
  name,
  email,
  appUrl,
  verified = false,
}: AccountCreatedParams) => {
  const cleanName = (name || "").trim() || email.split("@")[0] || "there";
  const cleanAppUrl = appUrl.replace(/\/+$/, "");
  const dashboardUrl = `${cleanAppUrl}/dashboard`;
  const downloadSectionUrl = `${cleanAppUrl}/#download`;
  const winDownloadUrl = `${cleanAppUrl}/downloads/sharedots-remote-win64.zip`;
  const androidDownloadUrl = `${cleanAppUrl}/downloads/sharedots-remote-android.apk`;
  const loginUrl = `${cleanAppUrl}/login`;
  const styledEmail = renderStyledEmailLink(email);
  const statusNote = verified
    ? "active and ready — keep the verification email nearby if you need to re-confirm"
    : "created — open the separate verification email to confirm your address";

  const extraBodyHtml = `
    <!-- Platform Capabilities Grid -->
    <p style="margin:0 0 10px;font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6d28d9;">
      What You Can Run On Sharedots
    </p>
    ${renderTileGrid([
      {
        badge: "Coordinator · :4000",
        title: "Work-Stealing Mesh",
        body: "SQLite WAL job persistence, CPU/RAM/GPU scoring, SHA-256 artifacts, and MsgPack WebSocket relay.",
      },
      {
        badge: "Multi-Runtime",
        title: "Rust, Python, WASM & OCI",
        body: "Rust daemon (Node fallback) isolates Python @client.remote, WASM/WASI, containers, and WebGPU.",
      },
      {
        badge: "Control Plane · :3000",
        title: "3D Mesh & Live Telemetry",
        body: "Task Manager GPU, Wi-Fi & disk graphs, live >_ Logs, high-signal alerts, and terminal Ink TUI.",
      },
      {
        badge: "Security & Identity",
        title: "HMAC, Ed25519 & TOTP 2FA",
        body: "Signed room tokens, scrubbed worker environments, SHA-256 verification, and backup recovery codes.",
      },
    ])}

    <!-- Remote-Dots Desktop & Mobile Section -->
    <p style="margin:4px 0 10px;font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6d28d9;">
      Remote-Dots — 60fps P2P Desktop &amp; Mobile
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;">
      <tr>
        <td width="50%" valign="top" class="sd-col" style="padding-right:5px;">
          <div style="background-color:#ffffff;border:1px solid #e9e5ff;border-radius:10px;padding:14px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;background-color:#f5f3ff;color:#6d28d9;font-size:10.5px;font-weight:700;margin-bottom:8px;">
              Windows 10/11 · .exe
            </span>
            <div style="font-size:13.5px;font-weight:700;color:#4c1d95;margin-bottom:4px;">Remote-Dots Desktop</div>
            <div style="font-size:12px;line-height:1.5;color:#475569;margin-bottom:10px;">
              NVENC / AMF / QSV hardware streaming with unattended background service for lock-screen &amp; UAC access.
            </div>
            <a href="${escapeHtml(winDownloadUrl)}" style="display:inline-block;font-size:12px;font-weight:700;color:#6d28d9;text-decoration:underline;">
              Download Windows (.zip) &rarr;
            </a>
          </div>
        </td>
        <td width="50%" valign="top" class="sd-col" style="padding-left:5px;">
          <div style="background-color:#ffffff;border:1px solid #e9e5ff;border-radius:10px;padding:14px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;background-color:#f5f3ff;color:#6d28d9;font-size:10.5px;font-weight:700;margin-bottom:8px;">
              Android 8.0+ · .apk
            </span>
            <div style="font-size:13.5px;font-weight:700;color:#4c1d95;margin-bottom:4px;">Remote-Dots Mobile</div>
            <div style="font-size:12px;line-height:1.5;color:#475569;margin-bottom:10px;">
              60fps MediaCodec decoding, virtual Trackpad &amp; Touch gestures (pinch zoom, tap click), and MPIN/biometric lock.
            </div>
            <a href="${escapeHtml(androidDownloadUrl)}" style="display:inline-block;font-size:12px;font-weight:700;color:#6d28d9;text-decoration:underline;">
              Download Android (.apk) &rarr;
            </a>
          </div>
        </td>
      </tr>
    </table>

    <!-- Quickstart Separate Compact Terminals -->
    <p style="margin:0 0 10px;font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#6d28d9;">
      Quickstart — Separate Step-by-Step Commands
    </p>
    ${renderTerminalCard({
      filename: "01 · tui-launch.sh",
      tag: "Ink TUI (press w for Web)",
      codeHtml: `<span style="color:#38bdf8;">pnpm</span> <span style="color:#fbbf24;">--filter</span> <span style="color:#4ade80;">@sharedots/tui</span> <span style="color:#c084fc;">dev</span>`,
    })}
    ${renderTerminalCard({
      filename: "02 · mesh-cli.sh",
      tag: "Rooms · Workers · Jobs",
      codeHtml: `<span style="color:#38bdf8;">sharedots</span> <span style="color:#c084fc;">room create</span> <span style="color:#fbbf24;">--name</span> <span style="color:#4ade80;">my-mesh</span>
<span style="color:#38bdf8;">sharedots</span> <span style="color:#c084fc;">worker join</span> <span style="color:#4ade80;">&lt;ROOM_ID&gt;</span> <span style="color:#fbbf24;">--token</span> <span style="color:#4ade80;">&lt;SECRET&gt;</span>
<span style="color:#38bdf8;">sharedots</span> <span style="color:#c084fc;">worker start</span> <span style="color:#fbbf24;">--cpu-limit</span> <span style="color:#f472b6;">75</span> <span style="color:#fbbf24;">--memory-limit</span> <span style="color:#f472b6;">4096</span>
<span style="color:#38bdf8;">sharedots</span> <span style="color:#c084fc;">run</span> <span style="color:#4ade80;">examples/hello-compute/main.py</span> <span style="color:#fbbf24;">--partitions</span> <span style="color:#f472b6;">4</span>`,
    })}
    ${renderTerminalCard({
      filename: "03 · compute_task.py",
      tag: "Python @client.remote SDK",
      codeHtml: `<span style="color:#fbbf24;">@client.remote</span>
<span style="color:#c084fc;">def</span> <span style="color:#38bdf8;">compute_chunk</span>(block):
    <span style="color:#c084fc;">return</span> block.<span style="color:#38bdf8;">mean</span>()`,
    })}

    <!-- Clean 3-line Getting Started Summary -->
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #f0f0f2;margin-top:10px;padding-top:14px;">
      <tr>
        <td style="font-size:12.5px;line-height:1.65;color:#475569;">
          <strong style="color:#6d28d9;">Next steps:</strong> Verify your email from the confirmation message sent alongside this email, enable TOTP 2FA in Account Settings, and visit <a href="${escapeHtml(downloadSectionUrl)}" style="color:#6d28d9;font-weight:600;text-decoration:underline;">Remote-Dots Downloads</a> to pair Windows &amp; Android devices.
        </td>
      </tr>
    </table>
  `;

  return {
    subject: "Getting Started with Sharedots — Mesh, CLI & Remote-Dots Guide",
    text: [
      `Welcome to Sharedots, ${cleanName}!`,
      "",
      `Your account (${email}) is ${statusNote}. Check the separate verification email for your confirmation link and code.`,
      "",
      "=== WHAT YOU CAN RUN ON SHAREDOTS ===",
      "- Coordinator (:4000): Work-stealing scheduler, SQLite WAL persistence, SHA-256 artifacts, MsgPack WebSocket relay.",
      "- Multi-Runtime Workers: Rust sharedots-daemon (Node fallback) running Python @client.remote, WASM/WASI, OCI & WebGPU.",
      "- Control Plane (:3000) & Ink TUI: 3D Galaxy mesh, Task Manager GPU/Wi-Fi/Disk graphs, live logs, and alerts.",
      "- Security: Ed25519 + HMAC-SHA256 room tokens, SHA-256 verification, and TOTP 2FA recovery codes.",
      "",
      "=== REMOTE-DOTS DESKTOP & MOBILE APPS ===",
      `- Windows Desktop (x64 .exe): NVENC/AMF/QSV + unattended Remote-Dots Service -> ${winDownloadUrl}`,
      `- Android Mobile (.apk): 60fps MediaCodec, Trackpad/Touch gestures, MPIN + biometric lock -> ${androidDownloadUrl}`,
      "",
      "=== QUICKSTART COMMANDS ===",
      "  pnpm --filter @sharedots/tui dev   (press 'w' for Web Dashboard)",
      "  sharedots room create --name my-mesh",
      "  sharedots worker join <ROOM_ID> --token <SECRET>",
      "  sharedots worker start --cpu-limit 75 --memory-limit 4096",
      "  sharedots run examples/hello-compute/main.py --partitions 4",
      "",
      `Open Dashboard: ${dashboardUrl}`,
      `Download Remote-Dots: ${downloadSectionUrl}`,
      `Sign in: ${loginUrl}`,
    ].join("\n"),
    html: renderSharedotsEmail({
      title: "Getting Started with Sharedots",
      sectionTag: "Getting Started",
      heading: `Welcome to Sharedots, ${cleanName}.`,
      introHtml: `<p style="margin:0;">Your account for ${styledEmail} is ${statusNote}. Pool idle CPU, RAM, and GPU across machines, stream 60fps P2P Remote-Dots desktops, and monitor everything live from your control plane.</p>`,
      ctaLabel: "Open Dashboard",
      ctaUrl: dashboardUrl,
      secondaryLabel: "Download Remote-Dots",
      secondaryUrl: downloadSectionUrl,
      previewHref: dashboardUrl,
      extraBodyHtml,
      footerHtml: `<p style="margin:0 0 4px;">Account email: ${styledEmail} &middot; <a href="${escapeHtml(loginUrl)}" style="color:#0f172a;text-decoration:underline;">Sign in</a></p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};
