import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import userModel from "../Model/userModel.js";
import crypto from "crypto";

// Generates a strong password, updates the live admin, prints it once.
async function main() {
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });

  // 17-char unambiguous password (no 0/O/1/l/I)
  const abc = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const sym = "!@#%+=";
  let pw = "";
  for (let i = 0; i < 12; i++) pw += abc[crypto.randomInt(abc.length)];
  for (let i = 0; i < 3; i++) pw += sym[crypto.randomInt(sym.length)];
  // shuffle
  pw = pw.split("").sort(() => crypto.randomInt(3) - 1).join("");

  const email = (process.env.ADMIN_EMAIL || "admin@taskpay.local").toLowerCase();
  const existing = await userModel.findOne({ email });
  if (!existing) {
    console.log("ERROR: admin not found:", email);
    process.exit(1);
  }
  existing.password = await bcrypt.hash(pw, 10);
  await existing.save();
  console.log("ADMIN_PASSWORD_UPDATED");
  console.log(pw);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error("Failed:", e.message);
  process.exit(1);
});
