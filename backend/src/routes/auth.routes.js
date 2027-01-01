import { Router } from "express";
import * as authController from "../controllers/auth.controller.js";
import authUser from "../middlewares/authUser.middleware.js";

const authRouter = Router();

// AUTHENTICATION
authRouter.post("/login/faculty", authController.loginFacultyController);
authRouter.post(
  "/login/student-parent",
  authController.loginStudentOrParentController,
);

// TOKEN MANAGEMENT
authRouter.post("/refresh-token", authController.refreshTokenController);

// USER MANAGEMENT
authRouter.get("/me", authUser, authController.getMeController);

// SESSION MANAGEMENT
authRouter.post("/logout", authUser, authController.logoutController);
authRouter.post("/logout-all", authUser, authController.logoutAllController);

export default authRouter;
