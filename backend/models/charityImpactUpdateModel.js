import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Charity from "./charityModel.js";
import CharityProject from "./charityProjectModel.js";

const CharityImpactUpdate = sequelize.define("CharityImpactUpdate", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  charityId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  projectId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  title: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  content: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  amountSpent: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    validate: { min: 0 },
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    defaultValue: "INR",
  },
});

Charity.hasMany(CharityImpactUpdate, {
  as: "impactUpdates",
  foreignKey: "charityId",
  onDelete: "CASCADE",
});
CharityImpactUpdate.belongsTo(Charity, {
  as: "charity",
  foreignKey: "charityId",
});
CharityProject.hasMany(CharityImpactUpdate, {
  as: "impactUpdates",
  foreignKey: "projectId",
  onDelete: "SET NULL",
});
CharityImpactUpdate.belongsTo(CharityProject, {
  as: "project",
  foreignKey: "projectId",
});

export default CharityImpactUpdate;
