import express from "express";
import { getGuidance } from "../controllers/guidance.controller.js";

const router = express.Router();

router.post("/", getGuidance);

export default router;