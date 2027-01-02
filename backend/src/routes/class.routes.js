import { Router } from "express";
import * as classController from "../controllers/class.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const classRouter = Router();

classRouter.post(
  "/create",
  authUser,
  authAdmin,
  classController.createClassController,
);

classRouter.get(
  "/classes",
  authUser,
  authAdmin,
  classController.getAllClassesController,
);

classRouter.get(
  "/:classSectionId",
  authUser,
  authAdmin,
  classController.getClassByIdController,
);

classRouter.patch(
  "/:classSectionId",
  authUser,
  authAdmin,
  classController.updateClassController,
);

classRouter.delete(
  "/:classSectionId",
  authUser,
  authAdmin,
  classController.deleteClassController,
);

export default classRouter;
