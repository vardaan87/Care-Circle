import "./config/loadEnv.js";
import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { DataTypes } from "sequelize";
import sequelize from "./config/database.js";
import User from "./models/userModel.js";
import Donation from "./models/donationModel.js";
import Charity from "./models/charityModel.js";
import userRoute from "./routes/userRoute.js";
import charityRoute from "./routes/charityRoute.js";

const app = express();
const port = process.env.PORT;
const allowedOrigins = (
  process.env.CORS_ORIGINS ||
  "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

//middlewares
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(
  "/uploads",
  express.static(fileURLToPath(new URL("./uploads/", import.meta.url)), {
    dotfiles: "deny",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  }),
);

app.get("/", (req, res) => {
  res.send("<h1>Server is working</h1>");
});
app.use("/auth", userRoute);
app.use("/charities", charityRoute);

(async () => {
  try {
    await sequelize.authenticate();

    await sequelize.sync();
    const queryInterface = sequelize.getQueryInterface();
    const charityTable = Charity.getTableName();
    const charityColumns = await queryInterface.describeTable(charityTable);
    if (!Object.prototype.hasOwnProperty.call(charityColumns, "imagePath")) {
      await queryInterface.addColumn(charityTable, "imagePath", {
        type: DataTypes.STRING(255),
        allowNull: true,
      });
    }

    const userTable = User.getTableName();
    const userColumns = await sequelize
      .getQueryInterface()
      .describeTable(userTable);
    if (!Object.prototype.hasOwnProperty.call(userColumns, "isActive")) {
      await sequelize.getQueryInterface().addColumn(userTable, "isActive", {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      });
    }
    const donationTable = Donation.getTableName();
    const donationColumns = await queryInterface.describeTable(donationTable);
    const donationColumnDefinitions = {
      charityId: { type: DataTypes.UUID, allowNull: true },
      projectId: { type: DataTypes.UUID, allowNull: true },
      paymentOrderId: { type: DataTypes.STRING(50), allowNull: true },
      paymentId: { type: DataTypes.STRING(50), allowNull: true },
    };
    for (const [column, definition] of Object.entries(
      donationColumnDefinitions,
    )) {
      if (!Object.prototype.hasOwnProperty.call(donationColumns, column)) {
        await queryInterface.addColumn(donationTable, column, definition);
      }
    }
    const donationIndexes = await queryInterface.showIndex(donationTable);
    if (
      !donationIndexes.some(
        (index) => index.name === "donations_payment_order_id_unique",
      )
    ) {
      await queryInterface.addIndex(donationTable, ["paymentOrderId"], {
        unique: true,
        name: "donations_payment_order_id_unique",
      });
    }
    if (
      !donationIndexes.some(
        (index) => index.name === "donations_payment_id_unique",
      )
    ) {
      await queryInterface.addIndex(donationTable, ["paymentId"], {
        unique: true,
        name: "donations_payment_id_unique",
      });
    }

    app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });
  } catch (error) {
    console.log(error);
  }
})();
