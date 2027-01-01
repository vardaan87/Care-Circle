import validator from "validator";
import Charity from "../models/charityModel.js";
import CharityProject from "../models/charityProjectModel.js";
import getOwnedApprovedCharity from "../services/charityAccess.js";
import { serializeCharity } from "../services/charityImageService.js";

const profileFields = [
  "name",
  "registrationNumber",
  "description",
  "contactEmail",
  "phone",
  "address",
];

const getCharityProfile = async (req, res) => {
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

    return res.status(200).json({
      success: true,
      charity: await serializeCharity(result.charity),
    });
  } catch (error) {
    console.error("Charity profile fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load the charity profile.",
    });
  }
};

const updateCharityProfile = async (req, res) => {
  const body =
    req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
  const updates = {};

  for (const field of profileFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      if (typeof body[field] !== "string") {
        return res.status(400).json({
          success: false,
          message: `${field} must be text.`,
        });
      }
      updates[field] = body[field].trim();
    }
  }

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({
      success: false,
      message: "Provide at least one charity profile field to update.",
    });
  }

  const maximumLengths = {
    name: 150,
    registrationNumber: 100,
    description: 5000,
    contactEmail: 100,
    phone: 20,
    address: 500,
  };
  for (const [field, value] of Object.entries(updates)) {
    if (!value || value.length > maximumLengths[field]) {
      return res.status(400).json({
        success: false,
        message: `${field} is required and must be within its allowed length.`,
      });
    }
  }

  if (updates.contactEmail && !validator.isEmail(updates.contactEmail)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid contact email.",
    });
  }

  if (updates.phone) {
    const digits = updates.phone.replace(/\D/g, "");
    if (
      !/^[+()\d\s.-]+$/.test(updates.phone) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid contact phone number.",
      });
    }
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

    await result.charity.update(updates);
    return res.status(200).json({
      success: true,
      message: "Charity profile updated.",
      charity: await serializeCharity(result.charity),
    });
  } catch (error) {
    console.error("Charity profile update error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update the charity profile.",
    });
  }
};

const readProject = (body, partial = false) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Project data must be an object." };
  }

  const project = {};
  if (!partial || Object.prototype.hasOwnProperty.call(body, "name")) {
    project.name = typeof body.name === "string" ? body.name.trim() : "";
  }
  if (!partial || Object.prototype.hasOwnProperty.call(body, "description")) {
    project.description =
      typeof body.description === "string" ? body.description.trim() : "";
  }
  if (!partial || Object.prototype.hasOwnProperty.call(body, "donationGoal")) {
    const donationGoal =
      typeof body.donationGoal === "string"
        ? Number(body.donationGoal.trim())
        : body.donationGoal;
    project.donationGoal = donationGoal;
  }

  if (Object.keys(project).length === 0) {
    return { error: "Provide at least one project field to update." };
  }
  if ("name" in project && (!project.name || project.name.length > 150)) {
    return { error: "Project name is required and must be at most 150 characters." };
  }
  if (
    "description" in project &&
    (!project.description || project.description.length > 5000)
  ) {
    return {
      error: "Project description is required and must be at most 5000 characters.",
    };
  }
  if (
    "donationGoal" in project &&
    (!Number.isFinite(project.donationGoal) ||
      project.donationGoal <= 0 ||
      project.donationGoal > 9999999999.99)
  ) {
    return { error: "Donation goal must be a positive amount in INR." };
  }

  return { project };
};

const getCharityProjects = async (req, res) => {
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

    const projects = await CharityProject.findAll({
      where: { charityId: result.charity.id },
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, projects });
  } catch (error) {
    console.error("Charity project list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load charity projects.",
    });
  }
};

const getPublicCharities = async (_req, res) => {
  try {
    const charities = await Charity.findAll({
      where: { status: "approved" },
      attributes: ["id", "name", "description", "imagePath"],
      include: [
        {
          model: CharityProject,
          as: "projects",
          attributes: ["id", "name", "description", "donationGoal", "currency"],
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      charities: await Promise.all(charities.map(serializeCharity)),
    });
  } catch (error) {
    console.error("Public charity list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load approved charities.",
    });
  }
};

const getPublicCharity = async (req, res) => {
  try {
    const charity = await Charity.findOne({
      where: { id: req.params.charityId, status: "approved" },
      attributes: ["id", "name", "description", "imagePath"],
      include: [
        {
          model: CharityProject,
          as: "projects",
          attributes: ["id", "name", "description", "donationGoal", "currency"],
          required: false,
        },
      ],
    });

    if (!charity) {
      return res.status(404).json({
        success: false,
        message: "Approved charity not found.",
      });
    }

    return res.status(200).json({
      success: true,
      charity: await serializeCharity(charity),
    });
  } catch (error) {
    console.error("Public charity fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load this charity.",
    });
  }
};

const createCharityProject = async (req, res) => {
  const { project, error } = readProject(req.body);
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

    const createdProject = await CharityProject.create({
      ...project,
      charityId: result.charity.id,
    });

    return res.status(201).json({
      success: true,
      message: "Charity project created.",
      project: createdProject,
    });
  } catch (error) {
    console.error("Charity project creation error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create the charity project.",
    });
  }
};

const updateCharityProject = async (req, res) => {
  const { project, error } = readProject(req.body, true);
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

    const existingProject = await CharityProject.findOne({
      where: { id: req.params.projectId, charityId: result.charity.id },
    });
    if (!existingProject) {
      return res.status(404).json({
        success: false,
        message: "Charity project not found.",
      });
    }

    await existingProject.update(project);
    return res.status(200).json({
      success: true,
      message: "Charity project updated.",
      project: existingProject,
    });
  } catch (error) {
    console.error("Charity project update error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update the charity project.",
    });
  }
};

export {
  createCharityProject,
  getCharityProfile,
  getCharityProjects,
  getPublicCharity,
  getPublicCharities,
  updateCharityProfile,
  updateCharityProject,
};
