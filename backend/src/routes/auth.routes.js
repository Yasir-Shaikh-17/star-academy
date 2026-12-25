import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const authRouter = Router();

// authRouter.post("/register-admin", authController.registerAdmin);

// AUTHENTICATION
authRouter.post("/login-teacher", authController.loginTeacherOrAdminController);
authRouter.post(
  "/login-student-parent",
  authController.loginStudentOrParentController,
);

// TOKEN MANAGEMENT
authRouter.post("/refresh-token", authController.refreshTokenController);

// USER MANAGEMENT
authRouter.get("/getme", authUser, authController.getMeController);

// SESSION MANAGEMENT
authRouter.post("/logout", authUser, authController.logoutController);
authRouter.post("/logout-all", authUser, authController.logoutAllController);

// REGISTRATION
authRouter.post(
  "/register-student",
  authUser,
  authAdmin,
  authController.registerStudentController,
);

export default authRouter;
