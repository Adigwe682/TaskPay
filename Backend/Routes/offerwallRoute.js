import express from "express";
import { postback } from "../Controller/offerwallController.js";

const r = express.Router();

r.post("/postback", postback);

export default r;
