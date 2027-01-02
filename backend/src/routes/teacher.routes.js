import { Router } from "express";
import * as teacherController from "../controllers/teacher.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const teacherRouter = Router();

teacherRouter.post(
  "/register",
  authUser,
  authAdmin,
  teacherController.registerTeacherController,
);

teacherRouter.get(
  "/",
  authUser,
  authAdmin,
  teacherController.getAllTeachersController,
);

teacherRouter.get(
  "/:teacherId",
  authUser,
  authAdmin,
  teacherController.getTeacherByIdController,
);

teacherRouter.patch(
  "/:teacherId",
  authUser,
  authAdmin,
  teacherController.updateTeacherController,
);

export default teacherRouter;
