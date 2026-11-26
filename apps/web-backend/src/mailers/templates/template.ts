const emailStyles = (brandColor: string) => `
  body, html { margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #fafbfc; color: #333333; }
  .container { max-width: 560px; margin: 0 auto; padding: 24px; background-color: #ffffff; border-radius: 12px; border: 1px solid #eef0f2; }
  .header { background-color: ${brandColor}; padding: 24px 32px; text-align: center; border-top-left-radius: 10px; border-top-right-radius: 10px; }
  .brand { font-size: 24px; font-weight: 800; letter-spacing: 0.08em; color: #ffffff; }
  .brand-tagline { font-size: 12px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(255, 255, 255, 0.6); margin-top: 4px; }
  .content { padding: 32px 32px 8px; text-align: center; }
  .content h1 { font-size: 22px; color: #0a0a0b; margin: 0 0 12px; }
  .content p { font-size: 15px; line-height: 1.6; color: #55585c; margin: 0 0 20px; }
  .content .accent { color: #6f5ff0; font-weight: 600; }
  .button { display: inline-block; padding: 14px 28px; font-size: 15px; font-weight: 700; background-color: ${brandColor}; color: #ffffff !important; border-radius: 8px; text-decoration: none; margin: 8px 0 24px; }
  .note { font-size: 13px; color: #8a8d91; margin: 0 0 16px; }
  .divider { height: 1px; background-color: #eef0f2; margin: 24px 32px; }
  .footer { font-size: 13px; color: #8a8d91; text-align: center; padding: 0 32px 28px; }
  .footer a { color: #0a0a0b; text-decoration: none; }
`;

export const verifyEmailTemplate = (
  url: string,
  code?: string,
  brandColor: string = "#0A0A0B"
) => {
  const resolvedCode =
    code || (url.includes("code=") ? url.split("code=").pop()?.split("&")[0] : "");
  return {
    subject: "Confirm your Sharedots account",
    text: `Welcome to Sharedots — the distributed peer-to-peer compute mesh and shared workspace infrastructure. Confirm your email address by opening ${url}${resolvedCode ? ` or entering verification code: ${resolvedCode}` : ""}`,
    html: `
    <html><head><style>${emailStyles(brandColor)}</style></head><body>
      <div class="container">
        <div class="header">
          <div class="brand">SHAREDOTS</div>
          <div class="brand-tagline">Distributed Compute Mesh</div>
        </div>
        <div class="content">
          <h1>Confirm Your Email Address</h1>
          <p><span class="accent">Welcome to Sharedots.</span> Connect idle machines, share compute, and orchestrate distributed tasks across your mesh.</p>
          <a href="${url}" class="button">Confirm account</a>
          ${resolvedCode ? `<p class="note">Or paste this verification code on the confirmation screen:</p><p style="font-family:monospace;font-size:15px;font-weight:700;letter-spacing:0.06em;color:#0a0a0b;background:#f4f5f7;border:1px solid #e5e7eb;border-radius:8px;padding:10px 14px;display:inline-block;margin:0 0 18px;">${resolvedCode}</p>` : ""}
          <p class="note">If you did not create this account, you can safely ignore this email.</p>
        </div>
        <div class="divider"></div>
        <div class="footer">
          <p>Questions? Reach out via Sharedots Support.</p>
          <p>&copy; 2026 Sharedots. All rights reserved.</p>
        </div>
      </div>
    </body></html>
  `,
  };
};

