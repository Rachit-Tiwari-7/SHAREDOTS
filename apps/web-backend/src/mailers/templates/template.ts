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

interface SharedotsEmailLayoutParams {
  title: string;
  sectionTag: string;
  heading: string;
  introHtml: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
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

  const highlightRows =
    highlights && highlights.length > 0
      ? highlights
          .map(
            (item, index) => `
      <tr>
        <td style="padding:${index === 0 ? "0" : "10px"} 0 ${index === highlights.length - 1 ? "0" : "10px"};${index < highlights.length - 1 ? "border-bottom:1px solid #f4f4f5;" : ""}">
          <div style="font-size:13.5px;line-height:1.45;color:#18181b;font-weight:600;margin:0 0 2px;">${escapeHtml(item.title)}</div>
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
              ${highlightsTitle ? `<p style="margin:0 0 12px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;">${escapeHtml(highlightsTitle)}</p>` : ""}
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                ${highlightRows}
              </table>`
      : "";

  const secondaryHtml =
    secondaryLabel && secondaryUrl
      ? `<a href="${escapeHtml(secondaryUrl)}" style="display:inline-block;margin-left:16px;font-size:13.5px;font-weight:500;color:#52525b;text-decoration:none;vertical-align:middle;">${escapeHtml(secondaryLabel)} &rarr;</a>`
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
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#18181b;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;">
    <tr>
      <td align="center" class="sd-outer" style="padding:32px 16px;">
        <table role="presentation" width="560" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;width:100%;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:12px;">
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
                  <td align="right" style="vertical-align:middle;font-size:12px;font-weight:500;color:#71717a;">
                    ${safeTag}
                  </td>
                </tr>
              </table>

              <div style="height:1px;background-color:#f0f0f2;margin:18px 0 24px;"></div>

              <!-- Body -->
              <h1 class="sd-h1" style="margin:0 0 12px;font-size:21px;line-height:1.3;font-weight:700;color:#09090b;letter-spacing:-0.025em;">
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

              ${extraBodyHtml || ""}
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
      extraBodyHtml: safeCode
        ? `<p style="margin:0 0 8px;font-size:12.5px;color:#52525b;">Or paste this verification code on the confirmation screen:</p><div style="display:inline-block;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:700;letter-spacing:0.06em;color:#09090b;background-color:#f4f4f5;border:1px solid #e4e4e7;border-radius:7px;padding:9px 14px;margin:0 0 4px;">${safeCode}</div>`
        : undefined,
      footerHtml: `<p style="margin:0 0 4px;">If you did not create a Sharedots account, you can safely ignore this email.</p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};

export const passwordResetTemplate = (url: string) => ({
  subject: "Reset your Sharedots password",
  text: `We received a request to reset your Sharedots account password. Click the following link to reset your password: ${url}`,
  html: renderSharedotsEmail({
    title: "Reset your Sharedots password",
    sectionTag: "Security",
    heading: "Reset your password.",
    introHtml: `<p style="margin:0;">We received a request to reset the password for your Sharedots account. Use the button below to choose a new password.</p>`,
    ctaLabel: "Reset password",
    ctaUrl: url,
    footerHtml: `<p style="margin:0 0 4px;">If you did not request a password reset, you can safely ignore this email — your password won&apos;t change.</p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
  }),
});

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

const inlineCode = (text: string): string =>
  `<code style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;color:#09090b;background-color:#f4f4f5;border:1px solid #e4e4e7;padding:1px 5px;border-radius:4px;">${escapeHtml(text)}</code>`;

