// middleware/validators.js
import { body, validationResult } from "express-validator";

/**
 * Règles pour signup
 */
export const signupRules = [
  body("email").isEmail().withMessage("Email invalide"),
  body("password").isLength({ min: 6 }).withMessage("Mot de passe min 6 caractères"),
  body("nom").notEmpty().withMessage("Nom requis"),
  body("prénom").notEmpty().withMessage("Prénom requis"),
  body("numero").notEmpty().withMessage("Numéro requis"),
];

/**
 * Règles pour forgot-password
 */
export const forgotPasswordRules = [
  body("email").isEmail().withMessage("Email invalide"),
];

/**
 * Helper pour renvoyer les erreurs de validation
 */
export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  next();
};
