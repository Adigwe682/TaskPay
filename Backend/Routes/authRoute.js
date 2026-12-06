import express from "express";
import { register, login, me } from "../Controller/authController.js";
import authMiddleware from "../Middleware/authMiddleware.js";
import { authLimiter } from "../Middleware/rateLimiter.js";

const r = express.Router();

r.post("/register", authLimiter, register);
r.post("/login", authLimiter, login);
r.get("/me", authMiddleware, me);

export default r;
