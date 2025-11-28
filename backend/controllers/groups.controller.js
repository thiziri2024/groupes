//groups.controller.js
import { Conversation } from "../models/Conversation.model.js";
import { User } from "../models/User.model.js";
import { getIO } from "../sockets/index.js";
import cloudinary from "../config/cloudinary.js";

// ✅ CRÉER UN GROUPE - Utilise Conversation
export const createGroup = async (req, res) => {
  try {
    const { groupName, participantIds } = req.body;
    const createdBy = req.user._id;

    if (!groupName || !participantIds || participantIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Nom du groupe et participants requis",
      });
    }

    // ✅ CRÉER COMME UNE CONVERSATION
    const group = new Conversation({
      type: "groupe",
      participants: [...new Set([createdBy, ...participantIds])],
      groupName: groupName.trim(),
      createdBy: createdBy,
      lastActivity: new Date(),
    });

    await group.save();

    // Populer les données
    const populatedGroup = await Conversation.findById(group._id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // ✅ ÉMETTRE ÉVÉNEMENT CONVERSATION
    const io = getIO();
    if (io) {
      populatedGroup.participants.forEach(participant => {
        io.emit("conversation:new", {
          conversation: populatedGroup,
          userId: participant._id.toString()
        });
      });
    }

    res.status(201).json({
      success: true,
      group: populatedGroup,
    });
  } catch (err) {
    console.error("❌ Erreur createGroup:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la création du groupe",
    });
  }
};

// ✅ OBTENIR LES GROUPES - Filtre Conversation
export const getUserGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Conversation.find({
      type: "groupe",
      participants: userId,
    })
      .populate("participants", "nom prénom profilePic email status")
      .populate("createdBy", "nom prénom profilePic")
      .populate({
        path: "lastMessage",
        populate: { path: "id_sender", select: "nom prénom profilePic" },
      })
      .sort({ lastActivity: -1 });

    res.json({
      success: true,
      groups: groups,
    });
  } catch (err) {
    console.error("❌ Erreur getUserGroups:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération des groupes",
    });
  }
};

// ✅ AJOUTER DES MEMBRES
export const addGroupMembers = async (req, res) => {
  try {
    const { id } = req.params;
    const { participantIds } = req.body;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    const isAdmin = group.createdBy.toString() === userId.toString();
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Seul l'admin peut ajouter des membres",
      });
    }

    const newParticipants = participantIds.filter(
      pid => !group.participants.includes(pid)
    );

    if (newParticipants.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Aucun nouveau membre à ajouter",
      });
    }

    group.participants.push(...newParticipants);
    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // ✅ ÉMETTRE CONVERSATION UPDATED
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
    }

    res.json({
      success: true,
      group: updatedGroup,
      newMembers: newParticipants,
    });
  } catch (err) {
    console.error("❌ Erreur addGroupMembers:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de l'ajout des membres",
    });
  }
};

// ✅ RETIRER DES MEMBRES
export const removeGroupMembers = async (req, res) => {
  try {
    const { id } = req.params;
    const { participantIds } = req.body;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    const isAdmin = group.createdBy.toString() === userId.toString();
    const isSelfRemoval = participantIds.length === 1 && 
                        participantIds[0] === userId.toString();

    if (!isAdmin && !isSelfRemoval) {
      return res.status(403).json({
        success: false,
        message: "Non autorisé à supprimer des membres",
      });
    }

    if (isAdmin && participantIds.includes(userId.toString())) {
      return res.status(400).json({
        success: false,
        message: "L'admin ne peut pas se retirer du groupe",
      });
    }

    group.participants = group.participants.filter(
      pid => !participantIds.includes(pid.toString())
    );

    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // ✅ ÉMETTRE CONVERSATION UPDATED
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
    }

    res.json({
      success: true,
      group: updatedGroup,
      removedMembers: participantIds,
    });
  } catch (err) {
    console.error("❌ Erreur removeGroupMembers:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la suppression des membres",
    });
  }
};

// ✅ QUITTER LE GROUPE
export const leaveGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé",
      });
    }

    if (group.createdBy.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: "L'admin ne peut pas quitter le groupe",
      });
    }

    group.participants = group.participants.filter(
      pid => pid.toString() !== userId.toString()
    );

    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email");

    // ✅ ÉMETTRE ÉVÉNEMENTS CONVERSATION
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
      
      io.emit("conversation:left", {
        conversationId: id,
        userId: userId.toString()
      });
    }

    res.json({
      success: true,
      message: "Vous avez quitté le groupe",
    });
  } catch (err) {
    console.error("❌ Erreur leaveGroup:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la sortie du groupe",
    });
  }
};

