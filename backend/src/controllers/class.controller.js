import classModel from "../models/class.model.js";

const createClass = async (req, res) => {
  try {
    // DESTRUCTRING
    const { className, section, academicYear } = req.body;

    if (!className || !section || !academicYear) {
      return res.status(400).json({
        message: "Class name, Section and Academic year required",
      });
    }

    const classExist = await classModel.findOne({
      className,
      section,
      academicYear,
    });
    if (classExist) {
      return res.status(409).json({
        message: "Class already exist",
      });
    }

    const newClass = await classModel.create({
      className,
      section,
      academicYear,
    });

    return res.status(201).json({
      message: "Class created successfully",
      newClass,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Error creating class",
    });
  }
};

export { createClass };
