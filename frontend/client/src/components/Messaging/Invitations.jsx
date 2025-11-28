import React from "react";
import API from "../../api/axios";

export default function Invitations({ invitations, socket, auth }) {
  const handleAction = async (contactId, action) => {
    try {
      await API.post("/contacts/respond", { contactId, action });

      if (action === "accept") {
        // Optionnel : notifie le socket pour mettre à jour les contacts côté client
        socket.emit("invitationAccepted", { _id: contactId });
      } else {
        socket.emit("invitationDeclined", { _id: contactId });
      }
    } catch (err) {
      console.error("Erreur invitation:", err);
    }
  };

  if (invitations.length === 0) {
    return <p className="text-gray-500">Aucune invitation</p>;
  }

  return (
    <div>
      {invitations.map((inv) => (
        <div
          key={inv._id}
          className="flex justify-between items-center p-2 border-b border-gray-200"
        >
          <div>
            <p className="font-bold">
              {inv.contactId.nom} {inv.contactId.prénom}
            </p>
            <p className="text-sm text-gray-600">Invitation en attente</p>
          </div>
          <div className="flex gap-2">
            <button
              className="bg-green-500 text-white px-2 py-1 rounded"
              onClick={() => handleAction(inv.contactId._id, "accept")}
            >
              Accepter
            </button>
            <button
              className="bg-red-500 text-white px-2 py-1 rounded"
              onClick={() => handleAction(inv.contactId._id, "reject")}
            >
              Refuser
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
