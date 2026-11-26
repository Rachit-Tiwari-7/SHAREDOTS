import { config } from "../config/app.config";
import {
  SHAREDOTS_ICON_CID,
  SHAREDOTS_ICON_PNG_BASE64,
} from "./assets/brandIcon";
import {
  SHAREDOTS_PREVIEW_CID,
  SHAREDOTS_PREVIEW_JPG_BASE64,
} from "./assets/brandPreview";
import { resend } from "./resendClient";

type MailAttachment = {
  filename?: string;
  content?: string | Buffer;
  contentType?: string;
  inlineContentId?: string;
};

type Params = {
  to: string | string[];
  subject: string;
  text: string;
  html: string;
  from?: string;
  attachments?: MailAttachment[];
};

const mailer_sender =
  config.NODE_ENV === "development"
    ? `Sharedots <onboarding@resend.dev>`
    : `Sharedots <${config.MAILER_SENDER}>`;

export const sendEmail = async ({
  to,
  from = mailer_sender,
  subject,
  text,
  html,
  attachments,
}: Params) => {
  const inlineBrandAttachment: MailAttachment[] = [];
  if (html.includes(`cid:${SHAREDOTS_ICON_CID}`)) {
    inlineBrandAttachment.push({
      filename: "sharedots-icon.png",
      content: Buffer.from(SHAREDOTS_ICON_PNG_BASE64, "base64"),
      contentType: "image/png",
      inlineContentId: SHAREDOTS_ICON_CID,
    });
  }
  if (html.includes(`cid:${SHAREDOTS_PREVIEW_CID}`)) {
    inlineBrandAttachment.push({
      filename: "sharedots-preview.jpg",
      content: Buffer.from(SHAREDOTS_PREVIEW_JPG_BASE64, "base64"),
      contentType: "image/jpeg",
      inlineContentId: SHAREDOTS_PREVIEW_CID,
    });
  }

  const mergedAttachments = [
    ...inlineBrandAttachment,
    ...(attachments ?? []),
  ];

  return await resend.emails.send({
    from,
    to: Array.isArray(to) ? to : [to],
    text,
    subject,
    html,
    ...(mergedAttachments.length > 0 ? { attachments: mergedAttachments } : {}),
  });
};
