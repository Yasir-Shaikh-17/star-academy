import mongoose from "mongoose";

const classSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: [true, "Class name is required"],
      enum: ["9", "10", "11", "12"],
    },

    section: {
      type: String,
      required: [true, "Section is required"],
      enum: ["A", "B"],
    },

    academicYear: {
      type: String,
      required: [true, "Academic year is required"],
    },
  },
  { timestamps: true },
);

classSchema.index(
  { className: 1, section: 1, academicYear: 1 },
  { unique: true },
);

const classModel = mongoose.model("class", classSchema);

export default classModel;
