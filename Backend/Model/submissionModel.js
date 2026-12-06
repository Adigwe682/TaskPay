import mongoose from "mongoose";

// User proof submissions for admin-created tasks.
// One submission per user per task (unique index below).
const submissionSchema = new mongoose.Schema(
  {
    task: { type: mongoose.Schema.Types.ObjectId, ref: "Task", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    proofText: { type: String, default: "", maxlength: 1000 },
    proofUrl: { type: String, default: "", maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reviewNote: { type: String, default: "", maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    earning: { type: mongoose.Schema.Types.ObjectId, ref: "Earning", default: null },
  },
  { timestamps: true }
);

submissionSchema.index({ task: 1, user: 1 }, { unique: true });

export default mongoose.model("Submission", submissionSchema);
