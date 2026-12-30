// IMPORTS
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
import teacherModel from "../models/teacher.model.js";
import validateEmail from "../utils/validateEmail.js";
import validatePakistaniId from "../utils/validatePakistaniID.js";
import classModel from "../models/class.model.js";

// const registerAdmin = async (req, res) => {
//   let { name, email, password } = req.body;

//   email = email?.trim().toLowerCase();

//   if (!validateEmail(email)) {
//     return res.status(400).json({
//       message: "Please provide a valid email address",
//     });
//   }

//   const passwordHash = await bcryptjs.hash(password, 10);

//   const user = await userModel.create({
//     email,
//     password: passwordHash,
//     role: "admin",
//   });

//   const admin = await adminModel.create({
//     user: user._id,
//     name,
//   });

//   return res.status(200).json({
//     message: "Admin registered successfully",
//     user: {
//       email: user.email,
//       role: user.role,
//       mustChangePassword: user.mustChangePassword,
//     },
//   });
// };

// ============= REGISTERATION CONTROLLERS =================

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
    academicYear,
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
    !academicYear ||
    !studentPassword ||
    !parentName ||
    !parentCnic
  ) {
    return res.status(400).json({
      message: "Please fill all the required fields",
    });
  }

  // VALIDATING B-FORM NUMBER
  if (!validatePakistaniId(bFormNumber)) {
    return res.status(400).json({
      message: "Please provide a valid B-Form number",
    });
  }

  // VALIDATING CNIC NUMBER
  if (!validatePakistaniId(parentCnic)) {
    return res.status(400).json({
      message: "Please provide a valid CNIC number",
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

    let classSection = await classModel
      .findOne({
        className: classEnrolled,
        section,
        academicYear,
      })
      .session(session);

    if (!classSection) {
      [classSection] = await classModel.create(
        [
          {
            className: classEnrolled,
            section,
            academicYear,
          },
        ],
        { session },
      );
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
          classSection: classSection._id,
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
      data: {
        student: {
          name: studentProfile.studentName,
          studentID: studentProfile.studentID,
        },
        parent: {
          name: parent.parentName,
          parentID: parent.parentID,
        },
        class: {
          className: classSection.className,
          section: classSection.section,
          academicYear: classSection.academicYear,
        },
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

      return res.status(400).json({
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

    return res.status(400).json({
      message: "Error registering teacher",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ============= LOGIN CONTROLLERS =================

/**
 * @name loginTeacherController
 * @access protected
 * @description Teachers and admins can log in using email and password
 */
const loginFacultyController = async (req, res) => {
  try {
    // DESTRUCTURING EMAIL AND PASSWORD FROM REQUEST
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required",
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        message: "Invalid email",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // FINDING USER BASED ON EMAIL
    const user = await userModel.findOne({
      email: normalizedEmail,
      role: { $in: ["teacher", "admin"] },
    });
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
      data: {
        user: {
          userID: user._id,
          email: user.email,
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        },
        accessToken,
      },
    });
  } catch (error) {
    console.log("Login error:", error.message);

    return res.status(500).json({
      message: "Error logging in user",
    });
  }
};

/**
 * @name loginStudentOrParentController
 * @access private
 * @description Log in students and parents using ID and password
 */
const loginStudentOrParentController = async (req, res) => {
  try {
    // DESTRUCTURING
    const { ID, password } = req.body;
    if (!ID || !password) {
      return res.status(400).json({
        message: "Enter both ID and password",
      });
    }

    // FINDING USER BASED ON LOGIN ID
    const user = await userModel.findOne({
      loginID: ID,
      role: { $in: ["student", "parent"] },
    });
    if (!user) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    // VALIDATING PASSWORD
    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    // CREATING NEW SESSION
    const session = await sessionModel.create({
      userID: user._id,
      ip: req.ip,
      userAgent: req.headers["user-agent"],
    });

    // GENERATING REFRESH TOKEN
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
      data: {
        user: {
          role: user.role,
          mustChangePassword: user.mustChangePassword,
        },
        accessToken,
      },
    });
  } catch (error) {
    console.log("Login student parent controller error: ", error);
    return res.status(400).json({
      message: "Error logging in",
    });
  }
};

// ============= LOGOUT CONTROLERS ==================

/**
 * @name logoutController
 * @access private
 * @description Logout user from current session
 */
const logoutController = async (req, res) => {
  try {
    // GETTING SESSION ID FROM AUTHENTICATED USER
    const sessionID = req.user.sessionID;

    // REVOKING CURRENT SESSION
    const session = await sessionModel.findOneAndUpdate(
      {
        _id: sessionID,
        userID: req.user.id,
        revoked: false,
      },
      {
        $set: { revoked: true },
      },
    );

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Session not found or already revoked",
      });
    }

    // CLEARING REFRESH TOKEN COOKIE
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    return res.status(200).json({
      message: "Logged out successfully",
    });
  } catch (error) {
    console.log("Logout Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error logging out",
    });
  }
};

/**
 * @name logoutAllController
 * @access private
 * @description Logout specific user from all devices
 */
const logoutAllController = async (req, res) => {
  try {
    // REVOKING ALL ACTIVE SESSIONS OF THE USER
    await sessionModel.updateMany(
      {
        userID: req.user.id,
        revoked: false,
      },
      {
        $set: { revoked: true },
      },
    );

    // CLEARING REFRESH TOKEN COOKIE
    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
    });

    return res.status(200).json({
      message: "Logged out from all devices successfully",
    });
  } catch (error) {
    console.log("Logout All Controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error logging out from all devices",
    });
  }
};

