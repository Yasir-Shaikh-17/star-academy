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

    // GETTING ACCESS TOKEN FROM REQUEST HEADERS
    const accessToken = authHeader.split(" ")[1];

    if (!accessToken) {
      console.log("Access token not found in Auth user");
      return res.status(400).json({
        message: "Access token not found",
      });
    }

    // DECODING DETAILS USING ACCESS TOKEN
    const decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);

    // LOOKING FOR SESSION WITH THIS ACCESS TOKEN
    const session = await sessionModel.findById(decoded.sessionId);
    if (!session) {
      console.log("Session not found with this access token in auth user");
      return res.status(400).json({
        message: "Session not found",
      });
    }

    // CHECK IF ACCESS TOKEN IS ALREADY LOGGED OUT
    if (session.revoked === true) {
      return res.status(400).json({
        message: "Invalid Access token",
      });
    }

    // SETTING USER DETAILS FOR NEXT CONTOLLER
    req.user = {
      id: decoded.id,
      role: decoded.role,
      sessionId: decoded.sessionId,
    };

    // PASS CONTROL TO NEXT CONTROLLER IF EVERYTHING IS FINE
    next();
  } catch (error) {
    console.log("Auth user admin: ", error);

    return res.status(400).json({
      message: "Error Authenticating user",
    });
  }
};

export default authUser;
