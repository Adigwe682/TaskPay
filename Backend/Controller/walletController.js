import Earning from "../Model/earningModel.js";
import { getBalance } from "../Utils/walletService.js";

export const balance = async (req, res, next) => {
  try {
    const data = await getBalance(req.user);
    return res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

export const earnings = async (req, res, next) => {
  try {
    await getBalance(req.user); // trigger lock flip first
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const skip = Math.max(parseInt(req.query.skip, 10) || 0, 0);
    const filter = { user: req.user, status: { $ne: "reversed" } };

    const [items, total] = await Promise.all([
      Earning.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select("amountKobo source provider description status unlockAt createdAt"),
      Earning.countDocuments(filter),
    ]);

    return res.json({ success: true, data: { items, total } });
  } catch (err) {
    next(err);
  }
};
