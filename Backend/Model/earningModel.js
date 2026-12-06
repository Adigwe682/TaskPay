import mongoose from "mongoose";

// Money is stored in KOBO (integer) everywhere: 1 Naira = 100 kobo. No floats, ever.
const earningSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amountKobo: { type: Number, required: true, min: 1 },
    source: {
      type: String,
      enum: ["offerwall", "task", "survey", "referral", "adjustment"],
      required: true,
      index: true,
    },
    provider: { type: String, default: "" },       // e.g. "adgate", "ayet", "admin"
    providerTxId: { type: String, default: "" },   // offerwall transaction id (unique per provider)
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", default: null },
    description: { type: String, default: "", maxlength: 200 },
    status: {
      type: String,
      enum: ["pending", "locked", "available", "reversed"],
      default: "locked",
      index: true,
    },
    unlockAt: { type: Date, required: true, index: true },
    availableAt: { type: Date, default: null },     // when status flips locked -> available
    reversedAt: { type: Date, default: null },
    reversalReason: { type: String, default: "" },
    meta: { type: Object, default: {} },
  },
  { timestamps: true }
);

// Idempotency guard: same provider tx can only credit once
earningSchema.index({ provider: 1, providerTxId: 1 }, { unique: true, partialFilterExpression: { providerTxId: { $exists: true, $gt: "" } } });
earningSchema.index({ unlockAt: 1, status: 1 });

export default mongoose.model("Earning", earningSchema);
