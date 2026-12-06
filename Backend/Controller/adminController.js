import mongoose from "mongoose";
import userModel from "../Model/userModel.js";
import earningModel from "../Model/earningModel.js";
import withdrawalModel from "../Model/withdrawalModel.js";
import taskModel from "../Model/taskModel.js";
import submissionModel from "../Model/submissionModel.js";
import { creditEarning, flipDueEarnings, UNLOCK_DAYS } from "../Utils/walletService.js";

const oid = (id) => new mongoose.Types.ObjectId(id);

// ---------- Dashboard stats ----------
export const stats = async (req, res, next) => {
  try {
    await flipDueEarnings();

    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const [users, openTasks, pendingSubs, pendingWds, earnedAgg, paidAgg, todayEarned] = await Promise.all([
      userModel.countDocuments({ role: "user" }),
      taskModel.countDocuments({ status: "open" }),
      submissionModel.countDocuments({ status: "pending" }),
      withdrawalModel.countDocuments({ status: "pending" }),
      earningModel.aggregate([
        { $match: { status: { $ne: "reversed" } } },
        { $group: { _id: "$status", total: { $sum: "$amountKobo" } } },
      ]),
      withdrawalModel.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, total: { $sum: "$amountKobo" } } },
      ]),
      earningModel.aggregate([
        { $match: { createdAt: { $gte: dayAgo }, status: { $ne: "reversed" } } },
        { $group: { _id: null, total: { $sum: "$amountKobo" } } },
      ]),
    ]);

    const byStatus = Object.fromEntries(earnedAgg.map((r) => [r._id, r.total]));

    return res.json({
      success: true,
      data: {
        users,
        openTasks,
        pendingSubmissions: pendingSubs,
        pendingWithdrawals: pendingWds,
        lockedKobo: byStatus.locked || 0,
        availableKobo: byStatus.available || 0,
        totalCreditedKobo: (byStatus.locked || 0) + (byStatus.available || 0),
        totalPaidKobo: paidAgg[0]?.total || 0,
        earnedLast24hKobo: todayEarned[0]?.total || 0,
        unlockDays: UNLOCK_DAYS,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ---------- Users ----------
export const listUsers = async (req, res, next) => {
  try {
    const users = await userModel
      .find({ role: "user" })
      .sort({ createdAt: -1 })
      .limit(100)
      .select("name email status verified lastLoginIp createdAt");

    const ids = users.map((u) => u._id);
    const [earned, withdrawn] = await Promise.all([
      earningModel.aggregate([
        { $match: { user: { $in: ids }, status: { $ne: "reversed" } } },
        { $group: { _id: "$user", total: { $sum: "$amountKobo" } } },
      ]),
      withdrawalModel.aggregate([
        { $match: { user: { $in: ids }, status: { $in: ["pending", "approved", "paid"] } } },
        { $group: { _id: "$user", total: { $sum: "$amountKobo" } } },
      ]),
    ]);
    const eMap = Object.fromEntries(earned.map((r) => [String(r._id), r.total]));
    const wMap = Object.fromEntries(withdrawn.map((r) => [String(r._id), r.total]));

    const data = users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      status: u.status,
      verified: u.verified,
      lastLoginIp: u.lastLoginIp,
      createdAt: u.createdAt,
      earnedKobo: eMap[String(u._id)] || 0,
      withdrawnKobo: wMap[String(u._id)] || 0,
    }));

    return res.json({ success: true, data: { users: data } });
  } catch (err) {
    next(err);
  }
};

export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user || user.role !== "user") return res.status(404).json({ success: false, message: "User not found" });
    user.status = user.status === "banned" ? "active" : "banned";
    await user.save({ validateBeforeSave: false });
    return res.json({ success: true, message: `User ${user.status === "banned" ? "suspended" : "reactivated"}` });
  } catch (err) {
    next(err);
  }
};

export const toggleVerified = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.params.id);
    if (!user || user.role !== "user") return res.status(404).json({ success: false, message: "User not found" });
    user.verified = !user.verified;
    await user.save({ validateBeforeSave: false });
    return res.json({ success: true, message: user.verified ? "User verified" : "Verification removed" });
  } catch (err) {
    next(err);
  }
};

// ---------- Tasks ----------
export const createTask = async (req, res, next) => {
  try {
    const { title, description, instructions = "", category = "other", payoutKobo, capacity = 0, requiresProof = true, proofHint = "", unlockDays = UNLOCK_DAYS } = req.body;
    const payout = Math.round(Number(payoutKobo));
    if (!title?.trim() || !description?.trim() || !Number.isFinite(payout) || payout < 1) {
      return res.status(400).json({ success: false, message: "Title, description and a valid payout are required" });
    }
    const task = await taskModel.create({
      title: title.trim(),
      description: description.trim(),
      instructions: String(instructions).trim(),
      category,
      payoutKobo: payout,
      capacity: Math.max(0, parseInt(capacity, 10) || 0),
      requiresProof: !!requiresProof,
      proofHint: String(proofHint).trim(),
      unlockDays: Math.max(0, parseInt(unlockDays, 10) || UNLOCK_DAYS),
      createdBy: req.user,
    });
    return res.status(201).json({ success: true, message: "Task created", data: { id: task._id } });
  } catch (err) {
    next(err);
  }
};

