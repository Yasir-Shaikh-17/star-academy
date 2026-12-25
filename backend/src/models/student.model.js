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

    classEnrolled: {
      type: String,
      required: [true, "Class enrolled is required"],
      enum: ["9", "10", "11", "12"],
    },

    section: {
      type: String,
      required: [true, "Section is required"],
      enum: ["A", "B"],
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
