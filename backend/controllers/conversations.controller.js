// backend/controllers/conversations.controller.js
import { Conversation } from "../models/Conversation.model.js";
import { Message } from "../models/Message.model.js";
import { Media } from "../models/Media.model.js";
import { getIO } from "../sockets/index.js";
import cloudinary from "../config/cloudinary.js";

export const getConversations = async (req, res) => {
  try {
    const convos = await Conversation.find({ participants: req.user._id })
      .populate("participants", "nom prénom profilePic")
      .populate({
        path: "lastMessage",
        select: "content typeMessage id_sender time",
        populate: { path: "id_sender", select: "nom prénom profilePic" },
      })
      .exec();

    res.json({ success: true, conversations: convos });
  } catch (err) {
    console.error("❌ Erreur getConversations:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findOne({
      _id: id,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "Accès non autorisé à cette conversation",
      });
    }

    // Récupérer les messages
    const messages = await Message.find({ id_conversation: id })
      .populate("id_sender", "nom prénom profilePic")
      .sort({ time: 1 })
      .lean()
      .exec();

    // Récupérer les médias associés pour chaque message
    const messagesWithMedia = await Promise.all(
      messages.map(async (message) => {
        if (message.typeMessage !== "text") {
          const media = await Media.findOne({ id_message: message._id });
          if (media) {
            message.media = media.url;
            message.fileInfo = {
              originalName: media.originalName,
              size: media.size,
              mimeType: media.mimeType,
              extension: media.extension,
            };

            // Pour les audios, récupérer la durée si disponible
            if (message.typeMessage === "audio") {
              message.duration = media.duration || 0;
            }
          }
        }
        return message;
      })
    );

    res.json({ success: true, messages: messagesWithMedia });
  } catch (err) {
    console.error("❌ Erreur getMessages:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, typeMessage } = req.body;

    const conversation = await Conversation.findOne({
      _id: id,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "Accès non autorisé à cette conversation",
      });
    }

    if (!content || content.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Le message ne peut pas être vide",
      });
    }

    const msg = new Message({
      id_conversation: id,
      id_sender: req.user._id,
      content: content.trim(),
      typeMessage: typeMessage || "text",
      time: new Date(),
    });

    await msg.save();

    await Conversation.findByIdAndUpdate(id, {
      lastMessage: msg._id,
      lastActivity: new Date(),
    });

    const populatedMsg = await msg.populate(
      "id_sender",
      "nom prénom profilePic"
    );

    // Émettre l'événement socket
    const io = getIO();
    if (io) {
      io.to(id).emit("message:receive", {
        message: populatedMsg,
        conversationId: id,
      });
    }

    res.json({ success: true, message: populatedMsg });
  } catch (err) {
    console.error("❌ Erreur sendMessage:", err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

export const sendAudioMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { duration } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Aucun fichier audio reçu",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "Accès non autorisé à cette conversation",
      });
    }

    console.log("☁️ Upload audio vers Cloudinary...", {
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      duration: duration,
    });

    // ✅ CORRECTION : FORCER LE FORMAT WEBM POUR LES AUDIOS
    const timestamp = Date.now();
    const public_id = `audio-${timestamp}`;

    // UPLOAD VERS CLOUDINARY AVEC FORMAT SPÉCIFIQUE
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "video", // Cloudinary traite les audios comme "video"
            folder: "tala/audio",
            format: "webm", // ✅ FORCER LE FORMAT WEBM
            public_id: public_id,
            // ✅ OPTIONS SPÉCIFIQUES POUR AUDIO
            audio_codec: "opus",
            bit_rate: "128k",
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(req.file.buffer);
    });

    console.log("✅ Upload Cloudinary réussi:", {
      url: uploadResult.secure_url,
      format: uploadResult.format,
      resource_type: uploadResult.resource_type,
      duration: uploadResult.duration,
    });

    // CRÉER LE MESSAGE
    const msg = new Message({
      id_conversation: id,
      id_sender: req.user._id,
      typeMessage: "audio",
      content: `Message audio (${Math.round(duration)}s)`,
      time: new Date(),
    });

    await msg.save();

    // ✅ CORRECTION : CRÉER L'ENTRÉE MEDIA AVEC LES BONNES INFORMATIONS
    const media = new Media({
      id_message: msg._id,
      typeMedia: "audio",
      url: uploadResult.secure_url,
      originalName: `audio-${timestamp}.webm`, // ✅ FORCER .webm
      mimeType: "audio/webm", // ✅ BON TYPE MIME
      extension: ".webm", // ✅ BONNE EXTENSION
      size: req.file.size,
      duration: duration || Math.round(uploadResult.duration) || 0,
      dateAjout: new Date(),
    });

    await media.save();

    // METTRE À JOUR LA CONVERSATION
    await Conversation.findByIdAndUpdate(id, {
      lastMessage: msg._id,
      lastActivity: new Date(),
    });

    // POPULER LE MESSAGE
    const populatedMsg = await Message.findById(msg._id)
      .populate("id_sender", "nom prénom profilePic")
      .lean();

    // ✅ CORRECTION : AJOUTER LES INFOS AUDIO COMPLÈTES
    populatedMsg.media = uploadResult.secure_url;
    populatedMsg.duration = duration || Math.round(uploadResult.duration) || 0;
    populatedMsg.fileInfo = {
      originalName: `audio-${timestamp}.webm`,
      size: req.file.size,
      mimeType: "audio/webm",
      extension: ".webm",
      resourceType: "video",
    };

    // ✅ Émettre socket POUR TOUS LES PARTICIPANTS
    const io = getIO();
    if (io) {
      io.to(id).emit("message:receive", {
        message: populatedMsg,
        conversationId: id,
      });

      console.log("📢 Audio émis via socket à la conversation:", id);
    }

    res.json({
      success: true,
      message: populatedMsg,
    });
  } catch (err) {
    console.error("❌ Erreur sendAudioMessage:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi de l'audio",
      error: err.message,
    });
  }
};

