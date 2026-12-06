import Earning from "../Model/earningModel.js";
import Withdrawal from "../Model/withdrawalModel.js";

export const UNLOCK_DAYS = parseInt(process.env.UNLOCK_DAYS || "31", 10);
export const MIN_WITHDRAWAL_KOBO = parseInt(process.env.MIN_WITHDRAWAL_KOBO || "500000", 10);

// Lazily flip due earnings locked -> available (no cron needed for MVP)
export const flipDueEarnings = async (userId = null) => {
  const match = { status: "locked", unlockAt: { $lte: new Date() } };
  if (userId) match.user = userId;
  await Earning.updateMany(match, { $set: { status: "available" } });
};

// Credit an earning as LOCKED (unlocks after UNLOCK_DAYS).
// Idempotent when provider+providerTxId supplied (offerwall postbacks).
export const creditEarning = async ({
  user,
  amountKobo,
  source,
  provider = "",
  providerTxId = "",
  description = "",
  task = null,
  unlockDays = UNLOCK_DAYS,
  meta = {},
}) => {
  const amount = Math.round(Number(amountKobo));
  if (!Number.isFinite(amount) || amount < 1) throw Object.assign(new Error("Invalid amount"), { status: 400 });

  const unlockAt = new Date(Date.now() + unlockDays * 24 * 60 * 60 * 1000);

  try {
    return await Earning.create({
      user,
      amountKobo: amount,
      source,
      provider,
      providerTxId,
      description,
      task,
      unlockAt,
      status: "locked",
      meta,
    });
  } catch (err) {
    if (err.code === 11000) return null; // duplicate provider tx — already credited
    throw err;
  }
};

// Balance math: available = unlocked earnings - ALL non-rejected withdrawal requests
// (requested money is reserved immediately so it can't be double-spent;
//  rejected/cancelled requests drop out of the equation and come back automatically)
export const getBalance = async (userId) => {
  await flipDueEarnings(userId);

  const [earnedAgg, withdrawalAgg] = await Promise.all([
    Earning.aggregate([
      { $match: { user: new (await import("mongoose")).Types.ObjectId(userId), status: { $ne: "reversed" } } },
      { $group: { _id: "$status", total: { $sum: "$amountKobo" } } },
    ]),
    Withdrawal.aggregate([
      { $match: { user: new (await import("mongoose")).Types.ObjectId(userId), status: { $in: ["pending", "approved", "paid"] } } },
      { $group: { _id: "$status", total: { $sum: "$amountKobo" } } },
    ]),
  ]);

  const byStatus = Object.fromEntries(earnedAgg.map((r) => [r._id, r.total]));
  const withdrawnByStatus = Object.fromEntries(withdrawalAgg.map((r) => [r._id, r.total]));

  const totalEarnedKobo = (byStatus.locked || 0) + (byStatus.available || 0);
  const lockedKobo = byStatus.locked || 0;
  const reservedKobo = (withdrawnByStatus.pending || 0) + (withdrawnByStatus.approved || 0);
  const paidKobo = withdrawnByStatus.paid || 0;
  const availableKobo = (byStatus.available || 0) - reservedKobo;

  return {
    totalEarnedKobo,
    lockedKobo,
    availableKobo: Math.max(availableKobo, 0),
    reservedKobo,
    paidKobo,
    minWithdrawalKobo: MIN_WITHDRAWAL_KOBO,
    unlockDays: UNLOCK_DAYS,
  };
};
