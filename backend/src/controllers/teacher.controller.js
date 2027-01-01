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

export { registerTeacherController };
