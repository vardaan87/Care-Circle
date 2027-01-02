import validator from "validator";
import Charity from "../models/charityModel.js";
import CharityImpactUpdate from "../models/charityImpactUpdateModel.js";
import CharityProject from "../models/charityProjectModel.js";
import Donation from "../models/donationModel.js";
import User from "../models/userModel.js";
import getOwnedApprovedCharity from "../services/charityAccess.js";
import { sendImpactUpdateNotifications } from "../services/brevoEmailService.js";

const impactAttributes = [
  "id",
  "charityId",
  "projectId",
  "title",
  "content",
  "amountSpent",
  "currency",
  "createdAt",
  "updatedAt",
];

const readImpactUpdate = (body, partial = false) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Impact update data must be an object." };
  }

  const update = {};
  const hasField = (field) =>
    !partial || Object.prototype.hasOwnProperty.call(body, field);

  if (hasField("title")) {
    update.title = typeof body.title === "string" ? body.title.trim() : "";
    if (!update.title || update.title.length > 150) {
      return { error: "Title is required and must be at most 150 characters." };
    }
  }

  if (hasField("content")) {
    update.content =
      typeof body.content === "string" ? body.content.trim() : "";
    if (!update.content || update.content.length > 10000) {
      return {
        error: "Update content is required and must be at most 10000 characters.",
      };
    }
  }

  if (hasField("amountSpent")) {
    const rawAmount = body.amountSpent;
    if (
      rawAmount === undefined ||
      rawAmount === null ||
      (typeof rawAmount === "string" && !rawAmount.trim())
    ) {
      update.amountSpent = null;
    } else {
      const amount =
        typeof rawAmount === "string" ? Number(rawAmount.trim()) : rawAmount;
      if (
        typeof amount !== "number" ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        amount > 9999999999.99
      ) {
        return { error: "Amount spent must be a non-negative INR amount." };
      }
      update.amountSpent = amount;
    }
  }

  if (hasField("projectId")) {
    const projectId =
      typeof body.projectId === "string" ? body.projectId.trim() : body.projectId;
    if (
      projectId === undefined ||
      projectId === null ||
      projectId === ""
    ) {
      update.projectId = null;
    } else if (typeof projectId !== "string" || !validator.isUUID(projectId)) {
      return { error: "Choose a valid project or leave it unselected." };
    } else {
      update.projectId = projectId;
    }
  }

  if (Object.keys(update).length === 0) {
    return { error: "Provide at least one impact update field." };
  }

  return { update };
};

const getProjectInclude = () => ({
  model: CharityProject,
  as: "project",
  attributes: ["id", "name"],
  required: false,
});

const getMyCharityImpactUpdates = async (req, res) => {
  try {
    const result = await getOwnedApprovedCharity(
      req.params.charityId,
      req.userId,
    );
    if (result.error) {
      return res
        .status(result.status)
        .json({ success: false, message: result.error });
    }

    const updates = await CharityImpactUpdate.findAll({
      where: { charityId: result.charity.id },
      attributes: impactAttributes,
      include: [getProjectInclude()],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, updates });
  } catch (error) {
    console.error("Charity impact list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load charity impact updates.",
    });
  }
};

const getPublicCharityImpactUpdates = async (req, res) => {
  try {
    const charity = await Charity.findOne({
      where: { id: req.params.charityId, status: "approved" },
      attributes: ["id"],
    });
    if (!charity) {
      return res.status(404).json({
        success: false,
        message: "Approved charity not found.",
      });
    }

    const updates = await CharityImpactUpdate.findAll({
      where: { charityId: charity.id },
      attributes: impactAttributes,
      include: [getProjectInclude()],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, updates });
  } catch (error) {
    console.error("Public charity impact fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load charity impact updates.",
    });
  }
};

const createCharityImpactUpdate = async (req, res) => {
  const { update, error } = readImpactUpdate(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  try {
    const result = await getOwnedApprovedCharity(
      req.params.charityId,
      req.userId,
    );
    if (result.error) {
      return res
        .status(result.status)
        .json({ success: false, message: result.error });
    }

    if (update.projectId) {
      const project = await CharityProject.findOne({
        where: { id: update.projectId, charityId: result.charity.id },
      });
      if (!project) {
        return res.status(400).json({
          success: false,
          message: "The selected project does not belong to this charity.",
        });
      }
    }

    const impactUpdate = await CharityImpactUpdate.create({
      ...update,
      charityId: result.charity.id,
    });

    let notificationWarning = false;
    try {
      const donationWhere = { charityId: result.charity.id };
      if (update.projectId) {
        donationWhere.projectId = update.projectId;
      }

      const donorRows = await Donation.findAll({
        attributes: ["userId"],
        where: donationWhere,
        group: ["userId"],
      });
      const donorIds = donorRows.map((donation) => donation.userId);
      const donors = donorIds.length
        ? await User.findAll({
            where: { id: donorIds },
            attributes: ["name", "email"],
          })
        : [];
      const notificationResult = await sendImpactUpdateNotifications({
        recipients: donors.map((donor) => ({
          name: donor.name,
          email: donor.email,
        })),
        charityName: result.charity.name,
        update: impactUpdate,
        projectName: update.projectId
          ? (await CharityProject.findByPk(update.projectId, {
              attributes: ["name"],
            }))?.name
          : null,
      });
      notificationWarning = notificationResult.failed > 0;
      if (notificationWarning) {
        console.error(
          `Impact update email delivery incomplete: ${notificationResult.sent} sent, ${notificationResult.failed} failed.`,
        );
      }
    } catch (notificationError) {
      notificationWarning = true;
      console.error("Impact update email notification failed:", notificationError);
    }

    return res.status(201).json({
      success: true,
      message: notificationWarning
        ? "Impact update published, but some donor emails could not be sent."
        : "Impact update published.",
      update: impactUpdate,
      notificationWarning,
    });
  } catch (error) {
    console.error("Charity impact creation error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not publish the impact update.",
    });
  }
};

const updateCharityImpactUpdate = async (req, res) => {
  const { update, error } = readImpactUpdate(req.body, true);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  try {
    const result = await getOwnedApprovedCharity(
      req.params.charityId,
      req.userId,
    );
    if (result.error) {
      return res
        .status(result.status)
        .json({ success: false, message: result.error });
    }

    const impactUpdate = await CharityImpactUpdate.findOne({
      where: { id: req.params.updateId, charityId: result.charity.id },
    });
    if (!impactUpdate) {
      return res.status(404).json({
        success: false,
        message: "Impact update not found.",
      });
    }

    if (update.projectId) {
      const project = await CharityProject.findOne({
        where: { id: update.projectId, charityId: result.charity.id },
      });
      if (!project) {
        return res.status(400).json({
          success: false,
          message: "The selected project does not belong to this charity.",
        });
      }
    }

    await impactUpdate.update(update);
    return res.status(200).json({
      success: true,
      message: "Impact update saved.",
      update: impactUpdate,
    });
  } catch (error) {
    console.error("Charity impact update error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not save the impact update.",
    });
  }
};

export {
  createCharityImpactUpdate,
  getMyCharityImpactUpdates,
  getPublicCharityImpactUpdates,
  updateCharityImpactUpdate,
};
