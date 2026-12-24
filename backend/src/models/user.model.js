import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    loginID: {
      type: String,
      required: [true, "ID is required"],
      unique: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
    },

    role: {
      type: String,
      required: [true, "Role is required"],
      enum: ["admin", "teacher", "student", "parent"],
    },

  },
  {
    timestamps: true,
  },
);

const userModel = mongoose.model("users", userSchema);

export default userModel;
