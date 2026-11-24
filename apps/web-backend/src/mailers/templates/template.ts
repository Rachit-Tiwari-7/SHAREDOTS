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
  brandColor: string = "#0A0A0B"
) => ({
  subject: "Confirm your SLAB account",
  text: `Welcome to SLAB — the self-learning browser infrastructure that powers autonomous agents to act across live websites. Confirm your email address by clicking the following link: ${url}`,
  html: `
    <html><head><style>${emailStyles(brandColor)}</style></head><body>
      <div class="container">
        <div class="header">
          <div class="brand">SLAB</div>
          <div class="brand-tagline">Self-Learning Agent Browser</div>
        </div>
        <div class="content">
          <h1>Confirm Your Email Address</h1>
          <p><span class="accent">Welcome to SLAB.</span> AI infrastructure that powers autonomous agents to act across live websites.</p>
          <a href="${url}" class="button">Confirm account</a>
          <p class="note">If you did not create this account, you can safely ignore this email.</p>
        </div>
        <div class="divider"></div>
        <div class="footer">
          <p>Questions? Contact <a href="mailto:support@slab.ai">support@slab.ai</a></p>
          <p>&copy; 2026 SLAB Inc. All rights reserved.</p>
        </div>
      </div>
    </body></html>
  `,
});

export const passwordResetTemplate = (
  url: string,
  brandColor: string = "#0A0A0B"
) => ({
  subject: "Reset your SLAB password",
  text: `We received a request to reset your SLAB account password. Click the following link to reset your password: ${url}`,
  html: `
    <html><head><style>${emailStyles(brandColor)}</style></head><body>
      <div class="container">
        <div class="header">
          <div class="brand">SLAB</div>
          <div class="brand-tagline">Self-Learning Agent Browser</div>
        </div>
        <div class="content">
          <h1>Reset Your Password</h1>
          <p>We received a request to reset the password for your <span class="accent">SLAB</span> account. Click below to choose a new one.</p>
          <a href="${url}" class="button">Reset Password</a>
          <p class="note">If you did not request this, you can safely ignore this email — your password won't change.</p>
        </div>
        <div class="divider"></div>
        <div class="footer">
          <p>Questions? Contact <a href="mailto:support@slab.ai">support@slab.ai</a></p>
          <p>&copy; 2026 SLAB Inc. All rights reserved.</p>
        </div>
      </div>
    </body></html>
  `,
});