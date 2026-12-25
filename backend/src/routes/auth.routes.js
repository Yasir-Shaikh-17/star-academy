import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const authRouter = Router();

// authRouter.post("/register-admin", authController.registerAdmin);
authRouter.post(
  "/register-student",
  authUser,
  authAdmin,
  authController.registerStudentController,
);
authRouter.post("/login-teacher", authController.loginTeacherController);
authRouter.get("/refresh-token", authController.refreshTokenController);
authRouter.get("/getme", authUser,authController.getMeController)

export default authRouter;
