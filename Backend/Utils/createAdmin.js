import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import userModel from "../Model/userModel.js";

// Usage: npm run seed:admin
const EMAIL = process.env.ADMIN_EMAIL || "admin@taskpay.local";
const PASSWORD = process.env.ADMIN_PASSWORD;
if (!PASSWORD) {
  console.error("ADMIN_PASSWORD env var is required. Generate one, e.g.:\n  node -e \"console.log(require('crypto').randomBytes(12).toString('base64url'))\"");
  process.exit(1);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const existing = await userModel.findOne({ email: EMAIL.toLowerCase() });
  if (existing) {
    console.log("Admin already exists:", existing.email);
  } else {
    await userModel.create({
      name: "TaskPay Admin",
      email: EMAIL.toLowerCase(),
      password: await bcrypt.hash(PASSWORD, 10),
      role: "admin",
    });
    console.log("Admin created:", EMAIL);
    console.log("Password:", PASSWORD, "(change it after first login)");
  }
  await mongoose.disconnect();
  console.log("Done.");
}

main().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
