import { Op } from "sequelize";
import User from "../models/userModel.js";

const pageSize = 20;

const getAdminUsers = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const page = Number(req.query.page ?? 1);

  if (
    search.length > 100 ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 100000
  ) {
    return res.status(400).json({
      success: false,
      message: "Search text or page number is invalid.",
    });
  }

  const where = search
    ? {
        [Op.or]: [
          { name: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } },
        ],
      }
    : {};

  try {
    const result = await User.findAndCountAll({
      where,
      attributes: ["id", "name", "email", "admin", "isActive", "createdAt"],
      order: [["createdAt", "DESC"]],
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });

    return res.status(200).json({
      success: true,
      users: result.rows,
      pagination: {
        page,
        pageSize,
        total: result.count,
        pages: Math.ceil(result.count / pageSize),
      },
    });
  } catch (error) {
    console.error("Admin user list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load users.",
    });
  }
};

const updateAdminUserStatus = async (req, res) => {
  const { isActive } = req.body ?? {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({
      success: false,
      message: "Account status must be active or suspended.",
    });
  }

  try {
    const user = await User.findByPk(req.params.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }
    if (user.admin) {
      return res.status(403).json({
        success: false,
        message: "Administrator accounts cannot be suspended here.",
      });
    }

    await user.update({ isActive });
    return res.status(200).json({
      success: true,
      message: `User ${isActive ? "reactivated" : "suspended"}.`,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        admin: user.admin,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Admin user status update error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update user status.",
    });
  }
};

export { getAdminUsers, updateAdminUserStatus };
