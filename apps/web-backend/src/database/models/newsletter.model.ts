import mongoose, { Document, Schema } from "mongoose";

export interface NewsletterDocument extends Document {
  email: string;
  source: string;
  createdAt: Date;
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
  },
  { timestamps: true }
);

const NewsletterModel = mongoose.model<NewsletterDocument>(
  "NewsletterSubscriber",
  newsletterSchema,
  "newsletter_subscribers"
);

export default NewsletterModel;
