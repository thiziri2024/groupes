// controllers/auth.controller.js
// UPDATED: Added LOGIN endpoint + kept all existing functionality

import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";

import { User } from "../models/User.model.js";
import { PendingUser } from "../models/PendingUser.model.js";

import {
  sendVerificationEmail,
  sendResetPasswordEmail,
  sendResetSuccessEmail,
} from "../mail/mail.service.js";

dotenv.config();

const OTP_TTL = Number(process.env.OTP_TTL || 300);

function generateNumericOtp(length = 6) {
  const digits = "0123456789";
  let otp = "";
  for (let i = 0; i < length; i++) otp += digits[Math.floor(Math.random() * 10)];
  return otp;
}

function hashStr(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * SIGNUP
 * Body: { email, password, nom, prénom, numero }
 */
export const signup = async (req, res) => {
  try {
    const { email, password, nom, prénom, numero } = req.body;

    if (!email || !password || !nom || !prénom || !numero) {
      return res.status(400).json({ success: false, message: "Tous les champs sont requis" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: "Email déjà utilisé" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const otpPlain = generateNumericOtp(Number(process.env.OTP_LENGTH || 6));
    const otpHashed = hashStr(otpPlain);
    const otpExpiry = Date.now() + OTP_TTL * 1000;

    await PendingUser.findOneAndUpdate(
      { email },
      {
        email,
        password: hashedPassword,
        nom,
        prénom,
        numero,
        verificationToken: otpHashed,
        verificationTokenExpiresAt: otpExpiry,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await sendVerificationEmail(email, otpPlain);

    return res.status(201).json({
      success: true,
      message: "Inscription enregistrée. Un code OTP a été envoyé à ton email.",
    });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * VERIFY EMAIL
 * Body: { email, code }
 */
export const verifyEmail = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ success: false, message: "Email et code requis" });
    }

    const pending = await PendingUser.findOne({ email });
    if (!pending) {
      return res.status(400).json({ success: false, message: "Aucune inscription en attente trouvée" });
    }

    if (!pending.verificationToken || !pending.verificationTokenExpiresAt || Date.now() > pending.verificationTokenExpiresAt) {
      await PendingUser.deleteOne({ email });
      return res.status(400).json({ success: false, message: "Code invalide ou expiré" });
    }

    const codeHash = hashStr(code);
    if (codeHash !== pending.verificationToken) {
      return res.status(401).json({ success: false, message: "Code invalide" });
    }

    const newUser = new User({
      email: pending.email,
      password: pending.password,
      nom: pending.nom,
      prénom: pending.prénom,
      numero: pending.numero,
      isVerified: true,
      lastLogin: Date.now(),
    });
    await newUser.save();

    await PendingUser.deleteOne({ email });

    const token = jwt.sign(
      { id: newUser._id, email: newUser.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "7d" }
    );

    return res.status(201).json({
      success: true,
      message: "Email vérifié, compte activé",
      token,
      user: {
        id: newUser._id,
        email: newUser.email,
        nom: newUser.nom,
        prénom: newUser.prénom,
        numero: newUser.numero,
      },
    });
  } catch (err) {
    console.error("verifyEmail error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * LOGIN - NEW ENDPOINT
 * Body: { email, password }
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email et mot de passe requis" });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: "Email ou mot de passe incorrect" });
    }

    // Check if verified
    if (!user.isVerified) {
      return res.status(403).json({ 
        success: false, 
        message: "Compte non vérifié. Vérifie ton email." 
      });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Email ou mot de passe incorrect" });
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save();

    // Generate JWT
    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Connexion réussie",
      token,
      user: {
        id: user._id,
        email: user.email,
        nom: user.nom,
        prénom: user.prénom,
        numero: user.numero,
        username: user.username,
        profilePic: user.profilePic,
        status: user.status,
        bio: user.bio,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * RESEND OTP
 * Body: { email }
 */
export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email requis" });

    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser.isVerified) {
      return res.status(400).json({ success: false, message: "Compte déjà vérifié" });
    }

    const pending = await PendingUser.findOne({ email });
    if (!pending) {
      return res.status(400).json({ success: false, message: "Aucune inscription en attente trouvée. Inscris-toi d'abord." });
    }

    const otpPlain = generateNumericOtp(Number(process.env.OTP_LENGTH || 6));
    const otpHashed = hashStr(otpPlain);
    const otpExpiry = Date.now() + OTP_TTL * 1000;

    pending.verificationToken = otpHashed;
    pending.verificationTokenExpiresAt = otpExpiry;
    await pending.save();

    await sendVerificationEmail(email, otpPlain);

    return res.status(200).json({ success: true, message: "Nouveau code OTP envoyé." });
  } catch (err) {
    console.error("resendOtp error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * FORGOT PASSWORD
 * Body: { email }
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: "Email requis" });

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ success: false, message: "Utilisateur introuvable" });

    const resetToken = crypto.randomBytes(20).toString("hex");
    const resetTokenHash = hashStr(resetToken);
    const resetExpires = Date.now() + 60 * 60 * 1000;

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpiresAt = resetExpires;
    await user.save();

    const resetURL = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
    await sendResetPasswordEmail(email, resetURL);

    return res.status(200).json({ success: true, message: "Email de réinitialisation envoyé" });
  } catch (err) {
    console.error("forgotPassword error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * RESET PASSWORD
 * Route: POST /reset-password/:token
 * Body: { password }
 */
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;
    if (!token || !password) return res.status(400).json({ success: false, message: "Token et password requis" });

    const tokenHash = hashStr(token);

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpiresAt: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ success: false, message: "Token invalide ou expiré" });

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiresAt = undefined;
    await user.save();

    await sendResetSuccessEmail(user.email);

    return res.status(200).json({ success: true, message: "Mot de passe réinitialisé avec succès" });
  } catch (err) {
    console.error("resetPassword error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * LOGOUT - NEW ENDPOINT (optional, mainly for clearing server-side sessions if needed)
 * For JWT, logout is usually handled client-side by removing the token
 */
export const logout = async (req, res) => {
  try {
    // If you were using sessions or refresh tokens, you'd invalidate them here
    // For now, just send success response
    return res.status(200).json({ 
      success: true, 
      message: "Déconnexion réussie" 
    });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};