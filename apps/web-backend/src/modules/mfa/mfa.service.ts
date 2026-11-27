import crypto from "node:crypto";
import { Request } from "express";
import speakeasy from "speakeasy";
import qrcode from "qrcode";
import UserModel from "../../database/models/user.model";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../../common/utils/catch-errors";
import SessionModel from "../../database/models/session.model";
import {
  MfaChallengePayload,
  refreshTokenSignOptions,
  signJwtToken,
  verifyJwtToken,
} from "../../common/utils/jwt";
import { compareValue, hashValue } from "../../common/utils/bcrypt";
import { config } from "../../config/app.config";

const resolvePublicMfaIconUrl = (): string | null => {
  const explicit = (process.env.MFA_ICON_URL || "").trim();
  if (/^https:\/\//i.test(explicit)) {
    return explicit;
  }
  const origin = (config.APP_ORIGIN || "").trim().replace(/\/+$/, "");
  if (
    /^https:\/\//i.test(origin) &&
    !/localhost|127\.0\.0\.1/i.test(origin)
  ) {
    return `${origin}/sharedots-icon.png`;
  }
  return null;
};

function generateRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () => {
    const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
  });
}

function normalizeRecoveryCode(code: string): string {
  return code.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export class MfaService {
  public async generateMFASetup(req: Request) {
    const user = req.user;

    if (!user) {
      throw new UnauthorizedException("User not authorized");
    }

    if (user.userPreferences.enable2FA) {
      return {
        message: "MFA already enabled",
      };
    }

    let secretKey = user.userPreferences.twoFactorSecret;
    if (!secretKey) {
      const secret = speakeasy.generateSecret({ name: "Sharedots" });
      secretKey = secret.base32;
      user.userPreferences.twoFactorSecret = secretKey;
      await user.save();
    }

    const baseUrl = speakeasy.otpauthURL({
      secret: secretKey,
      label: `Sharedots:${user.email || user.name}`,
      issuer: "Sharedots",
      encoding: "base32",
    });

    const iconUrl = resolvePublicMfaIconUrl();
    const url = iconUrl
      ? `${baseUrl}&image=${encodeURIComponent(iconUrl)}`
      : baseUrl;

    const qrImageUrl = await qrcode.toDataURL(url);

    return {
      message: "Scan the QR code or use the setup key.",
      secret: secretKey,
      qrImageUrl,
    };
  }

  public async verifyMFASetup(req: Request, code: string, secretKey: string) {
    const user = req.user;

    if (!user) {
      throw new UnauthorizedException("User not authorized");
    }

    if (user.userPreferences.enable2FA) {
      return {
        message: "MFA is already enabled",
        userPreferences: {
          enable2FA: user.userPreferences.enable2FA,
        },
      };
    }

    const isValid = speakeasy.totp.verify({
      secret: secretKey,
      encoding: "base32",
      token: code,
    });

    if (!isValid) {
      throw new BadRequestException("Invalid MFA code. Please try again.");
    }

    const backupCodes = generateRecoveryCodes(8);
    const hashedBackupCodes = await Promise.all(
      backupCodes.map((c) => hashValue(normalizeRecoveryCode(c)))
    );

    user.userPreferences.enable2FA = true;
    user.userPreferences.twoFactorBackupCodes = hashedBackupCodes;
    await user.save();

    return {
      message: "MFA setup completed successfully",
      backupCodes,
      userPreferences: {
        enable2FA: user.userPreferences.enable2FA,
      },
    };
  }

  public async regenerateBackupCodes(req: Request) {
    const user = req.user;
    if (!user) {
      throw new UnauthorizedException("User not authorized");
    }
    if (!user.userPreferences.enable2FA) {
      throw new BadRequestException("MFA is not enabled");
    }

    const backupCodes = generateRecoveryCodes(8);
    user.userPreferences.twoFactorBackupCodes = await Promise.all(
      backupCodes.map((c) => hashValue(normalizeRecoveryCode(c)))
    );
    await user.save();

    return {
      message: "New recovery backup codes generated",
      backupCodes,
    };
  }

  public async revokeMFA(req: Request) {
    const user = req.user;

    if (!user) {
      throw new UnauthorizedException("User not authorized");
    }

    if (!user.userPreferences.enable2FA) {
      return {
        message: "MFA is not enabled",
        userPreferences: {
          enable2FA: user.userPreferences.enable2FA,
        },
      };
    }

    user.userPreferences.twoFactorSecret = undefined;
    user.userPreferences.twoFactorBackupCodes = [];
    user.userPreferences.enable2FA = false;
    await user.save();

    return {
      message: "MFA revoke successfully",
      userPreferences: {
        enable2FA: user.userPreferences.enable2FA,
      },
    };
  }

  public async verifyMFAForLogin(
    code: string,
    challengeToken: string,
    userAgent?: string
  ) {
    const { payload } = verifyJwtToken<MfaChallengePayload>(challengeToken, {
      secret: config.JWT.SECRET,
    });

    if (!payload || payload.purpose !== "mfa_login" || !payload.userId) {
      throw new UnauthorizedException(
        "Invalid or expired MFA challenge. Please log in again."
      );
    }

    const user = await UserModel.findById(payload.userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    if (
      !user.userPreferences.enable2FA &&
      !user.userPreferences.twoFactorSecret
    ) {
      throw new UnauthorizedException("MFA not enabled for this user");
    }

    let isValid = speakeasy.totp.verify({
      secret: user.userPreferences.twoFactorSecret!,
      encoding: "base32",
      token: code,
    });

    if (!isValid && Array.isArray(user.userPreferences.twoFactorBackupCodes)) {
      const normalized = normalizeRecoveryCode(code);
      if (normalized.length >= 6) {
        const stored = user.userPreferences.twoFactorBackupCodes;
        let matchedIdx = -1;
        for (let i = 0; i < stored.length; i++) {
          if (await compareValue(normalized, stored[i]!)) {
            matchedIdx = i;
            break;
          }
        }
        if (matchedIdx !== -1) {
          isValid = true;
          user.userPreferences.twoFactorBackupCodes = stored.filter(
            (_, idx) => idx !== matchedIdx
          );
          await user.save();
        }
      }
    }

    if (!isValid) {
      throw new BadRequestException("Invalid MFA code. Please try again.");
    }

    //sign access token & refresh token
    const session = await SessionModel.create({
      userId: user._id,
      userAgent,
    });

    const accessToken = signJwtToken({
      userId: user._id,
      sessionId: session._id,
    });

    const refreshToken = signJwtToken(
      {
        sessionId: session._id,
      },
      refreshTokenSignOptions
    );

    return {
      user,
      accessToken,
      refreshToken,
    };
  }
}
