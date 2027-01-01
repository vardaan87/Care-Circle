import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import validator from "validator";
import User from "../models/userModel.js";
import Donation from "../models/donationModel.js";
import UserProfile from "../models/userProfileModel.js";

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET_KEY);
};

const login = async (req, res) => {
  const body = req.body ?? {};
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email, and password are required.",
    });
  }

  try {
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Please register yourself first.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      res.status(400).json({ success: false, message: "Invalid credentials" });
      return;
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "This account has been suspended.",
      });
    }

    const token = createToken(user.id);
    return res.status(200).json({ success: true, token });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

const register = async (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  //Checking if any parameters are missing
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "Name, email, and password are required.",
    });
  }

  //Validating that it is a email
  if (!validator.isEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email.",
    });
  }

  try {
    //Checking if user already exits
    const exists = await User.findOne({ where: { email } });

    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: "User already registered" });
    }

    //Hashing user password before storing in db
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    const token = createToken(user.id);

    res
      .status(201)
      .json({ success: true, message: "User created successfully", token });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Registration failed. Please try again.",
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const [user, userProfile] = await Promise.all([
      User.findByPk(req.userId, { attributes: ["id", "name", "email"] }),
      UserProfile.findByPk(req.userId, { attributes: ["phone", "address"] }),
    ]);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        ...user.toJSON(),
        phone: userProfile?.phone ?? "",
        address: userProfile?.address ?? "",
      },
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load your profile. Please try again.",
    });
  }
};

const updateProfile = async (req, res) => {
  const body = req.body ?? {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";

  if (!name || !email) {
    return res.status(400).json({
      success: false,
      message: "Name and email are required.",
    });
  }

  if (name.length > 50 || email.length > 100) {
    return res.status(400).json({
      success: false,
      message: "Name or email exceeds the allowed length.",
    });
  }

  if (phone.length > 20 || address.length > 500) {
    return res.status(400).json({
      success: false,
      message: "Phone or address exceeds the allowed length.",
    });
  }

  const phoneDigits = phone.replace(/\D/g, "");
  if (
    phone &&
    (!/^[+()\d\s.-]+$/.test(phone) ||
      phoneDigits.length < 7 ||
      phoneDigits.length > 15)
  ) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid phone number.",
    });
  }

  if (!validator.isEmail(email)) {
    return res.status(400).json({
      success: false,
      message: "Please enter a valid email.",
    });
  }

  try {
    const user = await User.findByPk(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser && existingUser.id !== user.id) {
      return res.status(409).json({
        success: false,
        message: "That email is already in use.",
      });
    }

    await User.sequelize.transaction(async (transaction) => {
      await user.update({ name, email }, { transaction });
      await UserProfile.upsert(
        {
          userId: user.id,
          phone: phone || null,
          address: address || null,
        },
        { transaction },
      );
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: phone || "",
        address: address || "",
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    if (error.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        success: false,
        message: "That email is already in use.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Could not update your profile. Please try again.",
    });
  }
};

const getDonationHistory = async (req, res) => {
  try {
    const donations = await Donation.findAll({
      where: { userId: req.userId },
      attributes: ["id", "amount", "currency", "causeName", "createdAt"],
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({ success: true, donations });
  } catch (error) {
    console.error("Donation history error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not load donation history. Please try again.",
    });
  }
};

const createDonationReceiptPdf = (donation, user) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    const document = new PDFDocument({ size: "A4", margin: 56 });

    document.on("data", (chunk) => chunks.push(chunk));
    document.on("end", () => resolve(Buffer.concat(chunks)));
    document.on("error", reject);

    const amount = new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(donation.amount));
    const donationDate = new Date(donation.createdAt).toLocaleDateString(
      "en-IN",
      { dateStyle: "long" },
    );

    document
      .fontSize(24)
      .fillColor("#275c52")
      .text("CareCircle", { align: "center" });
    document.moveDown(0.5);
    document
      .fontSize(18)
      .fillColor("#243b36")
      .text("Donation Receipt", { align: "center" });
    document.moveDown(2);
    document.fontSize(11).fillColor("#243b36");
    document.text(`Receipt number: ${donation.id}`);
    document.text(`Date: ${donationDate}`);
    document.moveDown();
    document.text(`Donor: ${user.name}`);
    document.text(`Email: ${user.email}`);
    document.moveDown();
    document.text(`Cause: ${donation.causeName}`);
    document.text(`Amount: ${donation.currency || "INR"} ${amount}`);
    document.moveDown(2);
    document
      .fontSize(9)
      .fillColor("#71827b")
      .text(
        "This receipt confirms a donation recorded by CareCircle. It is not a tax-exemption certificate.",
      );
    document.end();
  });

const getDonationReceipt = async (req, res) => {
  try {
    const donation = await Donation.findOne({
      where: { id: req.params.donationId, userId: req.userId },
      attributes: ["id", "amount", "currency", "causeName", "createdAt"],
    });

    if (!donation) {
      return res.status(404).json({
        success: false,
        message: "Donation receipt not found.",
      });
    }

    const user = await User.findByPk(req.userId, {
      attributes: ["name", "email"],
    });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const pdf = await createDonationReceiptPdf(donation, user);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="carecircle-receipt-${donation.id}.pdf"`,
      "Content-Length": pdf.length,
      "Cache-Control": "no-store",
    });
    return res.status(200).send(pdf);
  } catch (error) {
    console.error("Donation receipt error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not generate the donation receipt.",
    });
  }
};

export {
  getDonationHistory,
  getDonationReceipt,
  getProfile,
  login,
  register,
  updateProfile,
};