export const sendFileMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { originalname, typeMessage = "file" } = req.body;
    const senderId = req.user._id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Aucun fichier reçu",
      });
    }

    const conversation = await Conversation.findOne({
      _id: id,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({
        success: false,
        message: "Accès non autorisé à cette conversation",
      });
    }

    console.log("☁️ Upload fichier vers Cloudinary...", {
      originalName: originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      typeMessage: typeMessage,
    });

    // DÉTERMINER LE TYPE DE RESSOURCE ET L'EXTENSION
    let resourceType = "auto";
    let folder = "tala/files";

    // ✅ CORRECTION : GESTION AMÉLIORÉE DES EXTENSIONS
    const fileExtension = originalname
      ? "." + originalname.split(".").pop().toLowerCase()
      : req.file.mimetype === "audio/webm"
      ? ".webm"
      : ".bin";

    // Obtenir le type MIME correct
    let mimeType = req.file.mimetype;
    if (!mimeType || mimeType === "application/octet-stream") {
      // Déduire le type MIME à partir de l'extension
      const extensionToMime = {
        ".pdf": "application/pdf",
        ".doc": "application/msword",
        ".docx":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        ".xls": "application/vnd.ms-excel",
        ".xlsx":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ".ppt": "application/vnd.ms-powerpoint",
        ".pptx":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        ".txt": "text/plain",
        ".zip": "application/zip",
        ".rar": "application/x-rar-compressed",
        ".mp3": "audio/mpeg",
        ".wav": "audio/wav",
        ".webm": "audio/webm",
        ".mp4": "video/mp4",
        ".avi": "video/x-msvideo",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".png": "image/png",
        ".gif": "image/gif",
      };
      mimeType = extensionToMime[fileExtension] || "application/octet-stream";
    }

    if (req.file.mimetype.startsWith("image/")) {
      resourceType = "image";
      folder = "tala/images";
    } else if (req.file.mimetype.startsWith("video/")) {
      resourceType = "video";
      folder = "tala/videos";
    } else if (
      req.file.mimetype.startsWith("audio/") ||
      typeMessage === "audio"
    ) {
      resourceType = "video"; // Cloudinary traite les audios comme "video"
      folder = "tala/audio";
    }

    // Générer un nom de fichier unique avec l'extension originale
    const timestamp = Date.now();
    const randomString = Math.random().toString(36).substring(2, 10);
    const originalNameWithoutExt = originalname
      ? originalname.substring(0, originalname.lastIndexOf("."))
      : "file";
    const public_id = `${originalNameWithoutExt}-${timestamp}-${randomString}`;

    // ✅ CORRECTION : OPTIONS SPÉCIFIQUES POUR LES AUDIOS
    const uploadOptions = {
      resource_type: resourceType,
      folder: folder,
      public_id: public_id,
    };

    // Options spécifiques pour les audios
    if (typeMessage === "audio" || req.file.mimetype.startsWith("audio/")) {
      uploadOptions.format = "webm";
      uploadOptions.audio_codec = "opus";
      uploadOptions.bit_rate = "128k";
    }

    // UPLOAD VERS CLOUDINARY
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(uploadOptions, (error, result) => {
          if (error) reject(error);
          else resolve(result);
        })
        .end(req.file.buffer);
    });

    console.log("✅ Upload Cloudinary réussi:", {
      url: uploadResult.secure_url,
      format: uploadResult.format,
      resource_type: uploadResult.resource_type,
      duration: uploadResult.duration,
    });

    // CRÉER LE MESSAGE
    const msg = new Message({
      id_conversation: id,
      id_sender: senderId,
      typeMessage: typeMessage,
      content: originalname || `Fichier ${typeMessage}`,
      time: new Date(),
    });

    await msg.save();

    // ✅ CORRECTION : CRÉER L'ENTRÉE MEDIA AVEC TOUTES LES INFOS CORRECTES
    const media = new Media({
      id_message: msg._id,
      typeMedia: typeMessage,
      url: uploadResult.secure_url,
      originalName: originalname || `file${fileExtension}`,
      mimeType: mimeType,
      extension: fileExtension,
      size: req.file.size,
      duration:
        typeMessage === "audio" ? uploadResult.duration || 0 : undefined,
      dateAjout: new Date(),
    });

    await media.save();

    // METTRE À JOUR LA CONVERSATION
    await Conversation.findByIdAndUpdate(id, {
      lastMessage: msg._id,
      lastActivity: new Date(),
    });

    // POPULER LE MESSAGE
    const populatedMsg = await Message.findById(msg._id)
      .populate("id_sender", "nom prénom profilePic")
      .lean();

    // ✅ CORRECTION : AJOUTER LES INFOS MEDIA COMPLÈTES
    const mediaInfo = await Media.findOne({ id_message: msg._id });
    populatedMsg.media = uploadResult.secure_url;
    populatedMsg.fileInfo = {
      originalName: mediaInfo.originalName,
      size: mediaInfo.size,
      mimeType: mediaInfo.mimeType,
      extension: mediaInfo.extension,
      resourceType: resourceType,
    };

    // Ajouter la durée pour les audios
    if (typeMessage === "audio") {
      populatedMsg.duration = mediaInfo.duration || 0;
    }

    // ÉMETTRE VIA SOCKET
    const io = getIO();
    if (io) {
      io.to(id).emit("message:receive", {
        message: populatedMsg,
        conversationId: id,
      });
    }

    res.json({
      success: true,
      message: populatedMsg,
    });
  } catch (err) {
    console.error("❌ Erreur sendFileMessage:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'envoi du fichier",
      error: err.message,
    });
  }
};

