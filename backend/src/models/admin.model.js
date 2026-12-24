import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "User id is required to create admin"],
    },
  },
  {
    timestamps: true,
  },
);

const adminModel = mongoose.model("admin", adminSchema);

export default adminModel;
