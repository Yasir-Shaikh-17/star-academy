import userModel from "../models/user.model.js";
import studentModel from "../models/student.model.js";
import parentModel from "../models/parent.model.js";
import sessionModel from "../models/session.model.js";
import adminModel from "../models/admin.model.js";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import generateID from "../utils/generateID.js";
import getNextSequence from "../utils/getNextSequence.js";

// const registerAdmin = async (req, res) => {
//   const { name, phone, email, password, role } = req.body;

//   const passwordHash = await bcryptjs.hash(password, 10);

//   const user = await userModel.create({
//     name,
//     phone,
//     email,
//     password: passwordHash,
//     role,
//   });

//   const admin = await adminModel.create({
//     user: user._id,
//   });

//   return res.status(200).json({
//     message: "Admin registered successfully",
//     user: {
//       name: user.name,
//       phone: user.phone,
//       email: user.email,
//       role: user.role,
//     },
//   });
// };

/**
 * @name loginTeacherController
 * @access protected
 * @description Teachers and admin can login using emailand password
 */
const loginTeacherController = async (req, res) => {
  try {
    // DESTRUCTURING EMAIL AND PASSWORD FROM REQUEST
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required",
      });
    }

    // FINDING USER BASED ON EMAIL
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    // VALIDATING PASSWORD
    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: "Invalid credentials",
      });
    }

    // CREATING SESSION FIRST
    const session = await sessionModel.create({
      userId: user._id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    // GENERATING REFRESH TOKEN WITH USER ID AND SESSION ID
    const refreshToken = jwt.sign(
      {
        id: user._id,
        sessionId: session._id,
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" },
    );

    // HASHING REFRESH TOKEN
    const refreshTokenHash = await bcryptjs.hash(refreshToken, 10);

    // UPDATING SESSION WIH REFRESH TOKEN HASH
    session.refreshTokenHash = refreshTokenHash;
    await session.save();

    // GENERATING ACCESS TOKEN WITH USER ID, ROLE AND SESSION ID
    const accessToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
        sessionId: session._id,
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" },
    );

    // SETTING REFRESH TOKEN IN COOKIES
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // RETURNING SUCCESSFULL LOGIN WITH ACCESS TOKEN
    return res.status(200).json({
      message: "User logged in successfully",
      user: {
        user: user.name,
        email: user.email,
        role: user.role,
      },
      accessToken,
    });
  } catch (error) {
    console.log("Login error:", error.message);

    return res.status(500).json({
      message: "Error logging in user",
    });
  }
};

/**
 * @name registerStudentController
 * @access protected
 * @description Admin can register a student using student details
 */
