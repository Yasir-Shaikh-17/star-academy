import { Router } from "express";
import * as studentController from "../controllers/student.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const studentRouter = Router();

// CREATE STUDENT
studentRouter.post(
  "/",
  authUser,
  authAdmin,
  studentController.registerStudentController,
);

// GET ALL STUDENTS
studentRouter.get(
  "/",
  authUser,
  authAdmin,
  studentController.getAllStudentsController,
);

// GET STUDENT BY ID
studentRouter.get(
  "/id/:studentID",
  authUser,
  authAdmin,
  studentController.getStudentByIdController,
);

// UPDATE STUDENT DETAILS
studentRouter.patch(
  "/:studentID",
  authUser,
  authAdmin,
  studentController.updateStudentDetailController,
);

// DELETE STUDENT
studentRouter.delete(
  "/:studentID",
  authUser,
  authAdmin,
  studentController.deleteStudentController,
);

// GET STUDENTS BY CLASS
studentRouter.get(
  "/class",
  authUser,
  authAdmin,
  studentController.getStudentsByClassControllers,
);

// SEARCH STUDENTS
studentRouter.get(
  "/search",
  authUser,
  authAdmin,
  studentController.searchStudentsController,
);

// GET STUDENT STATISTICS
studentRouter.get(
  "/stats",
  authUser,
  authAdmin,
  studentController.getStudentStatisticsController,
);

export default studentRouter;