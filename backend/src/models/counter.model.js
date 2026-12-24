import mongoose from "mongoose";

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },

  sequence: {
    type: Number,
    default: 0,
    min: 0,
  },
});

const counterModel = mongoose.model("counters", counterSchema);

export default counterModel;
