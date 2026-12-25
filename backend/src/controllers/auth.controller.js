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
 * @description Teachers and admins can log in using email and password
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
      userID: user._id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    // GENERATING REFRESH TOKEN WITH USER ID AND SESSION ID
    const refreshToken = jwt.sign(
      {
        id: user._id,
        sessionID: session._id,
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" },
    );

    // HASHING REFRESH TOKEN
    const refreshTokenHash = await bcryptjs.hash(refreshToken, 10);

    // UPDATING SESSION WITH REFRESH TOKEN HASH
    session.refreshTokenHash = refreshTokenHash;
    await session.save();

    // GENERATING ACCESS TOKEN WITH USER ID, ROLE AND SESSION ID
    const accessToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
        sessionID: session._id,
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

    // RETURNING SUCCESSFUL LOGIN WITH ACCESS TOKEN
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
    bFormNumber,
    classEnrolled,
    section,
    studentPhone,
    studentPassword,
    parentName,
    parentCnic,
    parentPhone,
    parentPassword,
  } = req.body;

  // RETURNING IF ESSENTIAL REQUIREMENTS ARE NOT FILLED
  if (
    !studentName ||
    !bFormNumber ||
    !classEnrolled ||
    !section ||
    !studentPassword ||
    !parentName ||
    !parentCnic
  ) {
    return res.status(400).json({
      message: "Please fill all the required fields",
    });
  }

  // STARTING A NEW SESSION
  let session;

  try {
    session = await mongoose.startSession();

    // STARTING TRANSACTION
    session.startTransaction();

    // CHECKING WHETHER STUDENT ALREADY EXISTS USING B-FORM NUMBER
    const studentAlreadyExists = await studentModel
      .findOne({ bFormNumber })
      .session(session);

    // RETURNING IF STUDENT ALREADY EXISTS
    if (studentAlreadyExists) {
      console.log("Student Already exists registerStudentController");
      await session.abortTransaction();
      return res.status(409).json({
        message: "Student already exists",
      });
    }

    // CHECKING IF PARENT ALREADY EXISTS
    const existingParent = await parentModel
      .findOne({ parentCnic })
      .session(session);

    let parent;
    if (existingParent) {
      // ASSIGNING EXISTING PARENT TO PARENT VARIABLE
      parent = existingParent;
    } else {
      // IF PARENT DOES NOT EXIST
      // CHECKING WHETHER PARENT PASSWORD IS PROVIDED
      if (!parentPassword) {
        await session.abortTransaction();
        return res.status(400).json({
          message: "Parent password is required",
        });
      }

      // GENERATING PARENT SEQUENCE, PARENT ID AND HASHING PARENT PASSWORD
      const parentSequence = await getNextSequence("parent", session);
      const parentID = generateID("parent", parentSequence);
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

      // CREATING NEW PARENT PROFILE
      const [newParentProfile] = await parentModel.create(
        [
          {
            user: parentUser._id,
            parentName,
            parentCnic,
            parentID,
            parentPhone,
          },
        ],
        { session },
      );

      // ASSIGNING NEW PARENT PROFILE TO PARENT VARIABLE
      parent = newParentProfile;
    }

    // GENERATING STUDENT SEQUENCE, ROLL NUMBER AND HASHING STUDENT PASSWORD
    const studentSequence = await getNextSequence("student", session);
    const studentID = generateID("student", studentSequence);
    const studentPasswordHash = await bcryptjs.hash(studentPassword, 10);

    // CREATING STUDENT USER
    const [studentUser] = await userModel.create(
      [
        {
          loginID: studentID,
          password: studentPasswordHash,
          role: "student",
        },
      ],
      { session },
    );

    // CREATING STUDENT PROFILE
    const [studentProfile] = await studentModel.create(
      [
        {
          user: studentUser._id,
          studentName,
          bFormNumber,
          studentID,
          classEnrolled,
          section,
          studentPhone,
          parent: parent._id,
        },
      ],
      { session },
    );

    // COMMITTING SUCCESSFUL TRANSACTION
    await session.commitTransaction();

    // RETURNING 	SUCCESSFUL STUDENT REGISTRATION WITH STUDENT AND PARENT DETAILS
    return res.status(201).json({
      message: "Student registered successfully",
      studentProfile: {
        name: studentProfile.studentName,
        studentID: studentProfile.studentID,
        class: studentProfile.classEnrolled,
        section: studentProfile.section,
      },

      parentProfile: {
        name: parent.parentName,
        ID: parent.parentID,
      },
    });
  } catch (error) {
    if (session?.inTransaction()) {
      await session.abortTransaction();
    }

    console.log("Student registration failed", error);

    return res.status(500).json({
      message: "Student registration failed",
    });
  } finally {
    // ENDING SESSION REGARDLESS OF TRANSACTION OUTCOME
    if (session) {
      await session.endSession();
    }
  }
};

/**
 * @name loginStudentOrParentController
 * @access private
 * @description Log in students and parents using ID and password
 */
const loginStudentOrParentController = async (req, res) => {
  try {
    const { ID, password } = req.body;
    if (!ID || !password) {
      return res.status(400).json({
        message: "Enter both ID and password",
      });
    }

    const user = await userModel.findOne({ loginID: ID });
    if (!user) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    const session = await sessionModel.create({
      userID: user._id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    const refreshToken = jwt.sign(
      {
        id: user._id,
        sessionID: session._id,
      },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" },
    );

    // HASHING REFRESH TOKEN
    const refreshTokenHash = await bcryptjs.hash(refreshToken, 10);

    // UPDATING SESSION WITH REFRESH TOKEN HASH
    session.refreshTokenHash = refreshTokenHash;
    await session.save();

    // GENERATING ACCESS TOKEN WITH USER ID, ROLE AND SESSION ID
    const accessToken = jwt.sign(
      {
        id: user._id,
        role: user.role,
        sessionID: session._id,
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

    // RETURNING SUCCESSFUL LOGIN WITH ACCESS TOKEN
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
    console.log("Login student parent controller error: ", error);
    return res.status(400).json({
      message: "Error logging in",
    });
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
      _id: decoded.sessionID,
      userID: decoded.id,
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
        sessionID: decoded.sessionID,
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
        sessionID: session._id,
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

/**
 * @name getMeController
 * @access private
 * @description Get details of currently logged in user
 */
const getMeController = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) {
      console.log("Error in getting user with id in getMeController");
      return res.status(400).json({
        message: "No user found with this ID",
      });
    }
  } catch (error) {
    console.log("Get me controller Error: ", error);
    return res.status(400).json({
      message: "Error Getting details of user",
    });
  }
};

export {
  registerStudentController,
  loginTeacherController,
  refreshTokenController,
  getMeController,
};