const renderStructuredTable = (
  rows: Array<{ title: string; badge?: string; descriptionHtml: string; actionLabel?: string; actionUrl?: string }>
): string => {
  const rowHtml = rows
    .map((row, idx) => {
      const borderBottom = idx < rows.length - 1 ? "border-bottom:1px solid #f0f0f2;" : "";
      const badgeHtml = row.badge
        ? `<span style="display:inline-block;margin-left:8px;padding:1px 7px;border-radius:999px;background-color:#f4f4f5;border:1px solid #e4e4e7;font-size:11px;font-weight:500;color:#52525b;vertical-align:middle;">${escapeHtml(row.badge)}</span>`
        : "";
      const actionHtml =
        row.actionLabel && row.actionUrl
          ? `<div style="margin-top:6px;"><a href="${escapeHtml(row.actionUrl)}" style="font-size:12.5px;font-weight:600;color:#09090b;text-decoration:underline;">${escapeHtml(row.actionLabel)} &rarr;</a></div>`
          : "";

      return `
      <tr>
        <td style="padding:12px 14px;${borderBottom}">
          <div style="font-size:13.5px;font-weight:600;color:#09090b;line-height:1.4;">${escapeHtml(row.title)}${badgeHtml}</div>
          <div style="font-size:12.5px;line-height:1.58;color:#52525b;margin-top:3px;">${row.descriptionHtml}</div>
          ${actionHtml}
        </td>
      </tr>`;
    })
    .join("");

  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #e4e4e7;border-radius:9px;background-color:#ffffff;border-collapse:separate;margin:0 0 20px;">${rowHtml}</table>`;
};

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
    ? "active (check the verification email sent separately if you need to confirm your code)"
    : "created — open the separate verification email to confirm your verification code";

  const extraBodyHtml = `
    <div style="margin:-8px 0 22px;font-size:12.5px;">
      <a href="${escapeHtml(downloadSectionUrl)}" style="color:#52525b;text-decoration:underline;">Download Remote-Dots Desktop &amp; Android</a>
    </div>

    <div style="height:1px;background-color:#f0f0f2;margin:0 0 20px;"></div>

    <p style="margin:0 0 10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;">
      Platform Architecture — How Sharedots Works
    </p>
    ${renderStructuredTable([
      {
        title: "Coordinator & Job Scheduler",
        badge: "Port 4000",
        descriptionHtml:
          "Orchestrates mesh rooms, SQLite WAL state persistence, work-stealing CPU/RAM/GPU micro-chunk scheduling, chunked SHA-256 artifact storage, and MsgPack WebSocket telemetry.",
      },
      {
        title: "Multi-Runtime Worker Fleet",
        badge: "Rust · Node · Browser",
        descriptionHtml: `Runs isolated tasks across laptops, desktops, and cloud nodes using ${inlineCode("sharedots-daemon")} (with Node fallback) supporting Python (${inlineCode("@client.remote")}), WASM/WASI, OCI containers, and WebGPU.`,
      },
      {
        title: "Web Control Plane & Ink TUI",
        badge: "Port 3000 · CLI",
        descriptionHtml: `Real-time 3D Galaxy topology, Task Manager hardware graphs (CPU, RAM, GPU, Wi-Fi, Disk), live ${inlineCode(">_ Logs")}, and alerts synced directly with the terminal Ink TUI (${inlineCode("F1")}–${inlineCode("F5")}).`,
      },
      {
        title: "End-to-End Security Model",
        badge: "Verified",
        descriptionHtml:
          "Ed25519 &amp; HMAC-SHA256 room tokens, scrubbed worker environments, SHA-256 input/output checks, and account TOTP 2FA with 8 recovery codes.",
      },
    ])}

    <p style="margin:0 0 10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;">
      Remote-Dots — Desktop &amp; Mobile Apps
    </p>
    ${renderStructuredTable([
      {
        title: "Remote-Dots Desktop",
        badge: "Windows 10/11 (.exe)",
        descriptionHtml: `Hardware-accelerated host &amp; viewer (${inlineCode("NVENC")} / ${inlineCode("AMF")} / ${inlineCode("QSV")}) with unattended ${inlineCode("Remote-Dots Service")} background mode for lock-screen and UAC access.`,
        actionLabel: "Download Windows (.zip)",
        actionUrl: winDownloadUrl,
      },
      {
        title: "Remote-Dots Mobile",
        badge: "Android 8.0+ (.apk)",
        descriptionHtml:
          "Connect from anywhere with 60fps MediaCodec streaming, Trackpad &amp; Touch gesture modes (cursor drag, pinch zoom, two-finger right click), plus MPIN &amp; biometric app lock.",
        actionLabel: "Download Android (.apk)",
        actionUrl: androidDownloadUrl,
      },
    ])}

    <p style="margin:0 0 10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;">
      Quickstart — 4 Steps to Your First Mesh Run
    </p>
    ${renderStructuredTable([
      {
        title: "1. Verify email & secure your account",
        descriptionHtml:
          "Confirm your verification code from the separate email, then enable TOTP 2FA and save your recovery codes in Dashboard Account Settings.",
      },
      {
        title: "2. Spin up or join a mesh room",
        descriptionHtml: `Create a room from the Web Dashboard, launch the Ink TUI (${inlineCode("pnpm --filter @sharedots/tui dev")} and press ${inlineCode("w")} for web), or run ${inlineCode("sharedots room create --name my-mesh")}.`,
      },
      {
        title: "3. Attach compute workers or Remote-Dots hosts",
        descriptionHtml: `Connect nodes via ${inlineCode("sharedots worker join <ROOM_ID>")} and ${inlineCode("sharedots worker start --cpu-limit 75")}, or pair your Windows PC and Android client with your Device ID &amp; PIN.`,
      },
      {
        title: "4. Submit distributed workloads & monitor live",
        descriptionHtml: `Dispatch Python tasks with ${inlineCode("@client.remote")} or CLI (${inlineCode("sharedots run examples/hello-compute/main.py --partitions 4")}) and inspect live logs and hardware telemetry.`,
      },
    ])}
  `;

  return {
    subject: "Getting Started with Sharedots — Platform & Remote-Dots Guide",
    text: [
      `Welcome to Sharedots, ${cleanName}!`,
      "",
      `Your account (${email}) is ${statusNote}. Check the verification email sent separately for your confirmation link and code.`,
      "",
      "=== PLATFORM ARCHITECTURE ===",
      "- Coordinator & Job Scheduler (:4000): Mesh rooms, SQLite WAL persistence, work-stealing micro-chunk scheduler, chunked SHA-256 artifacts, MsgPack WebSocket relay.",
      "- Multi-Runtime Worker Fleet: Rust sharedots-daemon (Node fallback) running Python (@client.remote), WASM/WASI, OCI containers, and WebGPU under CPU/RAM guards.",
      "- Web Control Plane (:3000) & Ink TUI: 3D Galaxy mesh, live Task Manager graphs (CPU, RAM, GPU, Wi-Fi, Disk), live logs, and alerts synced with the TUI.",
      "- Security: Ed25519 + HMAC-SHA256 room tokens, SHA-256 verified artifacts, and TOTP 2FA recovery codes.",
      "",
      "=== REMOTE-DOTS DESKTOP & MOBILE APPS ===",
      `- Windows Desktop (x64 .exe): NVENC/AMF/QSV hardware streaming + unattended Remote-Dots Service -> ${winDownloadUrl}`,
      `- Android Client (.apk): 60fps MediaCodec decoding, Trackpad/Touch gestures, MPIN + biometric lock -> ${androidDownloadUrl}`,
      "",
      "=== QUICKSTART (4 STEPS) ===",
      "1. Verify email & enable 2FA in Dashboard Settings.",
      "2. Create/join a room in Dashboard, Ink TUI (pnpm --filter @sharedots/tui dev, press 'w'), or CLI (sharedots room create --name my-mesh).",
      "3. Attach workers (sharedots worker join <ROOM_ID> && sharedots worker start --cpu-limit 75) or pair Remote-Dots hosts.",
      "4. Submit workloads via Python @client.remote or CLI (sharedots run examples/hello-compute/main.py --partitions 4).",
      "",
      `Dashboard: ${dashboardUrl}`,
      `Download Remote-Dots: ${downloadSectionUrl}`,
      `Sign in: ${loginUrl}`,
      "",
      "If you did not create this account, ignore this message or reset your password.",
    ].join("\n"),
    html: renderSharedotsEmail({
      title: "Getting Started with Sharedots",
      sectionTag: "Getting Started",
      heading: `Welcome to Sharedots, ${cleanName}.`,
      introHtml: `<p style="margin:0;">Your account for ${styledEmail} is ${statusNote}. Below is an overview of the Sharedots distributed compute architecture, Remote-Dots desktop &amp; mobile clients, and your 4-step quickstart.</p>`,
      ctaLabel: "Open Dashboard",
      ctaUrl: dashboardUrl,
      secondaryLabel: "Sign in",
      secondaryUrl: loginUrl,
      extraBodyHtml,
      footerHtml: `<p style="margin:0 0 4px;">Account email: ${styledEmail}. Need help? Review quickstart docs inside your workspace or sign in to manage rooms and 2FA.</p><p style="margin:0;">Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0</p>`,
    }),
  };
};