const registerStudentController = async (req, res) => {
  // DESTRUCTURING
  const {
    studentName,
    classEnrolled,
    section,
    studentPhone,
    studentPassword,
    parentName,
    parentPhone,
    parentPassword,
  } = req.body;

  // RETURNING IF ESSENTIAL REQUIREMENTS ARE NT FILLED
  if (
    !studentName ||
    !classEnrolled ||
    !section ||
    !studentPassword ||
    !parentName ||
    !parentPassword
  ) {
    return res.status(400).json({
      message: "Please fill all the required fields",
    });
  }

  // STARTING A NEW SESSION
  const session = await mongoose.startSession();
  try {
    // STARTING TRANSECTION
    session.startTransaction();

    // GENERATING STUDENT SEQUENCE AND ROLL NUMBER
    const studentSequence = await getNextSequence("student", session);
    const rollNo = generateID("student", studentSequence);

    // GENERATING PARENT SEQUENCE AND PARENT ID
    const parentSequence = await getNextSequence("parent", session);
    const parentID = generateID("parent", parentSequence);

    // HASHING STUDENT AND PARENT PASSWORD
    const studentPasswordHash = await bcryptjs.hash(studentPassword, 10);
    const parentPasswordHash = await bcryptjs.hash(parentPassword, 10);

    // CREATING PARENT USER
    const [parentUser] = await userModel.create(
      [
        {
          loginID: parentID,
          password: parentPasswordHash,
          role: "parent",
        },
      ],
      { session },
    );

    // CREATING STUDENT USER
    const [studentUser] = await userModel.create(
      [
        {
          loginID: rollNo,
          password: studentPasswordHash,
          role: "student",
        },
      ],
      { session },
    );

    // CREATING PARENT PROFILE
    const [parent] = await parentModel.create(
      [
        {
          user: parentUser._id,
          parentName,
          parentID,
        },
      ],
      { session },
    );

    // CREATING STUDENT PROFILE
    const [student] = await studentModel.create(
      [
        {
          user: studentUser._id,
          studentName,
          rollNo,
          classEnrolled,
          section,
          parent: parent._id,
        },
      ],
      { session },
    );

    // COMMITING SUCCESSFULL TRANSECTION
    await session.commitTransaction();

    // RETURNING SUCCESSFULL STUDENT REGISTERATION WITH STUDENT AND PARENT DETAILS
    return res.status(201).json({
      message: "Student Registered Successfully",
      student: {
        name: student.studentName,
        rollNo: student.rollNo,
        class: student.classEnrolled,
        section: student.section,
      },

      parent: {
        name: parent.parentName,
        ID: parent.parentID,
      },
    });
  } catch (error) {
    // ROLLING BACK TRANSACTION IF ANYTHING GOES WRONG
    await session.abortTransaction();

    console.log("Student registration failed",error);
    return res.status(500).json({
      message: "Student registration failed",
    });

  } finally {
    // FINALLY ENDING SESSION EITHER THE TRANSACTION WAS SUCCESSFULL OR NOT
    await session.endSession();
  }
};

/**
 * @name refreshTokenController
 * @access protected
 * @description Refresh Access and Refresh Tokens when Access token expires
 */
const refreshTokenController = async (req, res) => {
  try {
    // GETTING REFRESH TOKEN FROM COOKIES
    const oldRefreshToken = req.cookies.refreshToken;
    if (!oldRefreshToken) {
      return res.status(401).json({
        message: "Refresh token not found",
      });
    }

    // DECODING DETAILS USING REFRESH TOKEN
    const decoded = jwt.verify(
      oldRefreshToken,
      process.env.REFRESH_TOKEN_SECRET,
    );

    // LOOKING FOR SESSION WITH THIS REFRESH TOKEN
    const session = await sessionModel.findOne({
      _id: decoded.sessionId,
      userId: decoded.id,
    });
    if (!session) {
      return res.status(401).json({
        message: "Session not found",
      });
    }

    // VALIDATING SESSION REFRESH TOKEN WITH REFRESH TOKEN COMING IN REQUEST 
    const isValid = await bcryptjs.compare(
      oldRefreshToken,
      session.refreshTokenHash,
    );
    if (!isValid) {
      return res.status(401).json({
        message: "Invalid refresh token",
      });
    }

    // FINDING USER BASED DECODED ID
    const user = await userModel.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        message: "User not found",
      });
    }

    // GENERATING NEW REFRESH TOKEN
    const newRefreshToken = jwt.sign(
      {
        id: decoded.id,
        sessionId: decoded.sessionId,
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" },
    );

    // HASHING NEW REFRESH TOKEN
    const newRefreshTokenHash = await bcryptjs.hash(newRefreshToken, 10);

    // SAVING SESSION WITH NEW REFRESH TOKEN HASH
    session.refreshTokenHash = newRefreshTokenHash;
    await session.save();

    // GENERATING NEW ACCESS TOKEN
    const newAccessToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
        sessionId: session._id,
      },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "15m" },
    );

    // SAVING NEW REFRESH TOKEN IN COOKIE 
    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // RETURNING NEW ACCESS TOKEN IN RESPONSE
    return res.status(200).json({
      message: "Access token refreshed successfully",
      accessToken: newAccessToken,
    });

  } catch (error) {
    console.log("Refresh error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired refresh token",
    });
  }
};

export {
  registerStudentController,
  loginTeacherController,
  refreshTokenController,
};
