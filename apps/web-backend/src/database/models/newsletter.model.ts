import crypto from "crypto";
import mongoose, { Document, Schema } from "mongoose";

export type NewsletterStatus = "subscribed" | "unsubscribed";

export interface NewsletterDocument extends Document {
  email: string;
  source: string;
  status: NewsletterStatus;
  unsubscribeToken: string;
  welcomeEmailSentAt?: Date | null;
  unsubscribedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const newsletterSchema = new Schema<NewsletterDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    source: {
      type: String,
      default: "landing-footer",
    },
    status: {
      type: String,
      enum: ["subscribed", "unsubscribed"],
      default: "subscribed",
    },
    unsubscribeToken: {
      type: String,
      default: () => crypto.randomBytes(24).toString("hex"),
    },
    welcomeEmailSentAt: {
      type: Date,
      default: null,
    },
    unsubscribedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const NewsletterModel = mongoose.model<NewsletterDocument>(
  "NewsletterSubscriber",
  newsletterSchema,
  "newsletter_subscribers"
);

export default NewsletterModel;
