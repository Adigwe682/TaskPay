import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { generalLimiter, authLimiter, postbackLimiter } from "./Middleware/rateLimiter.js";
import sanitize from "./Middleware/sanitize.js";
import errorHandler from "./Middleware/errorHandler.js";
import authRoute from "./Routes/authRoute.js";
import walletRoute from "./Routes/walletRoute.js";
import taskRoute from "./Routes/taskRoute.js";
import withdrawalRoute from "./Routes/withdrawalRoute.js";
import adminRoute from "./Routes/adminRoute.js";
import offerwallRoute from "./Routes/offerwallRoute.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json({ limit: "100kb" }));
app.use(sanitize);
app.use(generalLimiter);

// Serve frontend (dev: single server on :4100)
app.use(express.static(join(__dirname, "..", "Frontend")));

// API
app.use("/api/auth", authRoute);
app.use("/api/wallet", walletRoute);
app.use("/api/tasks", taskRoute);
app.use("/api/withdrawals", withdrawalRoute);
app.use("/api/admin", authLimiter, adminRoute);
app.use("/api/offerwall", postbackLimiter, offerwallRoute);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});
app.use(errorHandler);

const PORT = process.env.PORT || 4100;

mongoose
  .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => {
    console.log("TaskPay: MongoDB connected (taskpay_db)");
    app.listen(PORT, () => console.log(`TaskPay API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error("TaskPay: DB connection failed -", err.message);
    process.exit(1);
  });
