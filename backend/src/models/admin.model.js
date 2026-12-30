import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "User id is required to create admin"],
    },

    name: {
      type: String,
      required: [true, "Name is required for admin"],
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

const adminModel = mongoose.model("admins", adminSchema);

export default adminModel;
