import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import Razorpay from "razorpay";
import validator from "validator";
import Charity from "../models/charityModel.js";
import CharityProject from "../models/charityProjectModel.js";
import Donation from "../models/donationModel.js";
import User from "../models/userModel.js";
import { sendDonationConfirmation } from "../services/brevoEmailService.js";

const getRazorpayConfig = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return null;
  }

  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
  };
};

const parseAmountInPaise = (value) => {
  const amountText =
    typeof value === "number" || typeof value === "string"
      ? String(value).trim()
      : "";
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(amountText)) {
    return null;
  }

  const amountInPaise = Math.round(Number(amountText) * 100);
  return amountInPaise > 0 && amountInPaise <= 9999999999
    ? amountInPaise
    : null;
};

const createDonationOrder = async (req, res) => {
  const config = getRazorpayConfig();
  if (!config) {
    return res.status(503).json({
      success: false,
      message:
        "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the backend.",
    });
  }

  const body = req.body ?? {};
  const amount = parseAmountInPaise(body.amount);
  const hasProject =
    body.projectId !== undefined &&
    body.projectId !== null &&
    body.projectId !== "";
  if (
    !amount ||
    typeof body.charityId !== "string" ||
    !validator.isUUID(body.charityId) ||
    (hasProject &&
      (typeof body.projectId !== "string" ||
        !validator.isUUID(body.projectId)))
  ) {
    return res.status(400).json({
      success: false,
      message: "Choose an approved charity and enter a valid INR amount.",
    });
  }

  try {
    const charity = await Charity.findOne({
      where: { id: body.charityId, status: "approved" },
      attributes: ["id", "name"],
    });
    if (!charity) {
      return res.status(404).json({
        success: false,
        message: "Approved charity not found.",
      });
    }

    let project = null;
    if (hasProject) {
      project = await CharityProject.findOne({
        where: { id: body.projectId, charityId: charity.id },
        attributes: ["id", "name"],
      });
      if (!project) {
        return res.status(400).json({
          success: false,
          message: "Choose a project belonging to the selected charity.",
        });
      }
    }

    const causeName = project
      ? `${charity.name} - ${project.name}`.slice(0, 150)
      : charity.name;
    const order = await config.client.orders.create({
      amount,
      currency: "INR",
      receipt: randomUUID(),
      notes: {
        userId: req.userId,
        charityId: charity.id,
        projectId: project?.id || "",
        causeName,
      },
    });

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: config.keyId,
      causeName,
    });
  } catch (error) {
    console.error("Donation order creation error:", error);
    return res.status(502).json({
      success: false,
      message: "Could not create a Razorpay order. Please try again.",
    });
  }
};

const verifyDonationPayment = async (req, res) => {
  const config = getRazorpayConfig();
  if (!config) {
    return res.status(503).json({
      success: false,
      message:
        "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the backend.",
    });
  }

  const body = req.body ?? {};
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature,
  } = body;
  if (
    typeof orderId !== "string" ||
    typeof paymentId !== "string" ||
    typeof signature !== "string" ||
    !/^order_[A-Za-z0-9]+$/.test(orderId) ||
    !/^pay_[A-Za-z0-9]+$/.test(paymentId) ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return res.status(400).json({
      success: false,
      message: "The Razorpay payment response is invalid.",
    });
  }

  const expectedSignature = createHmac("sha256", config.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const receivedSignature = Buffer.from(signature, "hex");
  if (
    expectedSignature.length !== receivedSignature.length ||
    !timingSafeEqual(expectedSignature, receivedSignature)
  ) {
    return res.status(400).json({
      success: false,
      message: "Payment verification failed.",
    });
  }

  try {
    const order = await config.client.orders.fetch(orderId);
    if (order.notes?.userId !== req.userId) {
      return res.status(403).json({
        success: false,
        message: "This payment does not belong to your account.",
      });
    }
    if (
      order.currency !== "INR" ||
      typeof order.notes?.causeName !== "string" ||
      !order.notes.causeName ||
      typeof order.notes?.charityId !== "string" ||
      !validator.isUUID(order.notes.charityId) ||
      (order.notes.projectId && !validator.isUUID(order.notes.projectId))
    ) {
      return res.status(400).json({
        success: false,
        message: "The Razorpay order details are invalid.",
      });
    }

    const payment = await config.client.payments.fetch(paymentId);
    if (
      payment.order_id !== orderId ||
      payment.amount !== order.amount ||
      payment.currency !== order.currency
    ) {
      return res.status(400).json({
        success: false,
        message: "The payment details do not match the order.",
      });
    }

    const capturedPayment =
      payment.status === "authorized"
        ? await config.client.payments.capture(
            paymentId,
            order.amount,
            order.currency,
          )
        : payment;
    if (capturedPayment.status !== "captured") {
      return res.status(409).json({
        success: false,
        message: "The payment has not been captured.",
      });
    }

    const existingDonation = await Donation.findOne({
      where: { paymentOrderId: orderId },
    });
    if (existingDonation) {
      if (existingDonation.userId !== req.userId) {
        return res.status(403).json({
          success: false,
          message: "This payment does not belong to your account.",
        });
      }
      return res.status(200).json({
        success: true,
        message: "Donation recorded successfully.",
        donation: existingDonation,
      });
    }

    const donation = await Donation.create({
      userId: req.userId,
      amount: (order.amount / 100).toFixed(2),
      currency: "INR",
      causeName: order.notes.causeName,
      charityId: order.notes.charityId,
      projectId: order.notes.projectId || null,
      paymentOrderId: orderId,
      paymentId,
    });

    let notificationSent = true;
    try {
      const donor = await User.findByPk(req.userId, {
        attributes: ["name", "email"],
      });
      if (!donor) {
        throw new Error("Donor account was not found for confirmation email.");
      }
      await sendDonationConfirmation({ user: donor, donation });
    } catch (notificationError) {
      notificationSent = false;
      console.error("Donation confirmation email delivery failed:", notificationError);
    }

    return res.status(201).json({
      success: true,
      message: "Donation recorded successfully.",
      donation,
      notificationSent,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      const existingDonation = await Donation.findOne({
        where: { paymentOrderId: orderId, userId: req.userId },
      });
      if (existingDonation) {
        return res.status(200).json({
          success: true,
          message: "Donation recorded successfully.",
          donation: existingDonation,
        });
      }
    }

    console.error("Donation payment verification error:", error);
    return res.status(502).json({
      success: false,
      message: "Could not verify or record this payment.",
    });
  }
};

export { createDonationOrder, verifyDonationPayment };
