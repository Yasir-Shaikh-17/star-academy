import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "users",
      required: [true, "User is required"],
    },

    studentName: {
      type: String,
      required: [true, "Student name is required"],
    },

    bFormNumber: {
      type: String,
      required: [true, "B-Form number is required"],
      unique: true,
    },

    studentID: {
      type: String,
      required: [true, "Roll number is required"],
      unique: true,
    },

    classSection: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "class",
      required: true,
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },

    studentPhone: {
      type: String,
      required: false,
    },

    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "parents",
      required: [true, "Parent is required"],
    },
  },
  { timestamps: true },
);

const studentModel = mongoose.model("students", studentSchema);

export default studentModel;
