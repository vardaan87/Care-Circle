import { BrevoClient } from "@getbrevo/brevo";
import validator from "validator";

let brevoClient;

const getBrevoClient = () => {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = process.env.BREVO_SENDER_EMAIL?.trim();
  if (!apiKey || !senderEmail || !validator.isEmail(senderEmail)) {
    throw new Error(
      "Brevo is not configured. Set BREVO_API_KEY and a valid BREVO_SENDER_EMAIL.",
    );
  }

  if (!brevoClient) {
    brevoClient = new BrevoClient({ apiKey, maxRetries: 2 });
  }
  return brevoClient;
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

const getSender = () => ({
  name: process.env.BREVO_SENDER_NAME?.trim() || "CareCircle",
  email: process.env.BREVO_SENDER_EMAIL.trim(),
});

const sendTransactionalEmail = async ({
  email,
  subject,
  htmlContent,
  textContent,
}) => {
  await getBrevoClient().transactionalEmails.sendTransacEmail({
    sender: getSender(),
    to: [{ email }],
    subject,
    htmlContent,
    textContent,
  });
};

const formatCurrency = (amount, currency) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount));

const sendDonationConfirmation = async ({ user, donation }) => {
  const amount = formatCurrency(donation.amount, donation.currency);
  const greeting = user.name ? `Hi ${user.name},` : "Hello,";
  const subject = "Your CareCircle donation is confirmed";
  const textContent = [
    greeting,
    "",
    `Thank you for donating ${amount} to ${donation.causeName}.`,
    `Donation reference: ${donation.id}`,
    "Your payment was verified and your donation was recorded in CareCircle.",
  ].join("\n");
  const htmlContent = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#243b36">
      <h1 style="color:#275c52">Donation confirmed</h1>
      <p>${escapeHtml(greeting)}</p>
      <p>Thank you for donating <strong>${escapeHtml(amount)}</strong> to
      <strong>${escapeHtml(donation.causeName)}</strong>.</p>
      <p>Your payment was verified and your donation was recorded in CareCircle.</p>
      <p>Donation reference: <strong>${escapeHtml(donation.id)}</strong></p>
    </div>`;

  await sendTransactionalEmail({
    email: user.email,
    subject,
    htmlContent,
    textContent,
  });
};

const sendCharityApprovalEmail = async ({ user, charity }) => {
  const greeting = user.name ? `Hi ${user.name},` : "Hello,";
  const causesUrl = new URL(
    `/causes/${encodeURIComponent(charity.id)}`,
    process.env.FRONTEND_BASE_URL?.trim() || "http://localhost:5173",
  ).toString();
  const subject = `Your charity, ${charity.name}, has been approved`;
  const textContent = [
    greeting,
    "",
    `Good news! ${charity.name} has been approved on CareCircle.`,
    "Your charity is now visible in the causes directory. You can manage its profile and add projects from your account.",
    `View your charity: ${causesUrl}`,
  ].join("\n");
  const htmlContent = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#243b36">
      <h1 style="color:#275c52">Your charity has been approved</h1>
      <p>${escapeHtml(greeting)}</p>
      <p>Good news! <strong>${escapeHtml(charity.name)}</strong> has been approved on CareCircle.</p>
      <p>Your charity is now visible in the causes directory. You can manage its profile and add projects from your account.</p>
      <p><a href="${escapeHtml(causesUrl)}" style="color:#275c52">View your charity</a></p>
    </div>`;

  await sendTransactionalEmail({
    email: user.email,
    subject,
    htmlContent,
    textContent,
  });
};

const sendImpactUpdateNotification = async ({
  email,
  donorName,
  charityName,
  update,
  projectName,
}) => {
  const greeting = donorName ? `Hi ${donorName},` : "Hello,";
  const updateLink = new URL(
    `/charities/${encodeURIComponent(update.charityId)}/updates`,
    process.env.FRONTEND_BASE_URL?.trim() || "http://localhost:5173",
  ).toString();
  const projectLine = projectName ? `Project: ${projectName}` : "";
  const subject = `Impact update from ${charityName}: ${update.title}`;
  const textContent = [
    greeting,
    "",
    `${charityName} has shared a new update: ${update.title}`,
    projectLine,
    "",
    update.content,
    "",
    `Read more: ${updateLink}`,
  ]
    .filter(Boolean)
    .join("\n");
  const htmlContent = `
    <div style="font-family:Arial,sans-serif;line-height:1.6;color:#243b36">
      <h1 style="color:#275c52">A cause you supported has shared an update</h1>
      <p>${escapeHtml(greeting)}</p>
      <p><strong>${escapeHtml(charityName)}</strong> has shared a new impact update.</p>
      <h2>${escapeHtml(update.title)}</h2>
      ${projectName ? `<p>Project: ${escapeHtml(projectName)}</p>` : ""}
      <p>${escapeHtml(update.content).replace(/\r?\n/g, "<br>")}</p>
      <p><a href="${escapeHtml(updateLink)}" style="color:#275c52">Read the update</a></p>
    </div>`;

  await sendTransactionalEmail({
    email,
    subject,
    htmlContent,
    textContent,
  });
};

const sendImpactUpdateNotifications = async ({
  recipients,
  charityName,
  update,
  projectName,
}) => {
  const uniqueRecipients = [
    ...new Map(
      recipients
        .filter((recipient) => validator.isEmail(recipient.email))
        .map((recipient) => [recipient.email.toLowerCase(), recipient]),
    ).values(),
  ];

  if (uniqueRecipients.length === 0) {
    return { sent: 0, failed: 0 };
  }

  getBrevoClient();
  const result = { sent: 0, failed: 0 };
  for (let index = 0; index < uniqueRecipients.length; index += 10) {
    const batch = uniqueRecipients.slice(index, index + 10);
    const batchResults = await Promise.allSettled(
      batch.map((recipient) =>
        sendImpactUpdateNotification({
          email: recipient.email,
          donorName: recipient.name,
          charityName,
          update,
          projectName,
        }),
      ),
    );

    for (const batchResult of batchResults) {
      if (batchResult.status === "fulfilled") {
        result.sent += 1;
      } else {
        result.failed += 1;
        console.error("Impact update email delivery failed:", batchResult.reason);
      }
    }
  }

  return result;
};

export {
  sendCharityApprovalEmail,
  sendDonationConfirmation,
  sendImpactUpdateNotifications,
};
