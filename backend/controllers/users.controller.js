import * as usersService from "../services/users.service.js";
import { 
  sendEmailChangeVerification, 
  sendEmailChangeSuccess 
} from "../mail/mail.service.js";
import bcrypt from "bcryptjs";

export const searchUsers = async (req, res) => {
  try {
    const users = await usersService.searchUsers(req.query.q);
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message });
  }
};

export const getMyProfile = async (req, res) => {
  try {
    const profile = await usersService.getUserById(req.user._id);
    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message });
  }
};

export const getUserProfile = async (req, res) => {
  try {
    const user = await usersService.getUserById(req.params.userId);
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const updatedUser = await usersService.updateUserProfile(
      req.user._id,
      req.body
    );
    res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message });
  }
};

// ✅ UPDATE PASSWORD WITH VALIDATION
export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Tous les champs sont requis"
      });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "Les nouveaux mots de passe ne correspondent pas"
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Le mot de passe doit contenir au moins 6 caractères"
      });
    }

    const result = await usersService.updateUserPassword(
      req.user._id,
      currentPassword,
      newPassword
    );

    res.json({ success: true, message: "Mot de passe mis à jour avec succès" });
  } catch (err) {
    console.error(err);
    res.status(err.status || 500).json({ 
      success: false, 
      message: err.message || "Erreur serveur" 
    });
  }
};

// ✅ INITIATE EMAIL CHANGE PROCESS
export const initiateEmailChange = async (req, res) => {
  try {
    const { newEmail, currentPassword } = req.body;

    if (!newEmail || !currentPassword) {
      return res.status(400).json({
        success: false,
        message: "Nouvel email et mot de passe actuel requis"
      });
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({
        success: false,
        message: "Format d'email invalide"
      });
    }

    const result = await usersService.initiateEmailChange(
      req.user._id,
      currentPassword,
      newEmail
    );

    // Send verification email to the new address
    await sendEmailChangeVerification(req.user.email, newEmail, result.otp);

    res.json({ 
      success: true, 
      message: "Code de vérification envoyé à votre nouvelle adresse email" 
    });
  } catch (err) {
    console.error("Erreur initiation changement email:", err);
    res.status(err.status || 500).json({ 
      success: false, 
      message: err.message || "Erreur serveur" 
    });
  }
};

// ✅ VERIFY EMAIL CHANGE
export const verifyEmailChange = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Code de vérification requis"
      });
    }

    const result = await usersService.verifyEmailChange(req.user._id, code);

    // Send success notifications to both old and new email
    await sendEmailChangeSuccess(result.oldEmail, result.newEmail);

    res.json({ 
      success: true, 
      message: result.message,
      user: {
        email: result.newEmail
      }
    });
  } catch (err) {
    console.error("Erreur vérification changement email:", err);
    res.status(err.status || 500).json({ 
      success: false, 
      message: err.message || "Erreur serveur" 
    });
  }
};

// ✅ UPDATE USER STATUS
export const updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["En ligne", "Occupé", "Hors ligne"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Statut invalide. Choisissez: En ligne, Occupé ou Hors ligne",
      });
    }

    const updatedUser = await usersService.updateUserStatus(
      req.user._id,
      status
    );
    res.json({ success: true, user: updatedUser });
  } catch (err) {
    console.error("Erreur update status:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
};

// ✅ GET CONTACTS STATUS
export const getContactsStatus = async (req, res) => {
  try {
    const contactsWithStatus = await usersService.getContactsStatus(
      req.user._id
    );
    res.json({ success: true, contacts: contactsWithStatus });
  } catch (err) {
    console.error("Erreur get contacts status:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
};