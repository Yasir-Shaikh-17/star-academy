import mongoose from "mongoose";

const teacherSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "User ID is required"],
    },

    name: {
      type: String,
      required: [true, "Teacher name is required"],
    },

    subjects: {
      type: [String],
      required: [true, "subjects are required"],
    },

    teacherID: {
      type: String,
      required: [true, "Teacher ID is required"],
      unique: true,
    },
  },

  { timestamps: true },
);

const teacherModel = mongoose.model("teachers", teacherSchema);

export default teacherModel;
