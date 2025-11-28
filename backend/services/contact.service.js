import { Contact } from "../models/importBdd.js";

export const sendRequest = async (userId, contactId) => {
  if (!contactId) throw { status: 400, message: "contactId missing" };

  const existing = await Contact.findOne({
    id_user: userId,
    contactId,
  });

  if (existing) throw { status: 400, message: "Already requested or contact exists" };

  const contact = new Contact({
    id_user: userId,
    contactId,
    status: "pending",
  });

  await contact.save();

  return { ok: true, contact };
};

export const respondRequest = async (receiverId, requesterId, action) => {
  const contact = await Contact.findOne({
    id_user: requesterId,
    contactId: receiverId,
  });

  if (!contact) throw { status: 404, message: "Request not found" };

  if (action === "accept") {
    contact.status = "accepted";
    await contact.save();

    const reciprocal = await Contact.findOne({
      id_user: receiverId,
      contactId: requesterId,
    });

    if (!reciprocal) {
      await new Contact({
        id_user: receiverId,
        contactId: requesterId,
        status: "accepted",
      }).save();
    } else {
      reciprocal.status = "accepted";
      await reciprocal.save();
    }

    return { ok: true, contact };
  }

  // DECLINE
  await contact.deleteOne();
  return { ok: true, deleted: true };
};

export const getAcceptedContacts = async (userId) => {
  return await Contact.find({
    id_user: userId,
    status: "accepted",
  }).populate(
    "contactId",
    "_id username nom prénom email profilePic status"
  );
};

export const getPendingRequests = async (userId) => {
  return await Contact.find({
    contactId: userId,
    status: "pending",
  }).populate(
    "id_user",
    "_id username nom prénom email profilePic"
  );
};
