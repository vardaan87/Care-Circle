import express from "express";
import {
  getDonationHistory,
  getDonationReceipt,
  getProfile,
  login,
  register,
  updateProfile,
} from "../controllers/userController.js";
import authUser from "../middleware/authUser.js";
import authAdmin from "../middleware/authAdmin.js";
import {
  getAdminUsers,
  updateAdminUserStatus,
} from "../controllers/adminUserController.js";
import {
  createDonationOrder,
  verifyDonationPayment,
} from "../controllers/donationPaymentController.js";

const router = express.Router();

router.post("/login", login);
router.post("/register", register);
router.get("/profile", authUser, getProfile);
router.put("/profile", authUser, updateProfile);
router.get("/donations", authUser, getDonationHistory);
router.get("/donations/:donationId/receipt", authUser, getDonationReceipt);
router.post("/donations/orders", authUser, createDonationOrder);
router.post("/donations/verify", authUser, verifyDonationPayment);
router.get("/admin/users", authUser, authAdmin, getAdminUsers);
router.patch(
  "/admin/users/:userId/status",
  authUser,
  authAdmin,
  updateAdminUserStatus,
);

export default router;
