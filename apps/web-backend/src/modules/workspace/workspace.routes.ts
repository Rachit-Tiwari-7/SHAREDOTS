import { Router, Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { HTTPSTATUS } from "../../config/http.config";
import { authenticateJWT } from "../../common/strategies/jwt.strategy";
import { emailSchema } from "../../common/validators/auth.validator";
import { UnauthorizedException } from "../../common/utils/catch-errors";
import NewsletterModel from "../../database/models/newsletter.model";
import UserRoomModel from "../../database/models/room.model";

const newsletterRouter = Router();

newsletterRouter.post(
  "/subscribe",
  asyncHandler(async (req: Request, res: Response) => {
    const email = emailSchema.parse(req.body.email).toLowerCase();
    const source = typeof req.body.source === "string" ? req.body.source.slice(0, 64) : "landing-footer";

    await NewsletterModel.findOneAndUpdate(
      { email },
      { $setOnInsert: { email, source } },
      { upsert: true, new: true }
    );

    return res.status(HTTPSTATUS.OK).json({
      message: "Subscribed to Sharedots updates",
      email,
    });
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