// ✅ METTRE À JOUR LE GROUPE
export const updateGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const { groupName } = req.body;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    const isAdmin = group.createdBy.toString() === userId.toString();
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Seul l'admin peut modifier le groupe",
      });
    }

    if (groupName && groupName.trim()) {
      group.groupName = groupName.trim();
    }

    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // ✅ ÉMETTRE CONVERSATION UPDATED
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
    }

    res.json({
      success: true,
      group: updatedGroup,
    });
  } catch (err) {
    console.error("❌ Erreur updateGroup:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la mise à jour du groupe",
    });
  }
};

// ✅ SUPPRIMER LE GROUPE
export const deleteGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    const isAdmin = group.createdBy.toString() === userId.toString();
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Seul l'admin peut supprimer le groupe",
      });
    }

    // ✅ NOTIFIER AVANT SUPPRESSION
    const io = getIO();
    if (io) {
      io.emit("conversation:deleted", {
        conversationId: id,
      });
    }

    await Conversation.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "Groupe supprimé avec succès",
    });
  } catch (err) {
    console.error("❌ Erreur deleteGroup:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la suppression du groupe",
    });
  }
};

// ✅ OBTENIR LES DÉTAILS DU GROUPE
export const getGroupDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    })
      .populate("participants", "nom prénom profilePic email status")
      .populate("createdBy", "nom prénom profilePic")
      .populate({
        path: "lastMessage",
        populate: { path: "id_sender", select: "nom prénom profilePic" },
      });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé",
      });
    }

    res.json({
      success: true,
      group: group,
    });
  } catch (err) {
    console.error("❌ Erreur getGroupDetails:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la récupération du groupe",
    });
  }
};

// ✅ METTRE À JOUR LA PHOTO DE GROUPE - FONCTION MANQUANTE
export const updateGroupPicture = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Aucune image fournie",
      });
    }

    const group = await Conversation.findOne({
      _id: id,
      type: "groupe",
      participants: userId,
    });

    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    // Vérifier si l'utilisateur est admin
    const isAdmin = group.createdBy.toString() === userId.toString();
    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Seul l'admin peut modifier la photo du groupe",
      });
    }

    // Upload vers Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            resource_type: "image",
            folder: "tala/group-pics",
            transformation: [
              { width: 200, height: 200, crop: "fill" },
              { quality: "auto" },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        )
        .end(req.file.buffer);
    });

    group.groupPic = uploadResult.secure_url;
    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // ✅ CORRECTION : ÉMETTRE ÉVÉNEMENT SPÉCIFIQUE POUR LA PHOTO
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
      
      // Événement spécifique pour la photo
      io.emit("group:photo:updated", {
        groupId: id,
        groupPic: uploadResult.secure_url
      });
    }

    res.json({
      success: true,
      group: updatedGroup,
    });
  } catch (err) {
    console.error("❌ Erreur updateGroupPicture:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors de la mise à jour de la photo",
    });
  }
};

// ✅ TRANSFÉRER LES DROITS D'ADMINISTRATION
export const transferAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { newAdminId } = req.body;
    const userId = req.user._id;

    console.log("👑 Transfert admin:", { groupId: id, newAdminId, userId });

    const groups = await Conversation.find({
  type: "groupe",
  participants: userId,
})
.populate("participants", "nom prénom profilePic email status")
.populate("createdBy", "nom prénom profilePic") // ← BIEN PEUPLER ICI
.populate({
  path: "lastMessage",
  populate: { path: "id_sender", select: "nom prénom profilePic" },
})
.sort({ lastActivity: -1 });
    if (!group) {
      return res.status(404).json({
        success: false,
        message: "Groupe non trouvé ou accès non autorisé",
      });
    }

    // Vérifier que l'utilisateur est l'admin actuel
    if (group.createdBy.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Seul l'admin peut transférer les droits",
      });
    }

    // Vérifier que le nouvel admin est dans le groupe
    const isNewAdminInGroup = group.participants.some(
      participant => participant.toString() === newAdminId
    );

    if (!isNewAdminInGroup) {
      return res.status(400).json({
        success: false,
        message: "Le nouvel admin doit être membre du groupe",
      });
    }

    // Changer l'admin
    group.createdBy = newAdminId;
    group.lastActivity = new Date();
    await group.save();

    const updatedGroup = await Conversation.findById(id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // Émettre l'événement de mise à jour
    const io = getIO();
    if (io) {
      io.emit("conversation:updated", {
        conversation: updatedGroup
      });
    }

    res.json({
      success: true,
      group: updatedGroup,
      message: "Administrateur transféré avec succès"
    });
  } catch (err) {
    console.error("❌ Erreur transferAdmin:", err);
    res.status(500).json({
      success: false,
      message: "Erreur lors du transfert des droits admin",
      error: err.message
    });
  }
};