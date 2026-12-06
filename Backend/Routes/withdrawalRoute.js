import express from "express";
import { requestWithdrawal, myWithdrawals, cancelWithdrawal } from "../Controller/withdrawalController.js";
import authMiddleware from "../Middleware/authMiddleware.js";

const r = express.Router();

r.post("/", authMiddleware, requestWithdrawal);
r.get("/", authMiddleware, myWithdrawals);
r.delete("/:id", authMiddleware, cancelWithdrawal);

export default r;