// ============ REFRESH TOKEN CONTROLLER =============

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
      revoked: false,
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
      data: {
        accessToken: newAccessToken,
      },
    });
  } catch (error) {
    console.log("Refresh error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired refresh token",
    });
  }
};

// =========== GET ME CONTROLLER =====================

/**
 * @name getMeController
 * @access private
 * @description Get details of currently logged in user
 */
const getMeController = async (req, res) => {
  try {
    // FINDING USER BASED ON USER ID
    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No user found with this ID",
      });
    }

    // SETTING PROFILE INITIALLY AS NULL
    let profile = null;

    // FETCHING PROFILE BASED ON USER ROLE
    if (user.role === "student") {
      profile = await studentModel.findOne({ user: user._id });

      // RETURING STUDENT DETAILS
      return res.status(200).json({
        message: "User fetched successfully",
        data: {
          user: {
            role: user.role,
          },
          profile: {
            name: profile.studentName,
            id: profile.studentID,
            bFormNumber: profile.bFormNumber,
          },
        },
      });
    } else if (user.role === "parent") {
      profile = await parentModel.findOne({ user: user._id });

      // RETURING PARENT DETAILS
      return res.status(200).json({
        message: "User fetched successfully",
        data: {
          user: {
            role: user.role,
          },
          profile: {
            name: profile.parentName,
            parentID: profile.parentID,
            cnic: profile.parentCnic,
          },
        },
      });
    } else if (user.role === "teacher") {
      profile = await teacherModel.findOne({ user: user._id });

      // RETURING TEACHER DETAILS
      return res.status(200).json({
        message: "User fetched successfully",
        data: {
          user: {
            role: user.role,
            email: user.email,
          },
          profile: {
            name: profile.name,
            id: profile.teacherID,
            subjects: profile.subjects,
          },
        },
      });
    } else if (user.role === "admin") {
      profile = await adminModel.findOne({ user: user._id });

      // RETURNING ADMIN DETAILS
      return res.status(200).json({
        message: "User fetched successfully",
        data: {
          user: {
            role: user.role,
          },
          profile: {
            name: profile.name,
          },
        },
      });
    } else if (!profile) {
      // RETURNING IF NO USER FOUND
      return res.status(404).json({
        success: false,
        message: "User profile not found",
      });
    }
  } catch (error) {
    console.log("Get me controller Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error getting user details",
    });
  }
};

export {
  registerStudentController,
  loginFacultyController,
  refreshTokenController,
  getMeController,
  loginStudentOrParentController,
  logoutController,
  logoutAllController,
  registerTeacherController,
  // registerAdmin,
};
