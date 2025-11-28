// routes/auth.routes.js
// Routes d'authentification : signup, verify-email, resend-otp, forgot-password, reset-password

import express from "express";

// Import des contrôleurs (le fichier controller contient signup, verifyEmail, resendOtp, forgotPassword, resetPassword)
import {
  signup,
  verifyEmail,
  resendOtp,
  forgotPassword,
  resetPassword,
  login,
  logout,
} from "../controllers/auth.controller.js";


// Middleware existants
import { otpLimiter } from "../middleware/otpLimiter.js";
import { signupRules, forgotPasswordRules, validateRequest } from "../middleware/validators.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// Route POST /api/auth/signup
// - Limiter d'IP appliqué (otpLimiter)
// - Validation via signupRules puis validateRequest
router.post("/signup", otpLimiter, signupRules, validateRequest, signup);

// Route POST /api/auth/verify-email
// - Vérifie le code OTP envoyé par mail (body: { email, code })
router.post("/verify-email", verifyEmail);

// Route POST /api/auth/resend-otp
// - Permet de redemander un OTP pour un PendingUser existant
// - Applique otpLimiter pour éviter abus
router.post("/resend-otp", otpLimiter, resendOtp);

// ==============================
// LOGIN - NEW
// ==============================
router.post("/login", login);

// ==============================
// LOGOUT - NEW (protected route)
// ==============================
router.post("/logout", authMiddleware, logout);

// Route POST /api/auth/forgot-password
// - Limiter + validation
router.post("/forgot-password", otpLimiter, forgotPasswordRules, validateRequest, forgotPassword);

// Route POST /api/auth/reset-password/:token
// - Réinitialisation effective du mot de passe
router.post("/reset-password/:token", resetPassword);

export default router;
