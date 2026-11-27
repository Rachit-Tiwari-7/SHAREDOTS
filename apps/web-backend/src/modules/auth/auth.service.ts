import jwt from "jsonwebtoken";
import { ErrorCode } from "../../common/enums/error-code.enum";
import { VerificationEnum } from "../../common/enums/verification-code.enum";
import {
  LoginDto,
  RegisterDto,
  resetPasswordDto,
} from "../../common/interface/auth.interface";
import {
  BadRequestException,
  HttpException,
  InternalServerException,
  NotFoundException,
  UnauthorizedException,
} from "../../common/utils/catch-errors";
import {
  anHourFromNow,
  calculateExpirationDate,
  fortyFiveMinutesFromNow,
  ONE_DAY_IN_MS,
  threeMinutesAgo,
} from "../../common/utils/date-time";
import SessionModel from "../../database/models/session.model";
import UserModel from "../../database/models/user.model";
import VerificationCodeModel from "../../database/models/verification.model";
import { config } from "../../config/app.config";
import {
  mfaChallengeSignOptions,
  refreshTokenSignOptions,
  RefreshTPayload,
  signJwtToken,
  verifyJwtToken,
} from "../../common/utils/jwt";
import { sendEmail } from "../../mailers/mailer";
import {
  accountCreatedTemplate,
  passwordResetTemplate,
  verifyEmailTemplate,
} from "../../mailers/templates/template";
import { HTTPSTATUS } from "../../config/http.config";
import { hashValue } from "../../common/utils/bcrypt";
import { logger } from "../../common/utils/logger";

export class AuthService {
  private async sendAccountCreatedEmail(params: {
    name?: string;
    email: string;
    verified?: boolean;
  }) {
    const appUrl = (config.APP_ORIGIN || "http://localhost:3000").trim();
    const normalizedAppUrl = /^https?:\/\//i.test(appUrl)
      ? appUrl.replace(/\/+$/, "")
      : `http://${appUrl}`.replace(/\/+$/, "");

    const sender =
      config.NODE_ENV === "development"
        ? "Sharedots <onboarding@resend.dev>"
        : `Sharedots <${config.MAILER_SENDER}>`;

    try {
      const { error } = await sendEmail({
        to: params.email,
        from: sender,
        ...accountCreatedTemplate({
          name: params.name,
          email: params.email,
          appUrl: normalizedAppUrl,
          verified: params.verified,
        }),
      });
      if (error) {
        logger.warn(
          `Account created welcome email warning for ${params.email}: ${error.message}`
        );
      }
    } catch (err: any) {
      logger.warn(
        `Account created welcome email exception for ${params.email}: ${
          err?.message || "unknown error"
        }`
      );
    }
  }

  public async register(registerData: RegisterDto) {
    const { name, email, password } = registerData;

    const existingUser = await UserModel.exists({
      email,
    });

    if (existingUser) {
      throw new BadRequestException(
        "User already exists with this email",
        ErrorCode.AUTH_EMAIL_ALREADY_EXISTS
      );
    }
    const newUser = await UserModel.create({
      name,
      email,
      password,
    });

    const userId = newUser._id;

    const verification = await VerificationCodeModel.create({
      userId,
      type: VerificationEnum.EMAIL_VERIFICATION,
      expiresAt: fortyFiveMinutesFromNow(),
    });

    // Sending verification email link
    const verificationUrl = `${config.APP_ORIGIN}/confirm-account?code=${verification.code}`;
    if (config.NODE_ENV !== "production") {
      logger.info(
        `Email verification code for ${newUser.email}: ${verification.code} (${verificationUrl})`
      );
    }
    const { error: emailError } = await sendEmail({
      to: newUser.email,
      ...verifyEmailTemplate(verificationUrl, verification.code),
    });
    if (emailError) {
      logger.warn(
        `Verification email delivery warning for ${newUser.email}: ${emailError.message}`
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 650));
    await this.sendAccountCreatedEmail({
      name: newUser.name,
      email: newUser.email,
      verified: config.REQUIRE_EMAIL_VERIFICATION !== "true",
    });

    return {
      user: newUser,
    };
  }

  public async resendVerificationEmail(email: string) {
    const user = await UserModel.findOne({ email });
    if (!user) {
      throw new NotFoundException("User not found");
    }
    if (user.isEmailVerified) {
      throw new BadRequestException(
        "Email address is already verified",
        ErrorCode.VALIDATION_ERROR
      );
    }

    const recentCount = await VerificationCodeModel.countDocuments({
      userId: user._id,
      type: VerificationEnum.EMAIL_VERIFICATION,
      createdAt: { $gt: threeMinutesAgo() },
    });
    if (recentCount >= 3) {
      throw new HttpException(
        "Too many verification requests, please wait a few minutes",
        HTTPSTATUS.TOO_MANY_REQUESTS,
        ErrorCode.AUTH_TOO_MANY_ATTEMPTS
      );
    }

    const verification = await VerificationCodeModel.create({
      userId: user._id,
      type: VerificationEnum.EMAIL_VERIFICATION,
      expiresAt: fortyFiveMinutesFromNow(),
    });

    const verificationUrl = `${config.APP_ORIGIN}/confirm-account?code=${verification.code}`;
    if (config.NODE_ENV !== "production") {
      logger.info(
        `Resent email verification code for ${user.email}: ${verification.code} (${verificationUrl})`
      );
    }

    const { error } = await sendEmail({
      to: user.email,
      ...verifyEmailTemplate(verificationUrl, verification.code),
    });
    if (error) {
      logger.warn(`Resend verification warning for ${user.email}: ${error.message}`);
    }

    return { message: "Verification email sent" };
  }

