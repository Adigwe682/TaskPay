import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import userModel from "../Model/userModel.js";

const signToken = (userId) => jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }
    const exists = await userModel.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ success: false, message: "An account with this email already exists" });

    const hashed = await bcrypt.hash(password, 10);
    const user = await userModel.create({
      name,
      email: email.toLowerCase(),
      password: hashed,
      lastLoginIp: req.ip || "",
    });

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: { token: signToken(user._id), user: publicUser(user) },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await userModel.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ success: false, message: "Invalid email or password" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ success: false, message: "Invalid email or password" });

    if (user.status === "banned") {
      return res.status(403).json({ success: false, message: "This account has been suspended" });
    }

    user.lastLoginIp = req.ip || "";
    await user.save({ validateBeforeSave: false });

    return res.json({
      success: true,
      message: "Login successful",
      data: { token: signToken(user._id), user: publicUser(user) },
    });
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await userModel.findById(req.user).select("name email role status createdAt");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    return res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
};
