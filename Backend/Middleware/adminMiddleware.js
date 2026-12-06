import userModel from "../Model/userModel.js";

const adminMiddleware = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.user).select("role status");
    if (!user) return res.status(401).json({ success: false, message: "User not found" });
    if (user.role !== "admin") return res.status(403).json({ success: false, message: "Admin access required" });
    if (user.status === "banned") return res.status(403).json({ success: false, message: "Account suspended" });
    next();
  } catch {
    return res.status(500).json({ success: false, message: "Authorization check failed" });
  }
};

export default adminMiddleware;
