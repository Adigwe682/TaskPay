import express from "express";
import { balance, earnings } from "../Controller/walletController.js";
import authMiddleware from "../Middleware/authMiddleware.js";

const r = express.Router();

r.get("/balance", authMiddleware, balance);
r.get("/earnings", authMiddleware, earnings);

export default r;
