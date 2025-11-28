// middleware/otpLimiter.js
import rateLimit from "express-rate-limit";

/**
 * Limiter pour endpoints sensibles (signup/fogot-password).
 * Empêche un IP d'appeler l'endpoint trop souvent.
 */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,                   // max 5 requêtes par fenêtre
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Trop de tentatives. Réessaye dans 15 minutes." },
});
