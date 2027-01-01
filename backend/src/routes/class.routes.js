import { Router } from "express";
import * as classController from "../controllers/class.controller.js";
import authUser from "../middlewares/authUser.middleware.js";
import authAdmin from "../middlewares/authAdmin.middleware.js";

const classRouter = Router();

classRouter.post(
  "/create",
  authUser,
  authAdmin,
  classController.createClass,
);

export default classRouter;
