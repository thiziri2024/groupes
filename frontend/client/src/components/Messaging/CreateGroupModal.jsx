//CreateGroupModal.jsx
import { useState, useEffect } from "react";
import API from "../../api/axios";

export default function CreateGroupModal({ onClose, onCreate, auth }) {
  const [groupName, setGroupName] = useState("");
  const [contacts, setContacts] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        console.log("📞 Chargement des contacts...");
        const res = await API.get("/contacts");
        console.log("✅ Contacts chargés:", res.data.contacts?.length);
        
        // Filtrer les contacts acceptés seulement
        const acceptedContacts = (res.data.contacts || []).filter(
          contact => contact.status === "accepted"
        );
        setContacts(acceptedContacts);
        console.log("✅ Contacts acceptés:", acceptedContacts.length);
      } catch (err) {
        console.error("❌ Erreur fetch contacts:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log("🚀 Soumission formulaire création groupe");
    
    if (!groupName.trim()) {
      alert("Veuillez saisir un nom pour le groupe");
      return;
    }

    if (selectedContacts.length === 0) {
      alert("Veuillez sélectionner au moins un contact");
      return;
    }

    setCreating(true);
    try {
      console.log("📤 Envoi données création:", {
        groupName: groupName.trim(),
        participantIds: selectedContacts,
      });
      
      await onCreate({
        groupName: groupName.trim(),
        participantIds: selectedContacts,
      });
    } catch (error) {
      console.error("❌ Erreur dans handleSubmit:", error);
    } finally {
      setCreating(false);
    }
  };

  const toggleContact = (contactId) => {
    console.log("👤 Toggle contact:", contactId);
    setSelectedContacts(prev =>
      prev.includes(contactId)
        ? prev.filter(id => id !== contactId)
        : [...prev, contactId]
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        <h2 className="text-xl font-bold mb-4">Créer un groupe</h2>

        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          {/* Nom du groupe */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom du groupe *
            </label>
            <input
              type="text"
              value={groupName}
              onChange={(e) => {
                console.log("✏️ Nom groupe:", e.target.value);
                setGroupName(e.target.value);
              }}
              placeholder="Nom du groupe..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500"
              required
              maxLength={50}
            />
            <p className="text-xs text-gray-500 mt-1">
              {groupName.length}/50 caractères
            </p>
          </div>

          {/* Sélection des contacts */}
          <div className="mb-4 flex-1 overflow-hidden flex flex-col">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ajouter des membres ({selectedContacts.length} sélectionnés)
            </label>
            
            <div className="flex-1 overflow-y-auto border border-gray-300 rounded-lg">
              {loading ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500 mx-auto mb-2"></div>
                  Chargement des contacts...
                </div>
              ) : contacts.length > 0 ? (
                contacts.map(contact => (
                  <div
                    key={contact._id}
                    className="flex items-center gap-3 p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => toggleContact(contact.contactId._id)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedContacts.includes(contact.contactId._id)}
                      onChange={() => {}}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 flex-shrink-0"
                    />
                    
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {contact.contactId.profilePic ? (
                        <img
                          src={contact.contactId.profilePic}
                          alt="Profile"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium">
                          {contact.contactId.prénom?.charAt(0)}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">
                        {contact.contactId.prénom} {contact.contactId.nom}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {contact.contactId.email}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-gray-500">
                  <div className="text-2xl mb-2">👥</div>
                  <p>Aucun contact disponible</p>
                  <p className="text-sm">Vous devez avoir des contacts acceptés pour créer un groupe</p>
                </div>
              )}
            </div>
          </div>

          {/* Boutons */}
          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => {
                console.log("❌ Annulation création groupe");
                onClose();
              }}
              disabled={creating}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!groupName.trim() || selectedContacts.length === 0 || creating}
              className="px-4 py-2 bg-[#f96c5c] text-white rounded-lg hover:bg-[#f97b6e] disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {creating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Création...
                </>
              ) : (
                "Créer le groupe"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}