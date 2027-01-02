import validator from "validator";
import Charity from "../models/charityModel.js";
import User from "../models/userModel.js";
import {
  deleteCharityImage,
  getCharityStorageErrorMessage,
  serializeCharity,
  uploadCharityImage as storeCharityImage,
} from "../services/charityImageService.js";
import { sendCharityApprovalEmail } from "../services/brevoEmailService.js";

const applicationAttributes = [
  "id",
  "name",
  "registrationNumber",
  "description",
  "imagePath",
  "contactEmail",
  "phone",
  "address",
  "status",
  "reviewNote",
  "createdAt",
];

const readApplication = (body = {}) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    body = {};
  }

  const application = {
    name: typeof body.name === "string" ? body.name.trim() : "",
    registrationNumber:
      typeof body.registrationNumber === "string"
        ? body.registrationNumber.trim()
        : "",
    description:
      typeof body.description === "string" ? body.description.trim() : "",
    contactEmail:
      typeof body.contactEmail === "string"
        ? body.contactEmail.trim().toLowerCase()
        : "",
    phone: typeof body.phone === "string" ? body.phone.trim() : "",
    address: typeof body.address === "string" ? body.address.trim() : "",
  };

  if (Object.values(application).some((value) => !value)) {
    return { error: "Please complete all charity registration fields." };
  }

  if (
    application.name.length > 150 ||
    application.registrationNumber.length > 100 ||
    application.description.length > 5000 ||
    application.contactEmail.length > 100 ||
    application.phone.length > 20 ||
    application.address.length > 500
  ) {
    return { error: "One or more fields exceed the allowed length." };
  }

  if (!validator.isEmail(application.contactEmail)) {
    return { error: "Please enter a valid contact email." };
  }

  const phoneDigits = application.phone.replace(/\D/g, "");
  if (
    !/^[+()\d\s.-]+$/.test(application.phone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    return { error: "Please enter a valid contact phone number." };
  }

  return { application };
};

const createCharityApplication = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please upload a charity image.",
    });
  }

  const { application, error } = readApplication(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  let imagePath;
  try {
    imagePath = await storeCharityImage(req.file);
  } catch (uploadError) {
    console.error("Charity image upload error:", uploadError);
    return res.status(502).json({
      success: false,
      message: getCharityStorageErrorMessage(uploadError),
    });
  }

  let charity;
  try {
    charity = await Charity.create({
      ...application,
      imagePath,
      userId: req.userId,
      status: "pending",
    });
  } catch (createError) {
    try {
      await deleteCharityImage(imagePath);
    } catch (cleanupError) {
      console.error("Unreferenced charity image cleanup error:", cleanupError);
    }
    console.error("Charity application error:", createError);
    return res.status(500).json({
      success: false,
      message: "Could not submit the charity. Please try again.",
    });
  }

  return res.status(201).json({
    success: true,
    message: "Charity submitted for admin review.",
    charity: { id: charity.id, name: charity.name, status: charity.status },
  });
};

const getMyCharities = async (req, res) => {
  try {
    const charities = await Charity.findAll({
      where: { userId: req.userId },
      attributes: applicationAttributes,
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      charities: await Promise.all(charities.map(serializeCharity)),
    });
  } catch (error) {
    console.error("Charity list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load your charities. Please try again.",
    });
  }
};

