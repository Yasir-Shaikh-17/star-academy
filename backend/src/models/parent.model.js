import mongoose from "mongoose";

const parentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "user is required"],
    },

    parentName: {
      type: String,
      required: [true, "Parent name is required"],
    },

    parentCnic: {
      type: String,
      required: [true, "CNIC is required"],
      unique: true,
    },

    parentID: {
      type: String,
      required: [true, "Parent ID is required"],
      unique: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    parentPhone: {
      type: String,
    },
  },
  { timestamps: true },
);

const parentModel = mongoose.model("parents", parentSchema);

export default parentModel;
