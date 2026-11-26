import mongoose, { Document, Schema } from "mongoose";

export interface UserRoomDocument extends Document {
  userId: mongoose.Types.ObjectId;
  roomId: string;
  name: string;
  coordinatorUrl: string;
  token?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userRoomSchema = new Schema<UserRoomDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    roomId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    coordinatorUrl: {
      type: String,
      required: true,
      trim: true,
      default: "https://sharedots.onrender.com",
    },
    token: {
      type: String,
      required: false,
    },
  },
  { timestamps: true }
);

userRoomSchema.index({ userId: 1, roomId: 1 }, { unique: true });

const UserRoomModel = mongoose.model<UserRoomDocument>(
  "UserRoom",
  userRoomSchema,
  "user_rooms"
);

export default UserRoomModel;
