import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import upload from "../middleware/uploadMiddleware.js";
import { createInterview } from "../controllers/interviewController.js";

const router = express.Router();

router.post(
  "/create",
  authMiddleware,
  upload.single("resume"),
  createInterview
);

export default router;