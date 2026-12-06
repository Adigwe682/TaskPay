import mongoose from "mongoose";

const withdrawalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amountKobo: { type: Number, required: true, min: 1 },
    accountName: { type: String, required: true, trim: true, maxlength: 80 },
    accountNumber: { type: String, required: true, trim: true, minlength: 6, maxlength: 20 },
    bank: { type: String, required: true, trim: true, maxlength: 80 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "paid"],
      default: "pending",
      index: true,
    },
    reviewNote: { type: String, default: "", maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    paidAt: { type: Date, default: null },
    reference: { type: String, default: "", index: true },
  },
  { timestamps: true }
);

export default mongoose.model("Withdrawal", withdrawalSchema);
