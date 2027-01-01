import Charity from "../models/charityModel.js";

const getOwnedApprovedCharity = async (charityId, userId) => {
  const charity = await Charity.findOne({
    where: { id: charityId, userId },
  });

  if (!charity) {
    return { error: "Charity not found.", status: 404 };
  }
  if (charity.status !== "approved") {
    return {
      error:
        "Only approved charities can manage public profiles, projects, and impact updates.",
      status: 403,
    };
  }

  return { charity };
};

export default getOwnedApprovedCharity;
