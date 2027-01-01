import { DataTypes } from "sequelize";
import sequelize from "../config/database.js";
import Charity from "./charityModel.js";

const CharityProject = sequelize.define("CharityProject", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  charityId: {
    type: DataTypes.UUID,
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  donationGoal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: { min: 0.01 },
  },
  currency: {
    type: DataTypes.STRING(3),
    allowNull: false,
    defaultValue: "INR",
  },
});

Charity.hasMany(CharityProject, {
  as: "projects",
  foreignKey: "charityId",
  onDelete: "CASCADE",
});
CharityProject.belongsTo(Charity, {
  as: "charity",
  foreignKey: "charityId",
});

export default CharityProject;
