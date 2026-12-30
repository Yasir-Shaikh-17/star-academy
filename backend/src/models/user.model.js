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

    email: {
      type: String,
      default: null,
      trim: true,
      lowercase: true,
      required: function () {
        return ["admin", "teacher"].includes(this.role);
      },
    },

    mustChangePassword: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index(
  { email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      email: { $type: "string" },
    },
  },
);

const userModel = mongoose.model("users", userSchema);

export default userModel;
