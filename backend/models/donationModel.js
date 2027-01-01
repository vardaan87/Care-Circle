import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import User from "./userModel.js";

const Donation = sequelize.define("Donation", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: { min: 0.01 },
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    defaultValue: "INR",
    validate: { is: /^[A-Z]{3}$/ },
  },
  causeName: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  charityId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  projectId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  paymentOrderId: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  paymentId: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
});

User.hasMany(Donation, { foreignKey: "userId", onDelete: "CASCADE" });
Donation.belongsTo(User, { foreignKey: "userId" });

export default Donation;
