import mongoose from "mongoose";

// Tasks shown on the wall. Offerwall tasks arrive via postback instead,
// but admin-created tasks (social follows, signups, data jobs) live here.
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 2000 },
    instructions: { type: String, default: "", maxlength: 2000 },
    category: {
      type: String,
      enum: ["social", "signup", "survey", "data", "test", "other"],
      default: "other",
      index: true,
    },
    payoutKobo: { type: Number, required: true, min: 1 },
    capacity: { type: Number, default: 0 },          // 0 = unlimited
    completedCount: { type: Number, default: 0 },
    status: { type: String, enum: ["open", "paused", "closed"], default: "open", index: true },
    requiresProof: { type: Boolean, default: true },
    proofHint: { type: String, default: "", maxlength: 300 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    unlockDays: { type: Number, default: 31 },       // per-task lock override
  },
  { timestamps: true }
);

export default mongoose.model("Task", taskSchema);
