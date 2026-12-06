import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "user"], default: "user" },
    status: { type: String, enum: ["active", "banned"], default: "active" },
    country: { type: String, default: "NG" },
    lastLoginIp: { type: String, default: "" },
    // Home-office requirements from job-style verification (Phase 2)
    verified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.index({ createdAt: -1 });

export default mongoose.model("User", userSchema);
