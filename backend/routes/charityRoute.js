import express from "express";
import {
  createCharityApplication,
  getMyCharities,
  getPendingCharities,
  resubmitCharityApplication,
  reviewCharityApplication,
} from "../controllers/charityController.js";
import {
  createCharityProject,
  getCharityProfile,
  getCharityProjects,
  getPublicCharity,
  getPublicCharities,
  updateCharityProfile,
  updateCharityProject,
} from "../controllers/charityManagementController.js";
import {
  createCharityImpactUpdate,
  getMyCharityImpactUpdates,
  getPublicCharityImpactUpdates,
  updateCharityImpactUpdate,
} from "../controllers/charityImpactController.js";
import authUser from "../middleware/authUser.js";
import authAdmin from "../middleware/authAdmin.js";
import uploadCharityImage from "../middleware/charityImageUpload.js";

const router = express.Router();

router.get("/", getPublicCharities);
router.get("/mine", authUser, getMyCharities);
router.get("/mine/:charityId", authUser, getCharityProfile);
router.get("/:charityId", getPublicCharity);
router.patch("/mine/:charityId/profile", authUser, updateCharityProfile);
router.get("/mine/:charityId/projects", authUser, getCharityProjects);
router.post("/mine/:charityId/projects", authUser, createCharityProject);
router.patch(
  "/mine/:charityId/projects/:projectId",
  authUser,
  updateCharityProject,
);
router.get(
  "/mine/:charityId/updates",
  authUser,
  getMyCharityImpactUpdates,
);
router.post(
  "/mine/:charityId/updates",
  authUser,
  createCharityImpactUpdate,
);
router.patch(
  "/mine/:charityId/updates/:updateId",
  authUser,
  updateCharityImpactUpdate,
);
router.get("/:charityId/updates", getPublicCharityImpactUpdates);
router.post("/", authUser, uploadCharityImage, createCharityApplication);
router.put("/:id", authUser, uploadCharityImage, resubmitCharityApplication);
router.get("/admin/review", authUser, authAdmin, getPendingCharities);
router.patch(
  "/admin/:id/review",
  authUser,
  authAdmin,
  reviewCharityApplication,
);

export default router;
