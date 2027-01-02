import classModel from "../models/class.model.js";
import studentModel from "../models/student.model.js";

/**
 * @name createClassController
 * @access private
 * @description Admin create class that are offered in academy
 */
const createClassController = async (req, res) => {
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

/**
 * @name getAllClassesController
 * @access public
 * @description Access all the classes that are offered in academy
 */
const getAllClassesController = async (req, res) => {
  try {
    // FETCHING ALL CLASSES
    const allClasses = await classModel.find({});

    // RETURNING IF NO CLASS FOUND
    if (allClasses.length === 0) {
      return res.status(404).json({
        message: "No class found",
      });
    }

    // RETURNING IF CLASSES FOUND SUCCESSFULLY
    return res.status(200).json({
      message: "Classes fetched successfully",
      data: {
        allClasses,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR WHILE FETCHING CLASSES
    return res.status(500).json({
      message: "Error fetching classes",
    });
  }
};

/**
 * @name getClassByIdController
 * @access public
 * @description Get class by controller
 */
const getClassByIdController = async (req, res) => {
  try {
    // DESTRUCTRING
    const { classSectionId } = req.params;
    if (!classSectionId) {
      return res.status(400).json({
        message: "CLass ID is not provided",
      });
    }

    // FINDING CLASS BASES ON MONGO DB ID
    const classDetail = await classModel.findById(classSectionId);

    // RETURNING IF NO CLASS FOUND
    if (!classDetail) {
      return res.status(404).json({
        message: "No class found",
      });
    }

    // RETURNING IF CLASS FOUND SUCCESSFULLY
    return res.status(200).json({
      message: "class details fetched successfully",
      data: {
        classDetail,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR FETCHING CLASSES
    return res.status(500).json({
      message: "Error finding class by class id",
    });
  }
};

/**
 * @name updateClassController
 * @access private
 * @description Admin can update class details
 */
const updateClassController = async (req, res) => {
  try {
    // GETTING CLASS ID FROM PARAMS
    const { classSectionId } = req.params;
    if (!classSectionId) {
      return res.status(400).json({
        message: "Class ID not provided",
      });
    }

    // FINDING REQUIRED CLASS USING ID
    const reqClass = await classModel.findById(classSectionId);
    if (!reqClass) {
      return res.status(404).json({
        message: "No class found with this id",
      });
    }

    // DESTRUCTRING NEW CLASS NAME, SECTION AND ACADEMIC YEAR
    const { newClassName, newSection, newAcademicYear } = req.body;
    if (!newClassName || !newSection || !newAcademicYear) {
      return res.status(400).json({
        message: "class name, section and academic year is required",
      });
    }

    // UPDATING CLASS DETAILS
    const updatedClass = await classModel.findByIdAndUpdate(
      reqClass._id,
      {
        className: newClassName,
        section: newSection,
        academicYear: newAcademicYear,
      },
      { returnDocument: "after", runValidators: true },
    );

    // RETURNING AFTER SUCCESSFULL UPDATE
    return res.status(200).json({
      message: "Class updated successfully",
      data: {
        updatedClass,
      },
    });
  } catch (error) {
    console.log(error);

    // RETURNING IF ERROR OCCUR WHILE UPDATING CLASS
    return res.status(500).json({
      message: "Error updating class",
    });
  }
};

/**
 * @name deleteClassController
 * @access private
 * @description Delete a class if no student is assigned to it
 */
const deleteClassController = async (req, res) => {
  try {
    const { classSectionId } = req.params;
    if (!classSectionId) {
      return res.status(400).json({
        message: "Class id is required",
      });
    }

    const studentExist = await studentModel.exists({
      classSection: classSectionId,
    });
    if (studentExist) {
      return res.status(409).json({
        message: "Cannot delete class as student exist in this class",
      });
    }

    const deletedClass = await classModel.findByIdAndDelete(classSectionId);
    if (!deletedClass) {
      return res.status(400).json({
        message: "Class is not found with this ID",
      });
    }

    return res.status(200).json({
      message: "Class deleted successfully",
      data: {
        deletedClass,
      },
    });
  } catch (error) {
    console.log(error);

    return res.status(400).json({
      message: "Error deleting class",
    });
  }
};

export {
  createClassController,
  getAllClassesController,
  getClassByIdController,
  updateClassController,
  deleteClassController,
};

// 1. Class & Section Management Next

//    Manage academic classes and sections.

//    Controllers:
//    - createClassController         done
//    - getAllClassesController       done
//    - getClassByIdController        done
//    - updateClassController         done
//    - deleteClassController
// 2. Teacher Management

//    Manage teachers and their assigned classes/subjects.

//    Controllers:
//    - registerTeacherController
//    - getAllTeachersController
//    - getTeacherByIdController
//    - updateTeacherController
//    - deleteTeacherController
//    - assignTeacherToClassController
// 3. Attendance Management

//    One of the most important academy features.

//    Controllers:
//    - markAttendanceController
//    - getAttendanceByClassController
//    - getStudentAttendanceController
//    - updateAttendanceController
//    - getAttendanceStatisticsController
// 4. Fee Management

//    Since students can take different subjects, fee management needs to support individual fee structures.

//    Controllers:
//    - createFeeRecordController
//    - getAllFeeRecordsController
//    - getStudentFeeDetailsController
//    - recordFeePaymentController
//    - getPendingFeesController
//    - getFeeStatisticsController
// 5. Subject Management

//    Manage subjects and associate them with classes and students.

//    Controllers:
//    - createSubjectController
//    - getAllSubjectsController
//    - updateSubjectController
//    - deleteSubjectController
//    - assignSubjectToStudentController
// 6. Examination & Results
//    - createExamController
//    - getAllExamsController
//    - addStudentResultController
//    - getStudentResultsController
//    - getClassResultsController
// 7. Dashboard & Reports
//    - Admin dashboard statistics
//    - Teacher dashboard
//    - Student performance reports
//    - Attendance reports
//    - Fee collection reports