export const passwordResetTemplate = (
  url: string,
  brandColor: string = "#0A0A0B"
) => ({
  subject: "Reset your Sharedots password",
  text: `We received a request to reset your Sharedots account password. Click the following link to reset your password: ${url}`,
  html: `
    <html><head><style>${emailStyles(brandColor)}</style></head><body>
      <div class="container">
        <div class="header">
          <div class="brand">SHAREDOTS</div>
          <div class="brand-tagline">Distributed Compute Mesh</div>
        </div>
        <div class="content">
          <h1>Reset Your Password</h1>
          <p>We received a request to reset the password for your <span class="accent">Sharedots</span> account. Click below to choose a new one.</p>
          <a href="${url}" class="button">Reset Password</a>
          <p class="note">If you did not request this, you can safely ignore this email — your password won't change.</p>
        </div>
        <div class="divider"></div>
        <div class="footer">
          <p>Questions? Reach out via Sharedots Support.</p>
          <p>&copy; 2026 Sharedots. All rights reserved.</p>
        </div>
      </div>
    </body></html>
  `,
});

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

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
  const safeEmail = escapeHtml(email);
  const safeAppUrl = escapeHtml(appUrl.replace(/\/+$/, ""));
  const safeDashboardUrl = `${safeAppUrl}/dashboard`;
  const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);

  return {
    subject: "Welcome to the Sharedots Dispatch — Mesh & SDK Updates",
    text: [
      `Welcome to Sharedots (${email})!`,
      "",
      "You're subscribed to the Sharedots Dispatch. Here is what we share:",
      "- Compute Mesh & SDK Releases: Python @remote decorators, TypeScript SDK, WASM & OCI sandboxes.",
      "- GPU & Live Telemetry: Multi-device CUDA/WebGPU scheduling, Task Manager metrics, and mesh health alerts.",
      "- Remote-Dots P2P Desktops: 60fps desktop streaming builds (.exe / .apk / Linux) and protocol improvements.",
      "",
      `Open Sharedots: ${safeAppUrl}`,
      `Launch Dashboard: ${safeDashboardUrl}`,
      "",
      `Unsubscribe at any time: ${unsubscribeUrl}`,
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Sharedots Dispatch</title>
</head>
<body style="margin:0;padding:0;background-color:#07060d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#e5e7eb;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#07060d;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#0e0c18;border:1px solid #261f47;border-radius:18px;overflow:hidden;">
          <!-- Hero Header -->
          <tr>
            <td style="background-color:#191233;background-image:linear-gradient(135deg,#120d26 0%,#2d1b69 58%,#4c2bd9 100%);padding:34px 32px 30px;border-bottom:1px solid #30245e;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.18);font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#d8ccff;">
                      Sharedots Dispatch
                    </span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="font-size:12px;font-weight:600;color:#b9f046;letter-spacing:0.04em;">
                      &#9679; Mesh Online
                    </span>
                  </td>
                </tr>
              </table>

              <h1 style="margin:20px 0 10px;font-size:28px;line-height:1.22;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">
                Pool idle compute across every machine in your mesh.
              </h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#d6d0ec;">
                Thanks for subscribing to the <strong style="color:#ffffff;">Sharedots Newsletter</strong>. You&apos;ll receive high-signal release notes on distributed ML execution, SDK upgrades, and Remote-Dots desktop builds.
              </p>
            </td>
          </tr>

          <!-- Highlights Section -->
          <tr>
            <td style="padding:28px 32px 10px;">
              <p style="margin:0 0 16px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#9d93c4;">
                What lands in your inbox
              </p>

              <!-- Card 1 -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;margin-bottom:12px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">01.</span>&nbsp; Python <code style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#c4b5fd;font-size:13px;">@remote</code>, WASM &amp; OCI Runtimes
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Dispatch workloads across laptops, workstations, and cloud peers with zero-config discovery and sandbox isolation.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Card 2 -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;margin-bottom:12px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">02.</span>&nbsp; Live GPU Mesh &amp; Telemetry
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Real-time CUDA/WebGPU scheduling, Task Manager hardware graphs, TUI log streaming, and health alerts.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Card 3 -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;">
                <tr>
                  <td style="padding:16px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">03.</span>&nbsp; Remote-Dots P2P Builds
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Early notes on 60fps encrypted peer-to-peer remote desktop releases for Windows, Linux, macOS, and Android.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA Section -->
          <tr>
            <td style="padding:22px 32px 30px;text-align:center;">
              <a href="${safeDashboardUrl}" style="display:inline-block;padding:13px 28px;border-radius:999px;background-color:#ffffff;color:#0a0a0b;font-size:14px;font-weight:700;text-decoration:none;letter-spacing:0.01em;">
                Open Sharedots Dashboard &rarr;
              </a>
              <p style="margin:14px 0 0;font-size:13px;color:#9d93c4;">
                Or explore the landing overview at <a href="${safeAppUrl}" style="color:#c4b5fd;text-decoration:underline;">${safeAppUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#090812;border-top:1px solid #211b3b;padding:20px 32px;text-align:center;">
              <p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:#8e88aa;">
                Subscribed with <strong style="color:#d6d0ec;">${safeEmail}</strong>
              </p>
              <p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:#716b8c;">
                &copy; 2026 Sharedots &middot; Licensed under Apache-2.0
              </p>
              <p style="margin:0;font-size:12px;">
                <a href="${safeUnsubscribeUrl}" style="color:#a78bfa;text-decoration:underline;">Unsubscribe from these updates</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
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
  <title>Unsubscribed — Sharedots Dispatch</title>
</head>
<body style="margin:0;padding:40px 16px;background-color:#07060d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#e5e7eb;">
  <div style="max-width:480px;margin:0 auto;background-color:#0e0c18;border:1px solid #261f47;border-radius:16px;padding:32px;text-align:center;">
    <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:rgba(167,139,250,0.14);border:1px solid rgba(167,139,250,0.28);font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#c4b5fd;margin-bottom:16px;">
      Sharedots Dispatch
    </div>
    <h1 style="margin:0 0 10px;font-size:22px;color:#ffffff;">You&apos;re unsubscribed</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#a8a2c2;">
      <strong>${safeEmail}</strong> will no longer receive Sharedots newsletter emails. You can re-subscribe anytime from the Sharedots footer.
    </p>
    <a href="${safeAppUrl}" style="display:inline-block;padding:11px 22px;border-radius:999px;background-color:#ffffff;color:#0a0a0b;font-size:13px;font-weight:700;text-decoration:none;">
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

export const accountCreatedTemplate = ({
  name,
  email,
  appUrl,
  verified = false,
}: AccountCreatedParams) => {
  const cleanName = (name || "").trim() || email.split("@")[0] || "Builder";
  const safeName = escapeHtml(cleanName);
  const safeEmail = escapeHtml(email);
  const safeAppUrl = escapeHtml(appUrl.replace(/\/+$/, ""));
  const safeDashboardUrl = `${safeAppUrl}/dashboard`;
  const safeLoginUrl = `${safeAppUrl}/login`;
  const statusLabel = verified ? "Email Verified &amp; Active" : "Account Ready";
  const statusPlain = verified ? "Email Verified & Active" : "Account Ready";

  return {
    subject: `Welcome to Sharedots, ${cleanName} — Your Account Is Ready`,
    text: [
      `Welcome to Sharedots, ${cleanName}!`,
      "",
      `Your Sharedots account (${email}) has been created and is ready to use (${statusPlain}).`,
      "",
      "Get started in 3 quick steps:",
      "1. Launch your Dashboard: check rooms, node health, GPU/CPU telemetry, and live logs.",
      "2. Connect a node: link laptops, desktops, or GPU workers with the Sharedots CLI or Python @remote SDK.",
      "3. Stream or dispatch workloads: run Python, WASM, OCI containers, or 60fps Remote-Dots sessions.",
      "",
      `Open Dashboard: ${safeDashboardUrl}`,
      `Sign In: ${safeLoginUrl}`,
      "",
      "If you did not create this account, please reset your password or contact Sharedots Support immediately.",
      "© 2026 Sharedots · Licensed under Apache-2.0",
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Sharedots</title>
</head>
<body style="margin:0;padding:0;background-color:#07060d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#e5e7eb;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#07060d;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;width:100%;background-color:#0e0c18;border:1px solid #261f47;border-radius:18px;overflow:hidden;">
          <!-- Hero Header -->
          <tr>
            <td style="background-color:#191233;background-image:linear-gradient(135deg,#120d26 0%,#2d1b69 58%,#4c2bd9 100%);padding:34px 32px 30px;border-bottom:1px solid #30245e;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="left" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.18);font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#d8ccff;">
                      Sharedots Account
                    </span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="font-size:12px;font-weight:600;color:#b9f046;letter-spacing:0.04em;">
                      &#9679; ${statusLabel}
                    </span>
                  </td>
                </tr>
              </table>

              <h1 style="margin:20px 0 10px;font-size:28px;line-height:1.22;font-weight:700;color:#ffffff;letter-spacing:-0.02em;">
                Welcome to Sharedots, ${safeName}.
              </h1>
              <p style="margin:0;font-size:15px;line-height:1.6;color:#d6d0ec;">
                Your account for <strong style="color:#ffffff;">${safeEmail}</strong> is all set. You can now create mesh rooms, connect compute nodes, and monitor distributed workloads from your control plane.
              </p>
            </td>
          </tr>

          <!-- Account Summary -->
          <tr>
            <td style="padding:24px 32px 6px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#131022;border:1px solid #2b234d;border-radius:12px;">
                <tr>
                  <td style="padding:14px 18px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td style="font-size:12px;color:#9d93c4;padding:3px 0;">Account Name</td>
                        <td align="right" style="font-size:13px;font-weight:600;color:#ffffff;padding:3px 0;">${safeName}</td>
                      </tr>
                      <tr>
                        <td style="font-size:12px;color:#9d93c4;padding:3px 0;">Registered Email</td>
                        <td align="right" style="font-size:13px;font-weight:600;color:#c4b5fd;padding:3px 0;">${safeEmail}</td>
                      </tr>
                      <tr>
                        <td style="font-size:12px;color:#9d93c4;padding:3px 0;">Workspace Access</td>
                        <td align="right" style="font-size:13px;font-weight:600;color:#b9f046;padding:3px 0;">Active</td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Next Steps Cards -->
          <tr>
            <td style="padding:20px 32px 10px;">
              <p style="margin:0 0 14px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#9d93c4;">
                Your Quickstart Checklist
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;margin-bottom:12px;">
                <tr>
                  <td style="padding:15px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">01.</span>&nbsp; Open the Mesh Control Plane
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Inspect connected rooms, view Task Manager hardware telemetry, and tail live node logs from your browser.
                    </div>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;margin-bottom:12px;">
                <tr>
                  <td style="padding:15px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">02.</span>&nbsp; Link Your Machines &amp; GPUs
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Connect idle laptops, workstations, or cloud servers to run Python <code style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:#c4b5fd;font-size:13px;">@remote</code>, WASM, and OCI workloads.
                    </div>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#151226;border:1px solid #272145;border-radius:12px;">
                <tr>
                  <td style="padding:15px 18px;">
                    <div style="font-size:14px;font-weight:700;color:#ffffff;margin-bottom:4px;">
                      <span style="color:#b9f046;">03.</span>&nbsp; Stream via Remote-Dots
                    </div>
                    <div style="font-size:13px;line-height:1.55;color:#a8a2c2;">
                      Enable 2FA in your account settings and launch encrypted 60fps peer-to-peer remote desktop sessions anytime.
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- CTA Section -->
          <tr>
            <td style="padding:22px 32px 30px;text-align:center;">
              <a href="${safeDashboardUrl}" style="display:inline-block;padding:13px 28px;border-radius:999px;background-color:#ffffff;color:#0a0a0b;font-size:14px;font-weight:700;text-decoration:none;letter-spacing:0.01em;">
                Launch Dashboard &rarr;
              </a>
              <p style="margin:14px 0 0;font-size:13px;color:#9d93c4;">
                Need to switch accounts? <a href="${safeLoginUrl}" style="color:#c4b5fd;text-decoration:underline;">Sign in at ${safeLoginUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#090812;border-top:1px solid #211b3b;padding:20px 32px;text-align:center;">
              <p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:#8e88aa;">
                If you didn&apos;t create this account, please secure your email and contact Sharedots Support.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.5;color:#716b8c;">
                &copy; 2026 Sharedots &middot; Distributed Compute Mesh &middot; Apache-2.0
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  };
};