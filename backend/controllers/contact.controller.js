import { Contact } from "../models/Contact.model.js";
import { Conversation } from "../models/Conversation.model.js";

/**
 * Envoyer une invitation
 */
export const sendRequest = async (req, res) => {
  try {
    const { contactId } = req.body;
    if (!contactId)
      return res
        .status(400)
        .json({ success: false, message: "ContactId requis" });

    const existing = await Contact.findOne({
      id_user: req.user._id,
      contactId,
    });
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Invitation déjà envoyée" });

    const newRequest = await Contact.create({
      id_user: req.user._id,
      contactId,
      status: "pending",
    });

    // ✅ CORRECTION : Socket géré dans sockets/index.js, supprimer cette ligne
    // req.io.to(contactId.toString()).emit("receiveInvitation", newRequest);

    res.json({ success: true, message: "Invitation envoyée" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * Accepter ou refuser une invitation - ✅ CORRIGÉ
 */
export const respondRequest = async (req, res) => {
  try {
    const { contactId, action } = req.body;
    if (!contactId || !action)
      return res
        .status(400)
        .json({ success: false, message: "Données manquantes" });

    // ✅ CORRECTION : Trouver l'invitation où l'utilisateur actuel est le destinataire
    const contact = await Contact.findOne({
      id_user: contactId, // L'expéditeur de l'invitation
      contactId: req.user._id, // Le destinataire (utilisateur actuel)
      status: "pending",
    });

    if (!contact)
      return res
        .status(404)
        .json({ success: false, message: "Invitation introuvable" });

    if (action === "accept") {
      contact.status = "accepted";
      await contact.save();

      // ✅ CORRECTION : Vérifier si une conversation existe déjà
      let conversation = await Conversation.findOne({
        type: "privée",
        participants: {
          $all: [contact.id_user, contact.contactId],
          $size: 2,
        },
      });

      // ✅ Créer seulement si elle n'existe pas
      if (!conversation) {
        conversation = await Conversation.create({
          type: "privée",
          participants: [contact.id_user, contact.contactId],
          lastActivity: new Date(),
        });
        console.log("✅ Nouvelle conversation créée:", conversation._id);
      } else {
        console.log("✅ Conversation existante réutilisée:", conversation._id);
      }

      // ✅ CORRECTION : Créer le contact réciproque
      const reciprocalContact = await Contact.findOne({
        id_user: contact.contactId,
        contactId: contact.id_user,
      });

      if (!reciprocalContact) {
        await Contact.create({
          id_user: contact.contactId,
          contactId: contact.id_user,
          status: "accepted",
        });
        console.log("✅ Contact réciproque créé");
      }

      return res.json({
        success: true,
        message: "Invitation acceptée",
        conversation: conversation,
      });
    } else {
      await Contact.deleteOne({ _id: contact._id });
      return res.json({ success: true, message: "Invitation refusée" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};

/**
 * Récupérer contacts et invitations
 */
export const getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find({
      id_user: req.user._id,
      status: "accepted",
    })
      .populate("contactId", "nom prénom profilePic status")
      .lean();

    const invitations = await Contact.find({
      contactId: req.user._id,
      status: "pending",
    })
      .populate("id_user", "nom prénom profilePic")
      .lean();

    return res.json({ success: true, contacts, invitations });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur" });
  }
};
