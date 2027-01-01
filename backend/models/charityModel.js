import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import User from "./userModel.js";

const Charity = sequelize.define("Charity", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  registrationNumber: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  imagePath: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  contactEmail: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: { isEmail: true },
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  address: {
    type: DataTypes.STRING(500),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM("pending", "approved", "rejected"),
    allowNull: false,
    defaultValue: "pending",
  },
  reviewNote: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  reviewedAt: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  reviewedBy: {
    type: DataTypes.UUID,
    allowNull: true,
  },
});

User.hasMany(Charity, {
  as: "charities",
  foreignKey: "userId",
  onDelete: "CASCADE",
});
Charity.belongsTo(User, { as: "owner", foreignKey: "userId" });
User.hasMany(Charity, {
  as: "reviewedCharities",
  foreignKey: "reviewedBy",
});
Charity.belongsTo(User, { as: "reviewer", foreignKey: "reviewedBy" });

export default Charity;
