import crypto from "crypto";
import userModel from "../Model/userModel.js";
import { creditEarning } from "../Utils/walletService.js";

// Offerwall server-to-server postback.
// Security: HMAC-SHA256 signature over `${provider}:${txId}:${amountKobo}:${userId}`
// using OFFERWALL_SECRET. Idempotent on provider+providerTxId.
export const postback = async (req, res, next) => {
  try {
    const secret = process.env.OFFERWALL_SECRET;
    if (!secret) {
      return res.status(503).json({ success: false, message: "Offerwall not configured" });
    }

    const { provider, txId, amountKobo, userId, signature } = req.body || {};
    if (!provider || !txId || !amountKobo || !userId || !signature) {
      return res.status(400).json({ success: false, message: "Missing fields" });
    }

    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${provider}:${txId}:${amountKobo}:${userId}`)
      .digest("hex");

    const a = Buffer.from(String(expected));
    const b = Buffer.from(String(signature));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ success: false, message: "Invalid signature" });
    }

    const user = await userModel.findById(userId);
    if (!user || user.status !== "user" && user.role !== "admin") {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (user.status === "banned") {
      return res.status(403).json({ success: false, message: "User suspended" });
    }

    const earning = await creditEarning({
      user: userId,
      amountKobo,
      source: "offerwall",
      provider: String(provider).toLowerCase(),
      providerTxId: String(txId),
      description: `Offerwall credit (${provider})`,
    });

    if (!earning) {
      return res.json({ success: true, message: "Already processed" });
    }

    return res.status(201).json({ success: true, message: "Credited", data: { earningId: earning._id } });
  } catch (err) {
    next(err);
  }
};
