import crypto from "crypto";
import { Router, Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { HTTPSTATUS } from "../../config/http.config";
import { config } from "../../config/app.config";
import { logger } from "../../common/utils/logger";
import { authenticateJWT } from "../../common/strategies/jwt.strategy";
import { emailSchema } from "../../common/validators/auth.validator";
import { UnauthorizedException } from "../../common/utils/catch-errors";
import NewsletterModel from "../../database/models/newsletter.model";
import UserRoomModel from "../../database/models/room.model";
import { sendEmail } from "../../mailers/mailer";
import {
  newsletterUnsubscribedTemplate,
  newsletterWelcomeTemplate,
} from "../../mailers/templates/template";

const newsletterRouter = Router();

const resolveAppUrl = (): string => {
  const origin = (config.APP_ORIGIN || "http://localhost:3000").trim();
  if (/^https?:\/\//i.test(origin)) {
    return origin.replace(/\/+$/, "");
  }
  return `http://${origin}`.replace(/\/+$/, "");
};

const resolveBackendBaseUrl = (req: Request): string => {
  const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto || req.protocol || "http";
  const host = req.get("host") || `localhost:${config.PORT}`;
  return `${protocol}://${host}${config.BASE_PATH}`;
};

const safeTokenEquals = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

newsletterRouter.post(
  "/subscribe",
  asyncHandler(async (req: Request, res: Response) => {
    const email = emailSchema.parse(req.body.email).toLowerCase();
    const source =
      typeof req.body.source === "string"
        ? req.body.source.slice(0, 64)
        : "landing-footer";

    const existing = await NewsletterModel.findOne({ email });
    const wasAlreadyActive = Boolean(
      existing && existing.status !== "unsubscribed"
    );

    const subscriber =
      existing ??
      new NewsletterModel({
        email,
        source,
        status: "subscribed",
        unsubscribeToken: crypto.randomBytes(24).toString("hex"),
      });

    if (existing) {
      subscriber.source = source;
      if (subscriber.status === "unsubscribed") {
        subscriber.status = "subscribed";
        subscriber.unsubscribedAt = null;
      } else if (!subscriber.status) {
        subscriber.status = "subscribed";
      }
      if (!subscriber.unsubscribeToken) {
        subscriber.unsubscribeToken = crypto.randomBytes(24).toString("hex");
      }
    }

    await subscriber.save();

    let emailSent = false;
    let emailId: string | undefined;
    let emailNote: string | undefined;

    const shouldSendWelcome =
      !wasAlreadyActive || !subscriber.welcomeEmailSentAt;

    if (shouldSendWelcome) {
      const appUrl = resolveAppUrl();
      const unsubscribeUrl = `${resolveBackendBaseUrl(
        req
      )}/newsletter/unsubscribe?email=${encodeURIComponent(
        email
      )}&token=${encodeURIComponent(subscriber.unsubscribeToken)}`;

      const sender =
        config.NODE_ENV === "development"
          ? "Sharedots <onboarding@resend.dev>"
          : `Sharedots <${config.MAILER_SENDER}>`;

      try {
        const { data, error } = await sendEmail({
          to: email,
          from: sender,
          ...newsletterWelcomeTemplate({
            email,
            appUrl,
            unsubscribeUrl,
          }),
        });

        if (error) {
          logger.warn(
            `Newsletter welcome email delivery warning for ${email}: ${error.message}`
          );
          emailNote =
            config.NODE_ENV === "development"
              ? "Subscription saved. Dev Resend sandbox (onboarding@resend.dev) only delivers to the verified account owner email."
              : "Subscription saved, but welcome email delivery is temporarily unavailable.";
        } else if (data?.id) {
          emailSent = true;
          emailId = data.id;
          subscriber.welcomeEmailSentAt = new Date();
          await subscriber.save();
        }
      } catch (err: any) {
        logger.warn(
          `Newsletter welcome email exception for ${email}: ${
            err?.message || "unknown error"
          }`
        );
        emailNote =
          "Subscription saved, but welcome email could not be dispatched right now.";
      }
    }

    return res.status(HTTPSTATUS.OK).json({
      message: wasAlreadyActive
        ? emailSent
          ? "Already subscribed — welcome email sent to your inbox."
          : "You're already subscribed to Sharedots updates."
        : emailSent
          ? "Subscribed! Welcome email sent to your inbox."
          : "Subscribed to Sharedots updates.",
      email,
      alreadySubscribed: wasAlreadyActive,
      emailSent,
      ...(emailId ? { emailId } : {}),
      ...(emailNote ? { emailNote } : {}),
    });
  })
);

newsletterRouter.get(
  "/unsubscribe",
  asyncHandler(async (req: Request, res: Response) => {
    const emailRaw = typeof req.query.email === "string" ? req.query.email : "";
    const tokenRaw = typeof req.query.token === "string" ? req.query.token : "";

    const email = emailSchema.parse(emailRaw).toLowerCase();
    const subscriber = await NewsletterModel.findOne({ email });

    if (
      !subscriber ||
      !subscriber.unsubscribeToken ||
      !safeTokenEquals(subscriber.unsubscribeToken, tokenRaw)
    ) {
      return res
        .status(HTTPSTATUS.BAD_REQUEST)
        .type("html")
        .send(
          "<html><body style='font-family:sans-serif;background:#07060d;color:#e5e7eb;padding:40px;text-align:center;'><h2>Invalid unsubscribe link</h2><p>This unsubscribe link is invalid or has already expired.</p></body></html>"
        );
    }

    subscriber.status = "unsubscribed";
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();

    return res
      .status(HTTPSTATUS.OK)
      .type("html")
      .send(
        newsletterUnsubscribedTemplate({
          email,
          appUrl: resolveAppUrl(),
        })
      );
  })
);

const upsertRoomSchema = z.object({
  roomId: z.string().trim().min(1).max(128),
  name: z.string().trim().min(1).max(128).optional(),
  coordinatorUrl: z.string().trim().min(1).max(512).optional(),
  token: z.string().trim().max(256).optional(),
});

const roomsRouter = Router();

roomsRouter.get(
  "/",
  authenticateJWT,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedException("User not authorized");
    const rooms = await UserRoomModel.find({ userId: req.user._id }).sort({ updatedAt: -1 });
    return res.status(HTTPSTATUS.OK).json({ rooms });
  })
);

roomsRouter.post(
  "/",
  authenticateJWT,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedException("User not authorized");
    const parsed = upsertRoomSchema.parse(req.body);
    const room = await UserRoomModel.findOneAndUpdate(
      { userId: req.user._id, roomId: parsed.roomId },
      {
        $set: {
          name: parsed.name || parsed.roomId,
          coordinatorUrl: parsed.coordinatorUrl || "https://sharedots.onrender.com",
          ...(parsed.token !== undefined ? { token: parsed.token } : {}),
        },
      },
      { upsert: true, new: true }
    );
    return res.status(HTTPSTATUS.OK).json({ message: "Room saved", room });
  })
);

roomsRouter.delete(
  "/:roomId",
  authenticateJWT,
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw new UnauthorizedException("User not authorized");
    await UserRoomModel.deleteOne({ userId: req.user._id, roomId: req.params.roomId });
    return res.status(HTTPSTATUS.OK).json({ message: "Room removed" });
  })
);

export { newsletterRouter, roomsRouter };
