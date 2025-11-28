import React from "react";

export default function ContactList({ contacts, selectConversation }) {
  if (contacts.length === 0) {
    return <p className="text-gray-500">Aucun contact</p>;
  }

  return (
    <div>
      {contacts.map((contact) => (
        <div
          key={contact.contactId._id}
          className="p-2 cursor-pointer hover:bg-black rounded"
          onClick={() => selectConversation(contact.contactId, "private")}
        >
          <p className="font-bold">
            {contact.contactId.nom} {contact.contactId.prénom}
          </p>
          <p className="text-sm text-gray-600">
            {contact.contactId.status || "Hors ligne"}
          </p>
        </div>
      ))}
    </div>
  );
}
