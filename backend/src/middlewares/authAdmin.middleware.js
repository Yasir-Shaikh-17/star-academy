import jwt from "jsonwebtoken";
import userModel from "../models/user.model.js";
const authAdmin = async (req, res, next) => {
  const accessToken = req.headers.authorization.split(" ")[1];

  const decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);

  const user = await userModel.findById(decoded.id);

  if (user.role !== "admin") {
    return res.status(403).json({
      message: "You are not an admin",
    });
  }

  next();
};

export default authAdmin;
