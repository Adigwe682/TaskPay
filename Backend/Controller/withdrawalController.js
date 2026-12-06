import Withdrawal from "../Model/withdrawalModel.js";
import { getBalance, MIN_WITHDRAWAL_KOBO } from "../Utils/walletService.js";

export const requestWithdrawal = async (req, res, next) => {
  try {
    const { amountKobo, accountName, accountNumber, bank } = req.body;
    const amount = Math.round(Number(amountKobo));

    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ success: false, message: "Enter a valid amount" });
    }
    if (amount < MIN_WITHDRAWAL_KOBO) {
      const minNaira = MIN_WITHDRAWAL_KOBO / 100;
      return res.status(400).json({ success: false, message: `Minimum withdrawal is ₦${minNaira.toLocaleString()}` });
    }
    if (!accountName?.trim() || !accountNumber?.trim() || !bank?.trim()) {
      return res.status(400).json({ success: false, message: "Account name, number and bank are required" });
    }

    const balance = await getBalance(req.user);
    if (amount > balance.availableKobo) {
      return res.status(409).json({ success: false, message: "Insufficient available balance (locked earnings cannot be withdrawn)" });
    }

    // Reserve the money immediately by creating the pending request
    const withdrawal = await Withdrawal.create({
      user: req.user,
      amountKobo: amount,
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      bank: bank.trim(),
      reference: "TP-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase(),
    });

    return res.status(201).json({
      success: true,
      message: "Withdrawal request submitted, you will be paid after review",
      data: { id: withdrawal._id, reference: withdrawal.reference, status: withdrawal.status },
    });
  } catch (err) {
    next(err);
  }
};

export const myWithdrawals = async (req, res, next) => {
  try {
    const items = await Withdrawal.find({ user: req.user })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("amountKobo status accountName accountNumber bank reference reviewNote createdAt paidAt");
    return res.json({ success: true, data: { items } });
  } catch (err) {
    next(err);
  }
};

export const cancelWithdrawal = async (req, res, next) => {
  try {
    const w = await Withdrawal.findOne({ _id: req.params.id, user: req.user });
    if (!w) return res.status(404).json({ success: false, message: "Request not found" });
    if (w.status !== "pending") {
      return res.status(400).json({ success: false, message: "Only pending requests can be cancelled" });
    }
    w.status = "rejected";
    w.reviewNote = "Cancelled by user";
    await w.save();
    return res.json({ success: true, message: "Request cancelled, funds returned to your available balance" });
  } catch (err) {
    next(err);
  }
};
