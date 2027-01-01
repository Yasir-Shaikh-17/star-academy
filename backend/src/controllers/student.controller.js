import mongoose from "mongoose";
import studentModel from "../models/student.model.js";
import classModel from "../models/class.model.js";
import parentModel from "../models/parent.model.js";
import validatePakistaniId from "../utils/validatePakistaniID.js";
import generateID from "../utils/generateID.js";
import getNextSequence from "../utils/getNextSequence.js";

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
      return res.status(400).json({
        message: "Invalid class details",
      });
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
          isActive: studentProfile.isActive,
        },
        parent: {
          name: parent.parentName,
          parentID: parent.parentID,
          isActive: parent.isActive,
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
 * @name getAllStudentsController
 * @access private
 * @description Get all students from student collection
 */
const getAllStudentsController = async (req, res) => {
  try {
    // GETTING ALL STUDENTS FROM STUDENTS MODEL
    const students = await studentModel
      .find({})
      .select("studentName studentID studentPhone -_id")
      .populate({
        path: "classSection",
        select: "className section academicYear -_id",
      })
      .populate({
        path: "parent",
        select: "parentName parentID parentPhone -_id",
      });

    // RETURNING RESPONSE IF ALL STUDENTS FETCHED SUCCESSFULLY
    return res.status(200).json({
      message: "All students fetched successfully",
      data: {
        students,
      },
    });
  } catch (error) {
    console.log("Error getting all students: ", error);

    return res.status(500).json({
      message: "Error getting all students",
    });
  }
};

/**
 * @name getStudentByIdController
 * @access private
 * @description Get indivisual student details using id
 */
const getStudentByIdController = async (req, res) => {
  try {
    // DESTRUCTURING
    const { studentID } = req.params;
    if (!studentID) {
      return res.status(400).json({
        message: "Please provide an ID",
      });
    }

    // FINDING STUDENT BASED ON ID FROM STUDENT MODEL
    const student = await studentModel
      .findOne({ studentID })
      .select("studentName studentID studentPhone -_id")
      .populate({
        path: "classSection",
        select: "className section academicYear -_id",
      })
      .populate({
        path: "parent",
        select: "parentName parentID parentPhone -_id",
      });

    // RETURNING IF NO STUDENT FOUND
    if (!student) {
      return res.status(404).json({
        message: "No student found by id",
      });
    }

    // RETURNING IF STUDENT FOUND SUCCESSFULLY
    return res.status(200).json({
      message: "Student fetched successfully",
      data: {
        student,
      },
    });
  } catch (error) {
    console.log("Error getting student by id: ", error);
    return res.status(500).json({
      message: "Error getting student by id",
    });
  }
};

/**
 * @name updateStudentController
 * @access private
 * @description Update Details of a student
 */
const updateStudentDetailController = async (req, res) => {
  try {
    // GETTING STUDENT ID FROM PARAMS
    const { studentID } = req.params;
    if (!studentID) {
      return res.status(400).json({
        message: "No student ID found",
      });
    }

    const {
      newStudentName,
      newbFormNumber,
      newStudentPhone,
      newClassName,
      newSection,
      newAcademicYear,
      newParentID,
    } = req.body;
    if (
      !newStudentName &&
      !newbFormNumber &&
      !newStudentPhone &&
      !newClassName &&
      !newSection &&
      !newAcademicYear &&
      !newParentID
    ) {
      return res.status(400).json({
        message: "Provide atleast one thing to update",
      });
    }

    // GETTING STUDENT USING STUDENT ID
    const student = await studentModel.findOne({ studentID });
    if (!student) {
      return res.status(404).json({
        message: "No student found with this ID",
      });
    }

    // GETTING CLASS
    const newCLass = await classModel.findOne({
      className: newClassName,
      section: newSection,
      academicYear: newAcademicYear,
    });
    if (!newCLass) {
      return res.status(404).json({
        messgae: "No class found",
      });
    }

    // GETTING PARENT USING PARENT ID
    const newParent = await parentModel.findOne({ parentID: newParentID });
    if (!newParent) {
      return res.status(404).json({
        message: "No parent found",
      });
    }

    // UPDATING STUDENT NAME
    if (newStudentName !== undefined) {
      student.studentName = newStudentName;
    }

    // UPDATING B-FORM-NUMBER
    if (newbFormNumber !== undefined) {
      student.bFormNumber = newbFormNumber;
    }

    // UPDATING PHONE
    if (newStudentPhone !== undefined) {
      student.studentPhone = newStudentPhone;
    }

    // UPDATING CLASS
    if (newCLass !== undefined) {
      student.classSection = newCLass._id;
    }

    // UPDATING PARENT
    if (newParentID !== undefined) {
      student.parent = newParent._id;
    }

    // SAVING STUDENT DETAILS
    await student.save();

    // RETURNING AFETR SUCCESSFULLY UPDATING STUDENT DETAILS
    return res.status(200).json({
      message: "Student details updated successfully",
      data: {
        student,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR
    return res.status(500).json({
      message: "Error updating student",
    });
  }
};

/**
 * @name deleteStudentController
 * @access private
 * @description Deactivate student based on student ID
 */
const deleteStudentController = async (req, res) => {
  try {
    // GETTING STUDENT ID FROM PARAMS
    const { studentID } = req.params;
    if (!studentID) {
      return res.status(400).json({
        message: "StudentID not provided",
      });
    }

    // UPDATING STUDENT STATUS ISACTIVE ===> FALSE
    const student = await studentModel.findOneAndUpdate(
      { studentID, isActive: true },
      { isActive: false },
      { returnDocument: "after" },
    );
    if (!student) {
      const existingStudent = await studentModel.findOne({ studentID });

      if (!existingStudent) {
        return res.status(404).json({
          message: "No student found",
        });
      }

      return res.status(400).json({
        message: "Student is already deactivated",
      });
    }

    // RETURNING AFTER SUCCESSFUL OPERATION
    return res.status(200).json({
      message: "Student deactivated successfully",
      student,
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF DEACTIVATING FAILS
    return res.status(500).json({
      message: "Error deleting student",
    });
  }
};

/**
 * @name getStudentsByClassControllers
 * @access private
 * @description Get all students using class details from query
 */
const getStudentsByClassControllers = async (req, res) => {
  try {
    // DESTRUCTRING FROM QUERY
    const { className, section, academicYear } = req.query;
    if (!className || !section || !academicYear) {
      return res.status(400).json({
        messgae: "Class name, section and academic year is required",
      });
    }

    const reqClass = await classModel.findOne({
      className: className,
      section: section,
      academicYear: academicYear,
    });
    if (!reqClass) {
      return res.status(404).json({
        message: "No such class found",
      });
    }

    const students = await studentModel.find({
      classSection: reqClass._id,
      isActive: true,
    });
    console.log(students)
    if (!students) {
      return res.status(404).json({
        message: "No students found by class",
      });
    }

    return res.status(200).json({
      message: "Students fetched successfully by class",
      data: {
        students,
      },
    });
  } catch (error) {
    console.log("Error");

    return res.status(500).json({
      message: "Error fetching students",
    });
  }
};

/**
 * @name searchStudentsController
 * @access private
 * @description Search specific students based on name, studentID or bFormNumber
 */
const searchStudentsController = async (req, res) => {
  try {
    // DESTRUCTRING
    const { studentName, studentID, bFormNumber } = req.query;
    if (!studentName && !studentID && !bFormNumber) {
      return res.status(400).json({
        message: "Please provide student name, student ID or B-Form-Number",
      });
    }

    const searchConditions = [];

    if (studentName) {
      searchConditions.push({
        studentName: { $regex: studentName, $options: "i" },
      });
    }

    if (studentID) {
      searchConditions.push({ studentID });
    }

    if (bFormNumber) {
      searchConditions.push({ bFormNumber });
    }

    const students = await studentModel
      .find({ $or: searchConditions, isActive: true })
      .populate("classSection parent");
    if (students.length === 0) {
      return res.status(404).json({
        message: "No students found",
      });
    }

    return res.status(200).json({
      message: "students found successfully",
      students,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Error searching students",
    });
  }
};

/**
 * @name getStudentStatisticsController
 * @access private
 * @description Give student statistics
 */
const getStudentStatisticsController = async (req, res) => {
  try {
    // TOTAL STUDENTS IN ACADEMY (ACTIVE + INACTIVE)
    const totalStudents = await studentModel.countDocuments({});

    // TOTAL ACTIVE STUDENTS IN ACADEMY
    const totalActiveStudents = await studentModel.countDocuments({
      isActive: true,
    });

    // TOTAL INACTIVE STUDENTS IN ACADEMY
    const totalInactiveStudents = await studentModel.countDocuments({
      isActive: false,
    });

    // TOTAL CLASS 9 STUDENTS
    const classNine = await classModel.find({ className: "9" });
    const classNineStudents = await studentModel.countDocuments({
      classSection: {
        $in: classNine.map((item) => item._id),
      },
    });

    // TOTAL CLASS 10 STUDENTS
    const classTen = await classModel.find({ className: "10" });
    const classTenStudents = await studentModel.countDocuments({
      classSection: {
        $in: classTen.map((item) => item._id),
      },
    });

    // TOTAL STUDENTS OF CLASS 9(A)
    const classNineA = await classModel.findOne({
      className: "9",
      section: "A",
    });
    const classNineAstudents = await studentModel.countDocuments({
      classSection: classNineA._id,
    });

    // TOTAL STUDENTS OF CLASS 9(B)
    const classNineB = await classModel.findOne({
      className: "9",
      section: "B",
    });
    const classNineBstudents = await studentModel.countDocuments({
      classSection: classNineB._id,
    });

    // TOTAL STUDENTS OF CLASS 10(A)
    const classTenA = await classModel.findOne({
      className: "10",
      section: "A",
    });
    const classTenAstudents = await studentModel.countDocuments({
      classSection: classTenA._id,
    });

    // TOTAL STUDENTS OF CLASS 10(B)
    const classTenB = await classModel.findOne({
      className: "10",
      section: "B",
    });
    const classTenBstudents = await studentModel.countDocuments({
      classSection: classTenB._id,
    });

    return res.status(200).json({
      message: "Students stats fetched successfully",
      data: {
        totalStudents,
        totalActiveStudents,
        totalInactiveStudents,
        classWise: {
          class9: classNineStudents,
          class10: classTenStudents,
          class9A: classNineAstudents,
          class9B: classNineBstudents,
          class10A: classTenAstudents,
          class10B: classTenBstudents,
        },
      },
    });

    console.log(totalStudents);
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      message: "Error fetching student statistics",
    });
  }
};

export {
  registerStudentController,
  getAllStudentsController,
  getStudentByIdController,
  updateStudentDetailController,
  deleteStudentController,
  getStudentsByClassControllers,
  searchStudentsController,
  getStudentStatisticsController,
};
