import jwt from "jsonwebtoken";
import sessionModel from "../models/session.model.js";

const authUser = async (req, res, next) => {
  try {
    // GETTING AUTH HEADER FROM REQUEST
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access token missing or invalid",
      });
    }

    // EXTRACTING ACCESS TOKEN
    const accessToken = authHeader.split(" ")[1];

    // VERIFYING ACCESS TOKEN
    const decoded = jwt.verify(
      accessToken,
      process.env.ACCESS_TOKEN_SECRET
    );

    // FINDING SESSION
    const session = await sessionModel.findOne({
      _id: decoded.sessionID,
      userID: decoded.id,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({
        message: "Session not found or revoked",
      });
    }

    // ATTACHING USER DETAILS TO REQUEST
    req.user = {
      id: decoded.id,
      role: decoded.role,
      sessionID: decoded.sessionID,
    };

    next();

  } catch (error) {
    console.log("Auth user Error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired access token",
    });
  }
};

export default authUser;