const resubmitCharityApplication = async (req, res) => {
  const { application, error } = readApplication(req.body);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  let charity;
  try {
    charity = await Charity.findByPk(req.params.id);
  } catch (updateError) {
    console.error("Charity resubmission error:", updateError);
    return res.status(500).json({
      success: false,
      message: "Could not resubmit the charity. Please try again.",
    });
  }

  if (!charity) {
    return res.status(404).json({
      success: false,
      message: "Charity application not found.",
    });
  }
  if (charity.userId !== req.userId) {
    return res.status(403).json({
      success: false,
      message: "You cannot edit this charity application.",
    });
  }
  if (charity.status !== "rejected") {
    return res.status(409).json({
      success: false,
      message: "Only rejected applications can be edited and resubmitted.",
    });
  }

  const previousImagePath = charity.imagePath;
  let uploadedImagePath;
  if (req.file) {
    try {
      uploadedImagePath = await storeCharityImage(req.file);
    } catch (uploadError) {
      console.error("Charity image replacement error:", uploadError);
      return res.status(502).json({
        success: false,
        message: getCharityStorageErrorMessage(uploadError),
      });
    }
  }

  try {
    await charity.update({
      ...application,
      ...(uploadedImagePath && { imagePath: uploadedImagePath }),
      status: "pending",
      reviewNote: null,
      reviewedAt: null,
      reviewedBy: null,
    });
  } catch (updateError) {
    if (uploadedImagePath) {
      try {
        await deleteCharityImage(uploadedImagePath);
      } catch (cleanupError) {
        console.error("Unreferenced charity image cleanup error:", cleanupError);
      }
    }
    console.error("Charity resubmission error:", updateError);
    return res.status(500).json({
      success: false,
      message: "Could not resubmit the charity. Please try again.",
    });
  }

  if (uploadedImagePath && previousImagePath?.startsWith("charities/")) {
    try {
      await deleteCharityImage(previousImagePath);
    } catch (cleanupError) {
      console.error("Replaced charity image cleanup error:", cleanupError);
    }
  }

  return res.status(200).json({
    success: true,
    message: "Charity resubmitted for admin review.",
    charity: { id: charity.id, name: charity.name, status: charity.status },
  });
};

const getPendingCharities = async (req, res) => {
  try {
    const charities = await Charity.findAll({
      where: { status: "pending" },
      attributes: applicationAttributes,
      include: [
        {
          model: User,
          as: "owner",
          attributes: ["id", "name", "email"],
        },
      ],
      order: [["createdAt", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      charities: await Promise.all(charities.map(serializeCharity)),
    });
  } catch (error) {
    console.error("Pending charity list error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load pending charity applications.",
    });
  }
};

const reviewCharityApplication = async (req, res) => {
  const { status, reviewNote = "" } = req.body ?? {};
  const note = typeof reviewNote === "string" ? reviewNote.trim() : null;

  if (!["approved", "rejected"].includes(status)) {
    return res.status(400).json({
      success: false,
      message: "Review status must be approved or rejected.",
    });
  }
  if (note === null || note.length > 1000) {
    return res.status(400).json({
      success: false,
      message: "Review notes must be text no longer than 1000 characters.",
    });
  }

  try {
    const charity = await Charity.findByPk(req.params.id);
    if (!charity) {
      return res.status(404).json({
        success: false,
        message: "Charity application not found.",
      });
    }
    if (charity.status !== "pending") {
      return res.status(409).json({
        success: false,
        message: "This application has already been reviewed.",
      });
    }

    await charity.update({
      status,
      reviewNote: note || null,
      reviewedAt: new Date(),
      reviewedBy: req.userId,
    });

    let notificationSent;
    let message = `Charity application ${status}.`;
    if (status === "approved") {
      try {
        const owner = await User.findByPk(charity.userId, {
          attributes: ["name", "email"],
        });
        if (!owner) {
          throw new Error("Charity owner was not found for approval email.");
        }
        await sendCharityApprovalEmail({ user: owner, charity });
        notificationSent = true;
      } catch (notificationError) {
        notificationSent = false;
        message = "Charity approved, but the approval email could not be sent.";
        console.error("Charity approval email delivery failed:", notificationError);
      }
    }

    return res.status(200).json({
      success: true,
      message,
      charity,
      ...(status === "approved" && { notificationSent }),
    });
  } catch (error) {
    console.error("Charity review error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not review this charity. Please try again.",
    });
  }
};

export {
  createCharityApplication,
  getMyCharities,
  getPendingCharities,
  resubmitCharityApplication,
  reviewCharityApplication,
};
