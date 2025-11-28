import express from "express";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

router.get("/protected", authMiddleware, (req, res) => {
  // req.userId est disponible grâce au middleware
  res.json({ success: true, message: "Route protégée accessible", userId: req.userId });
});

export default router;
