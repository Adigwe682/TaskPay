import express from "express";
import { listTasks, submitProof, mySubmissions } from "../Controller/taskController.js";
import authMiddleware from "../Middleware/authMiddleware.js";

const r = express.Router();

r.get("/", authMiddleware, listTasks);
r.get("/submissions", authMiddleware, mySubmissions);
r.post("/:id/submit", authMiddleware, submitProof);

export default r;
