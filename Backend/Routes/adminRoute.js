import express from "express";
import {
  stats,
  listUsers,
  toggleUserStatus,
  toggleVerified,
  createTask,
  listAllTasks,
  updateTask,
  listSubmissions,
  reviewSubmission,
  listWithdrawals,
  reviewWithdrawal,
  manualCredit,
} from "../Controller/adminController.js";
import authMiddleware from "../Middleware/authMiddleware.js";
import adminMiddleware from "../Middleware/adminMiddleware.js";

const r = express.Router();

r.use(authMiddleware, adminMiddleware);

r.get("/stats", stats);

r.get("/users", listUsers);
r.patch("/users/:id/status", toggleUserStatus);
r.patch("/users/:id/verified", toggleVerified);

r.get("/tasks", listAllTasks);
r.post("/tasks", createTask);
r.patch("/tasks/:id", updateTask);

r.get("/submissions", listSubmissions);
r.post("/submissions/:id/review", reviewSubmission);

r.get("/withdrawals", listWithdrawals);
r.post("/withdrawals/:id/review", reviewWithdrawal);

r.post("/credit", manualCredit);

export default r;
