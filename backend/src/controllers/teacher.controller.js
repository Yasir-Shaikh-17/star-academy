import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import validateEmail from "../utils/validateEmail.js";
import userModel from "../models/user.model.js";
import generateID from "../utils/generateID.js";
import getNextSequence from "../utils/getNextSequence.js";
import teacherModel from "../models/teacher.model.js";

/**
 * @name registerTeacherController
 * @access private
 * @description Admin Register a new teacher for academy
 */
const registerTeacherController = async (req, res) => {
  const { name, subjects, email, password } = req.body;

  if (
    !name ||
    !Array.isArray(subjects) ||
    subjects.length === 0 ||
    !email ||
    !password
  ) {
    return res.status(400).json({
      message: "Name, Email, Subjects and Password are required",
    });
  }

  if (!validateEmail(email)) {
    return res.status(400).json({
      message: "Invalid email",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  let session;
  try {
    session = await mongoose.startSession();

    // STARTING TRANSACTION
    session.startTransaction();

    // CHECKING IF TEACHER ALREADY EXIST
    const teacherExist = await userModel
      .findOne({ email: normalizedEmail })
      .session(session);
    if (teacherExist) {
      await session.abortTransaction();

      return res.status(409).json({
        message: "Teacher already exists",
      });
    }

    // GENERATING TEACHER SEQUENCE, TEACHER ID AND HASHING TEACHER PASSWORD
    const teacherSequence = await getNextSequence("teacher", session);
    const teacherID = generateID("teacher", teacherSequence);
    const passwordHash = await bcryptjs.hash(password, 10);

    // CREATING TEACHER USER
    const [teacherUser] = await userModel.create(
      [
        {
          loginID: teacherID,
          password: passwordHash,
          role: "teacher",
          email: normalizedEmail,
        },
      ],
      { session },
    );

    // CREATING TEACHER PROFILE
    const [teacherProfile] = await teacherModel.create(
      [
        {
          user: teacherUser._id,
          name,
          subjects,
          teacherID,
        },
      ],
      { session },
    );

    // COMITTING TRANSACTION AFTER SUCCESSFUL REGISTRATION
    await session.commitTransaction();

    // RETURNING RESPONSE AFTER SUCCESSFULL REGISTRATION
    return res.status(201).json({
      message: "Teacher registered successfully",
      data: {
        user: {
          email: teacherUser.email,
          role: teacherUser.role,
          teacherID: teacherUser.loginID,
          mustChangePassword: teacherUser.mustChangePassword,
        },
        teacher: {
          name: teacherProfile.name,
          subjects: teacherProfile.subjects,
        },
      },
    });
  } catch (error) {
    console.log("Error Registering teacher: ", error);

    if (session?.inTransaction()) {
      await session.abortTransaction();
    }

    return res.status(500).json({
      message: "Error registering teacher",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

/**
 * @name getAllTeachersController
 * @access private
 * @description Get all teachers
 */
const getAllTeachersController = async (req, res) => {
  try {
    // GETTING ALL TEACHERS
    const allTeachers = await teacherModel.find({});

    // RETURNING IF NO TEACHER FOUND
    if (allTeachers.length === 0) {
      return res.status(404).json({
        message: "No teacher present ",
      });
    }

    // RETURNING WHEN TEACHERS ARE FOUND SUCCESSFULY
    return res.status(200).json({
      message: "All teachers fetched successfully",
      data: {
        allTeachers,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR GETTING TEACHERS
    return res.status(500).json({
      message: "Error fetching all teachers",
    });
  }
};

/**
 * @name getTeacherByIdController
 * @access private
 * @description Get the teacher by ID
 */
const getTeacherByIdController = async (req, res) => {
  try {
    // GETTING TEACHER ID FROM PARAM
    const { teacherId } = req.params;
    if (!teacherId) {
      return res.status(400).json({
        message: "Teacher id not provided",
      });
    }

    //GETTING TEACHER WITH ID
    const reqTeacher = await teacherModel.findOne({
      teacherID: teacherId,
    });
    if (!reqTeacher) {
      return res.status(404).json({
        message: "No teacher found with this id`",
      });
    }

    // RETURNING WHEN TEACHER FOUND SUCCESSFULLY
    return res.status(200).json({
      message: "Teacher found successfully",
      data: {
        reqTeacher,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURN WHEN ERROR OCCUR WHILE GETTING TEACHER WITH ID
    return res.status(500).json({
      message: "Error finding teacher",
    });
  }
};

/**
 * @name updateTeacherController
 * @access private
 * @description Admin update teacher's details
 */
const updateTeacherController = async (req, res) => {
  try {
    // GETTING TEACHER ID FRO PARAMS
    const { teacherId } = req.params;
    if (!teacherId) {
      return res.status(400).json({
        message: "Teacher id not found",
      });
    }

    // DESTRUCTRING
    const { newName, newSubjects } = req.body;
    if (!newName || !newSubjects) {
      return res.status(400).json({
        message: "name and subjects are required to update teacher details",
      });
    }

    // FINDING AND UPDATING TEACHER BASED ON ID
    const updatedTeacher = await teacherModel.findOneAndUpdate(
      { teacherID: teacherId },
      { name: newName, subjects: newSubjects },
      { returnDocument: "after", runValidators: true },
    );

    if (!updatedTeacher) {
      return res.status(404).json({
        message: "Teacher not found with this ID",
      });
    }

    // RETURNING AFTER SUCCESSFULL UPDATE
    return res.status(200).json({
      message: "Teacher updated successfully",
      data: {
        updatedTeacher,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ANY ERROR OCCUR WHILE UPDATING TEACHER
    return res.status(500).json({
      message: "Error updating teacher",
    });
  }
};

/**
 * @name deleteTeacherController
 * @access private
 * @description Admin deletes a teacher
 */
const deleteTeacherController = async (req, res) => {
  try {
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR WHILE DELETING TEACHER
    return res.status(500).json({
      message: "Error deleting teacher",
    });
  }
};

export {
  registerTeacherController,
  getAllTeachersController,
  getTeacherByIdController,
  updateTeacherController,
};
