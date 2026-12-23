import counterModel from "../models/counter.model.js";

const getNextSequence = async (type, session) => {
  try {
    const counter = await counterModel.findOneAndUpdate(
      { _id: type },
      {
        $inc: { sequence: 1 },
        $setOnInsert: { __v: 0 },
      },
      {
        returnDocument: "after",
        upsert: true,
        session,
      },
    );

    return counter.sequence;
  } catch (error) {
    // Handle simultaneous first-time counter creation
    if (error.code === 11000) {
      const counter = await counterModel.findOneAndUpdate(
        { _id: type },
        { $inc: { sequence: 1 } },
        {
          returnDocument: "after",
          session,
        },
      );

      if (counter) return counter.sequence;
    }

    throw error;
  }
};

export default getNextSequence;
