import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const authUser = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const bearerMatch =
    typeof authorization === "string"
      ? authorization.match(/^Bearer\s+(\S+)$/i)
      : null;
  const token = bearerMatch?.[1] || req.headers.token;

  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication is required." });
  }

  if (!process.env.JWT_SECRET_KEY) {
    console.error("JWT_SECRET_KEY is not configured.");
    return res.status(500).json({
      success: false,
      message: "Authentication is not configured.",
    });
  }

  let tokenDecoded;
  try {
    tokenDecoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });
  }

  if (
    !tokenDecoded ||
    typeof tokenDecoded === "string" ||
    typeof tokenDecoded.id !== "string"
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }

  req.userId = tokenDecoded.id;
  try {
    const user = await User.findByPk(req.userId, {
      attributes: ["id", "isActive"],
    });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found.",
      });
    }
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended.",
      });
    }
    return next();
  } catch (error) {
    console.error("User authorization error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify account access.",
    });
  }
};

export default authUser;