export const listAllTasks = async (req, res, next) => {
  try {
    const tasks = await taskModel.find().sort({ createdAt: -1 }).limit(100);
    const counts = await submissionModel.aggregate([
      { $match: { status: "pending" } },
      { $group: { _id: "$task", n: { $sum: 1 } } },
    ]);
    const cMap = Object.fromEntries(counts.map((r) => [String(r._id), r.n]));
    return res.json({
      success: true,
      data: { tasks: tasks.map((t) => ({ ...t.toObject(), pendingSubmissions: cMap[String(t._id)] || 0 })) },
    });
  } catch (err) {
    next(err);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const task = await taskModel.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: "Task not found" });
    const allowed = ["status", "title", "description", "instructions", "payoutKobo", "capacity", "proofHint", "unlockDays"];
    for (const k of allowed) if (req.body[k] !== undefined) task[k] = req.body[k];
    await task.save();
    return res.json({ success: true, message: "Task updated" });
  } catch (err) {
    next(err);
  }
};

// ---------- Submissions review ----------
export const listSubmissions = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const items = await submissionModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("task", "title payoutKobo unlockDays")
      .populate("user", "name email");
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
};

export const reviewSubmission = async (req, res, next) => {
  try {
    const { action, note = "" } = req.body;
    if (!["approve", "reject"].includes(action)) {
      return res.status(400).json({ success: false, message: "Action must be approve or reject" });
    }

    const sub = await submissionModel.findById(req.params.id).populate("task");
    if (!sub) return res.status(404).json({ success: false, message: "Submission not found" });
    if (sub.status !== "pending") return res.status(400).json({ success: false, message: "Already reviewed" });

    sub.reviewedBy = req.user;
    sub.reviewNote = String(note).slice(0, 300);

    if (action === "reject") {
      sub.status = "rejected";
      await sub.save();
      return res.json({ success: true, message: "Submission rejected" });
    }

    // Approve: credit earning as locked, bump task counter
    const earning = await creditEarning({
      user: sub.user,
      amountKobo: sub.task.payoutKobo,
      source: "task",
      provider: "admin",
      providerTxId: `sub-${sub._id}`,
      description: `Task: ${sub.task.title}`,
      task: sub.task._id,
      unlockDays: sub.task.unlockDays,
    });

    sub.status = "approved";
    sub.earning = earning?._id || null;
    await sub.save();

    await taskModel.updateOne({ _id: sub.task._id }, { $inc: { completedCount: 1 } });

    return res.json({ success: true, message: "Approved and credited (locked until unlock date)" });
  } catch (err) {
    next(err);
  }
};

// ---------- Withdrawals ----------
export const listWithdrawals = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const items = await withdrawalModel
      .find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .populate("user", "name email");
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
};

export const reviewWithdrawal = async (req, res, next) => {
  try {
    const { action, note = "" } = req.body;
    if (!["approve", "reject", "mark-paid"].includes(action)) {
      return res.status(400).json({ success: false, message: "Invalid action" });
    }

    const w = await withdrawalModel.findById(req.params.id);
    if (!w) return res.status(404).json({ success: false, message: "Request not found" });

    w.reviewedBy = req.user;
    w.reviewNote = String(note).slice(0, 300);

    if (action === "reject") {
      if (w.status === "paid") return res.status(400).json({ success: false, message: "Already paid" });
      w.status = "rejected"; // funds return to available automatically
      await w.save();
      return res.json({ success: true, message: "Rejected, funds returned to user" });
    }

    if (action === "approve") {
      if (w.status !== "pending") return res.status(400).json({ success: false, message: "Not pending" });
      w.status = "approved";
      await w.save();
      return res.json({ success: true, message: "Approved" });
    }

    // mark-paid
    if (w.status !== "approved") return res.status(400).json({ success: false, message: "Approve first" });
    w.status = "paid";
    w.paidAt = new Date();
    await w.save();
    return res.json({ success: true, message: "Marked as paid" });
  } catch (err) {
    next(err);
  }
};

// ---------- Manual credit (support / bonuses) ----------
export const manualCredit = async (req, res, next) => {
  try {
    const { userId, amountKobo, description = "", source = "adjustment", unlockDays = UNLOCK_DAYS } = req.body;
    const amount = Math.round(Number(amountKobo));
    if (!userId || !Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ success: false, message: "User and valid amount required" });
    }
    const user = await userModel.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });

    const earning = await creditEarning({
      user: userId,
      amountKobo: amount,
      source,
      provider: "admin",
      description: String(description).slice(0, 200) || "Manual credit",
      unlockDays: Math.max(0, parseInt(unlockDays, 10) || UNLOCK_DAYS),
    });

    return res.status(201).json({ success: true, message: "Credited (locked)", data: { earningId: earning?._id } });
  } catch (err) {
    next(err);
  }
};
