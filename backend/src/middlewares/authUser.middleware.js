import jwt from "jsonwebtoken";
import sessionModel from "../models/session.model.js";

const authUser = async (req, res, next) => {

    const accessToken = req.headers.authorization.split(" ")[1]
    
    const decoded = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET)

    const session = await sessionModel.findById(decoded.sessionId)

    if(session.revoked){
        return res.status(400).json({
            message: "You are not logged in"
        })
    }

    next();


};

export default authUser;