// ✅ CORRECTION COMPLÈTE DE deleteConversation
export const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    console.log("🗑️ Tentative de suppression conversation:", { id, userId });

    // Trouver la conversation
    const conversation = await Conversation.findOne({
      _id: id,
      participants: userId,
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation non trouvée ou accès non autorisé",
      });
    }

    // ✅ POUR LES GROUPES : Supprimer seulement les messages
    if (conversation.type === "groupe") {
      console.log("🗑️ Suppression des messages du groupe:", id);
      
      // Supprimer tous les messages de la conversation
      await Message.deleteMany({ id_conversation: id });
      
      // Réinitialiser la conversation (sans supprimer le groupe)
      conversation.lastMessage = null;
      conversation.lastActivity = new Date();
      await conversation.save();

      // Émettre l'événement de mise à jour
      const io = getIO();
      if (io) {
        io.emit("conversation:updated", {
          conversation: conversation
        });
      }

      return res.json({
        success: true,
        message: "Messages du groupe supprimés avec succès",
        conversation: conversation
      });
    }

    // Pour les conversations privées : logique existante
    if (conversation.type === "privée") {
      console.log("🗑️ Suppression conversation privée:", id);
      
      await Message.deleteMany({ id_conversation: id });
      
      conversation.lastMessage = null;
      conversation.lastActivity = new Date();
      await conversation.save();

      const io = getIO();
      if (io) {
        io.emit("conversation:updated", {
          conversation: conversation
        });
      }

      return res.json({
        success: true,
        message: "Conversation supprimée avec succès",
        conversation: conversation
      });
    }

    // Pour les autres types de conversations
    return res.status(400).json({
      success: false,
      message: "Type de conversation non supporté",
    });

  } catch (err) {
    console.error("❌ Erreur deleteConversation:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la suppression de la conversation",
      error: err.message
    });
  }
};