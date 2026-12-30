import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
  {
    userID: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "User is required to create session"],
    },

    refreshTokenHash: {
      type: String,
    },

    ip: {
      type: String,
      required: [true, "IP address is required"],
    },

    userAgent: {
      type: String,
      required: [true, "User agent is required"],
    },

    revoked: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

const sessionModel = mongoose.model("session", sessionSchema);

export default sessionModel;
