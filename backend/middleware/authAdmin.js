import User from "../models/userModel.js";

const authAdmin = async (req, res, next) => {
  let user;
  try {
    user = await User.findByPk(req.userId, {
      attributes: ["admin"],
    });
  } catch (error) {
    console.error("Admin authorization error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not verify administrator access.",
    });
  }

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "User not found.",
    });
  }

  if (!user.admin) {
    return res.status(403).json({
      success: false,
      message: "Administrator access is required.",
    });
  }

  return next();
};

export default authAdmin;