  public async login(loginData: LoginDto) {
    const { email, password, userAgent } = loginData;

    logger.info(`Login attempt for email: ${email}`);
    const user = await UserModel.findOne({
      email: email,
    });

    if (!user) {
      logger.warn(`Login failed: User with email ${email} not found`);
      throw new BadRequestException(
        "Invalid email or password provided",
        ErrorCode.AUTH_USER_NOT_FOUND
      );
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      logger.warn(`Login failed: Invalid password for email: ${email}`);
      throw new BadRequestException(
        "Invalid email or password provided",
        ErrorCode.AUTH_USER_NOT_FOUND
      );
    }

    if (config.REQUIRE_EMAIL_VERIFICATION === "true" && !user.isEmailVerified) {
      logger.warn(`Login blocked: unverified email ${email}`);
      throw new BadRequestException(
        "Please verify your email address before logging in",
        ErrorCode.VERIFICATION_ERROR
      );
    }

    // Check if the user enable 2fa return a short-lived, account-bound challenge token
    if (user.userPreferences.enable2FA) {
      logger.info(`2FA required for user ID: ${user._id}`);
      const mfaChallengeToken = signJwtToken(
        {
          userId: user._id,
          purpose: "mfa_login",
        },
        mfaChallengeSignOptions
      );
      return {
        user: null,
        mfaRequired: true,
        mfaChallengeToken,
        accessToken: "",
        refreshToken: "",
      };
    }

    logger.info(`Creating session for user ID: ${user._id}`);
    const session = await SessionModel.create({
      userId: user._id,
      userAgent,
    });

    logger.info(`Signing tokens for user ID: ${user._id}`);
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

    logger.info(`Login successful for user ID: ${user._id}`);
    return {
      user,
      accessToken,
      refreshToken,
      mfaRequired: false,
    };
  }

  public async refreshToken(refreshToken: string) {
    const { payload } = verifyJwtToken<RefreshTPayload>(refreshToken, {
      secret: refreshTokenSignOptions.secret,
    });

    if (!payload) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    const session = await SessionModel.findById(payload.sessionId);
    const now = Date.now();

    if (!session) {
      throw new UnauthorizedException("Session does not exist");
    }

    if (session.expiredAt.getTime() <= now) {
      throw new UnauthorizedException("Session expired");
    }

    const sessionRequireRefresh =
      session.expiredAt.getTime() - now <= ONE_DAY_IN_MS;

    if (sessionRequireRefresh) {
      session.expiredAt = calculateExpirationDate(
        config.JWT.REFRESH_EXPIRES_IN
      );
      await session.save();
    }

    const newRefreshToken = sessionRequireRefresh
      ? signJwtToken(
          {
            sessionId: session._id,
          },
          refreshTokenSignOptions
        )
      : undefined;

    const accessToken = signJwtToken({
      userId: session.userId,
      sessionId: session._id,
    });

    return {
      accessToken,
      newRefreshToken,
    };
  }

  public async verifyEmail(code: string) {
    const validCode = await VerificationCodeModel.findOne({
      code: code,
      type: VerificationEnum.EMAIL_VERIFICATION,
      expiresAt: { $gt: new Date() },
    });

    if (!validCode) {
      throw new BadRequestException("Invalid or expired verification code");
    }

    const updatedUser = await UserModel.findByIdAndUpdate(
      validCode.userId,
      {
        isEmailVerified: true,
      },
      { new: true }
    );

    if (!updatedUser) {
      throw new BadRequestException(
        "Unable to verify email address",
        ErrorCode.VALIDATION_ERROR
      );
    }

    await validCode.deleteOne();

    return {
      user: updatedUser,
    };
  }

  public async forgotPassword(email: string) {
    const user = await UserModel.findOne({
      email: email,
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    //check mail rate limit is 2 emails per 3 or 10 min
    const timeAgo = threeMinutesAgo();
    const maxAttempts = 2;

    const count = await VerificationCodeModel.countDocuments({
      userId: user._id,
      type: VerificationEnum.PASSWORD_RESET,
      createdAt: { $gt: timeAgo },
    });

    if (count >= maxAttempts) {
      throw new HttpException(
        "Too many request, try again later",
        HTTPSTATUS.TOO_MANY_REQUESTS,
        ErrorCode.AUTH_TOO_MANY_ATTEMPTS
      );
    }

    const expiresAt = anHourFromNow();
    const validCode = await VerificationCodeModel.create({
      userId: user._id,
      type: VerificationEnum.PASSWORD_RESET,
      expiresAt,
    });

    const resetLink = `${config.APP_ORIGIN}/reset-password?code=${
      validCode.code
    }&exp=${expiresAt.getTime()}`;

    const { data, error } = await sendEmail({
      to: user.email,
      ...passwordResetTemplate(resetLink),
    });

    if (!data?.id) {
      throw new InternalServerException(`${error?.name} ${error?.message}`);
    }

    return {
      url: resetLink,
      emailId: data.id,
    };
  }

  public async resePassword({ password, verificationCode }: resetPasswordDto) {
    const validCode = await VerificationCodeModel.findOne({
      code: verificationCode,
      type: VerificationEnum.PASSWORD_RESET,
      expiresAt: { $gt: new Date() },
    });

    if (!validCode) {
      throw new NotFoundException("Invalid or expired verification code");
    }

    const hashedPassword = await hashValue(password);

    const updatedUser = await UserModel.findByIdAndUpdate(validCode.userId, {
      password: hashedPassword,
    });

    if (!updatedUser) {
      throw new BadRequestException("Failed to reset password!");
    }

    await validCode.deleteOne();

    await SessionModel.deleteMany({
      userId: updatedUser._id,
    });

    return {
      user: updatedUser,
    };
  }

  public async logout(sessionId: string) {
    return await SessionModel.findByIdAndDelete(sessionId);
  }
}
