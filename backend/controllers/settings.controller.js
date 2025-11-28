import { UserSettings } from "../models/UserSettings.model.js";
import { User } from "../models/User.model.js";

// ✅ GET USER SETTINGS
export const getUserSettings = async (req, res) => {
  try {
    let settings = await UserSettings.findOne({ id_user: req.user._id });
    
    // Create default settings if they don't exist
    if (!settings) {
      settings = await UserSettings.create({
        id_user: req.user._id,
        theme: "light",
        language: "fr",
        notifications: true
      });
    }

    res.json({ success: true, settings });
  } catch (err) {
    console.error("❌ Erreur getUserSettings:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

// ✅ UPDATE USER SETTINGS
export const updateUserSettings = async (req, res) => {
  try {
    const { theme, language, notifications } = req.body;

    const updateData = {};
    if (theme !== undefined) updateData.theme = theme;
    if (language !== undefined) updateData.language = language;
    if (notifications !== undefined) updateData.notifications = notifications;

    const settings = await UserSettings.findOneAndUpdate(
      { id_user: req.user._id },
      updateData,
      { new: true, upsert: true }
    );

    res.json({ success: true, settings });
  } catch (err) {
    console.error("❌ Erreur updateUserSettings:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

// ✅ UPDATE LANGUAGE
export const updateLanguage = async (req, res) => {
  try {
    const { language } = req.body;
    
    if (!['en', 'fr'].includes(language)) {
      return res.status(400).json({
        success: false,
        message: "Langue non supportée. Choisissez 'fr' ou 'en'"
      });
    }

    const settings = await UserSettings.findOneAndUpdate(
      { id_user: req.user._id },
      { language },
      { new: true, upsert: true }
    );

    res.json({ 
      success: true, 
      message: "Langue mise à jour avec succès",
      settings 
    });
  } catch (err) {
    console.error("❌ Erreur updateLanguage:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};