import Task from "../Model/taskModel.js";
import Submission from "../Model/submissionModel.js";

export const listTasks = async (req, res, next) => {
  try {
    const [tasks, mySubs] = await Promise.all([
      Task.find({ status: { $in: ["open", "paused"] } })
        .sort({ createdAt: -1 })
        .select("title description instructions category payoutKobo capacity completedCount status requiresProof proofHint unlockDays"),
      Submission.find({ user: req.user, status: { $in: ["pending", "approved"] } }).select("task status"),
    ]);

    const subMap = Object.fromEntries(mySubs.map((s) => [String(s.task), s.status]));

    const data = tasks.map((t) => ({
      id: t._id,
      title: t.title,
      description: t.description,
      instructions: t.instructions,
      category: t.category,
      payoutKobo: t.payoutKobo,
      capacity: t.capacity,
      completedCount: t.completedCount,
      status: t.status,
      requiresProof: t.requiresProof,
      proofHint: t.proofHint,
      unlockDays: t.unlockDays,
      myStatus: subMap[String(t._id)] || null,
      full: t.capacity > 0 && t.completedCount >= t.capacity,
    }));

    return res.json({ success: true, data: { tasks: data } });
  } catch (err) {
    next(err);
  }
};

export const submitProof = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { proofText = "", proofUrl = "" } = req.body;

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    if (task.status !== "open") return res.status(400).json({ success: false, message: "This task is not accepting submissions" });
    if (task.capacity > 0 && task.completedCount >= task.capacity) {
      return res.status(409).json({ success: false, message: "This task is full" });
    }
    if (task.requiresProof && !proofText.trim() && !proofUrl.trim()) {
      return res.status(400).json({ success: false, message: "Proof is required for this task" });
    }

    const exists = await Submission.findOne({ task: id, user: req.user, status: { $in: ["pending", "approved"] } });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: exists.status === "pending" ? "You already submitted this task, awaiting review" : "You already completed this task",
      });
    }

    const submission = await Submission.create({
      task: id,
      user: req.user,
      proofText: proofText.trim(),
      proofUrl: proofUrl.trim(),
    });

    return res.status(201).json({
      success: true,
      message: "Submission received, awaiting review",
      data: { id: submission._id },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "You already submitted this task" });
    }
    next(err);
  }
};

export const mySubmissions = async (req, res, next) => {
  try {
    const items = await Submission.find({ user: req.user })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("task", "title payoutKobo")
      .select("task status reviewNote createdAt");
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
};
