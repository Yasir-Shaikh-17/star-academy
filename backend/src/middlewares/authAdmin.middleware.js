import jwt from "jsonwebtoken";
import userModel from "../models/user.model.js";

const authAdmin = async (req, res, next) => {
  try {
    // GETTING AUTH HEADER FROM REQUEST
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access token missing or invalid",
      });
    }

    // GETTING ACCESS TOKEN FROM REQUEST HEADER
    const accessToken = authHeader.split(" ")[1];
    if (!accessToken) {
      console.log("Access token not found in Auth Admin");
      return res.status(400).json({
        message: "Access token not found",
      });
    }

    const decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);

    // GETTING USER FROM ID COMING FROM DECODED
    const user = await userModel.findById(decoded.id);
    if (!user) {
      console.log("User not found in Auth Admin");
      return res.status(400).json({
        message: "No user found with this id",
      });
    }

    // RETURING ERROR IF USER IS NOT ADMIN
    if (user.role !== "admin") {
      return res.status(403).json({
        message: "You are not an admin",
      });
    }

    // PASSING ACCESS TO NEXT CONTROLLER IF USER IS ADMIN
    next();
  } catch (error) {
    console.log("Auth admin error: ", error);
    return res.status(400).json({
      message: "Error Authenticating admin",
    });
  }
};

export default authAdmin;
