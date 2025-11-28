import { useState, useEffect } from "react";
import API from "../../api/axios";

export default function GroupDetailsModal({ group, onClose, auth, socket, onGroupUpdated }) {
  const [activeTab, setActiveTab] = useState("members");
  const [showAddMembers, setShowAddMembers] = useState(false);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newGroupName, setNewGroupName] = useState(group.groupName || "");

  if (!group || !group.createdBy) {
    console.error("❌ GroupDetailsModal: Groupe invalide", group);
    return null;
  }

  const isAdmin = group.createdBy._id === auth.user._id;

  const fetchContacts = async () => {
    try {
      const res = await API.get("/contacts");
      const availableContacts = (res.data.contacts || []).filter(
        contact => !group.participants.some(p => p._id === contact.contactId._id)
      );
      setContacts(availableContacts);
    } catch (err) {
      console.error("Erreur fetch contacts:", err);
    }
  };

  const handleAddMembers = async () => {
    if (selectedMembers.length === 0) return;

    try {
      setLoading(true);
      const response = await API.post(`/groups/${group._id}/members`, {
        participantIds: selectedMembers,
      });

      if (response.data.success) {
        setShowAddMembers(false);
        setSelectedMembers([]);
        
        if (onGroupUpdated) {
          onGroupUpdated(response.data.group);
        }
        
        if (socket) {
          socket.emit("conversation:updated", {
            conversation: response.data.group
          });
        }
        
        alert("✅ Membres ajoutés avec succès !");
      }
    } catch (error) {
      console.error("Erreur ajout membres:", error);
      alert(error.response?.data?.message || "Erreur lors de l'ajout des membres");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir retirer ce membre ?")) return;

    try {
      setLoading(true);
      const response = await API.delete(`/groups/${group._id}/members`, {
        data: { participantIds: [memberId] }
      });

      if (response.data.success) {
        if (onGroupUpdated) {
          onGroupUpdated(response.data.group);
        }
        
        if (socket) {
          socket.emit("conversation:updated", {
            conversation: response.data.group
          });
        }
        
        alert("✅ Membre retiré avec succès !");
      }
    } catch (error) {
      console.error("Erreur suppression membre:", error);
      alert(error.response?.data?.message || "Erreur lors de la suppression du membre");
    } finally {
      setLoading(false);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir quitter ce groupe ?")) return;

    try {
      setLoading(true);
      const response = await API.post(`/groups/${group._id}/leave`);

      if (response.data.success) {
        if (onGroupUpdated) {
          onGroupUpdated(null);
        }
        
        if (socket) {
          socket.emit("conversation:left", {
            conversationId: group._id,
            userId: auth.user._id
          });
          
          socket.emit("leaveConversation", group._id);
        }
        
        alert("✅ Vous avez quitté le groupe !");
        onClose();
      }
    } catch (error) {
      console.error("Erreur quitter groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la sortie du groupe");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateGroupName = async () => {
    if (!newGroupName.trim() || newGroupName === group.groupName) return;

    try {
      setLoading(true);
      const response = await API.patch(`/groups/${group._id}`, {
        groupName: newGroupName.trim()
      });

      if (response.data.success) {
        if (onGroupUpdated) {
          onGroupUpdated(response.data.group);
        }
        
        if (socket) {
          socket.emit("conversation:updated", {
            conversation: response.data.group
          });
        }
        
        alert("✅ Nom du groupe mis à jour !");
      }
    } catch (error) {
      console.error("Erreur mise à jour nom:", error);
      alert(error.response?.data?.message || "Erreur lors de la mise à jour du nom");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer définitivement ce groupe ? Cette action est irréversible.")) return;

    try {
      setLoading(true);
      const response = await API.delete(`/groups/${group._id}`);

      if (response.data.success) {
        if (onGroupUpdated) {
          onGroupUpdated({ _id: group._id, deleted: true });
        }
        
        if (socket) {
          socket.emit("conversation:deleted", {
            conversationId: group._id
          });
        }
        
        alert("✅ Groupe supprimé avec succès !");
        onClose();
      }
    } catch (error) {
      console.error("Erreur suppression groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la suppression du groupe");
    } finally {
      setLoading(false);
    }
  };

  const toggleMemberSelection = (memberId) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-96 max-w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">Détails du groupe</h2>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-gray-500 hover:text-gray-700 disabled:opacity-50 text-xl"
          >
            ✕
          </button>
        </div>

        <div className="text-center mb-6">
          <div className="w-20 h-20 rounded-full bg-gray-300 mx-auto mb-3 overflow-hidden">
            {group.groupPic ? (
              <img
                src={group.groupPic}
                alt={group.groupName}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-gray-600">
                {group.groupName?.charAt(0) || "G"}
              </div>
            )}
          </div>
          
          {isAdmin ? (
            <div className="flex items-center gap-2 justify-center">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="text-lg font-bold text-center border-b border-gray-300 focus:border-blue-500 focus:outline-none px-2 py-1"
                placeholder="Nom du groupe"
                disabled={loading}
              />
              <button
                onClick={handleUpdateGroupName}
                disabled={!newGroupName.trim() || newGroupName === group.groupName || loading}
                className="text-blue-500 hover:text-blue-700 disabled:opacity-50 p-1"
                title="Sauvegarder"
              >
                💾
              </button>
            </div>
          ) : (
            <h3 className="font-bold text-lg">{group.groupName}</h3>
          )}
          
          <p className="text-sm text-gray-500">
            {group.participants?.length || 0} membres
          </p>
        </div>

        <div className="border-b border-gray-200 mb-4">
          <div className="flex">
            <button
              className={`px-4 py-2 font-medium text-sm ${
                activeTab === "members"
                  ? "border-b-2 border-blue-500 text-blue-600"
                  : "text-gray-500 hover:text-gray-700"
              }`}
              onClick={() => setActiveTab("members")}
            >
              Membres
            </button>
            {isAdmin && (
              <button
                className={`px-4 py-2 font-medium text-sm ${
                  activeTab === "settings"
                    ? "border-b-2 border-blue-500 text-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
                onClick={() => setActiveTab("settings")}
              >
                Paramètres
              </button>
            )}
          </div>
        </div>

        {activeTab === "members" && (
          <div>
            {isAdmin && (
              <button
                onClick={() => {
                  setShowAddMembers(true);
                  fetchContacts();
                }}
                disabled={loading}
                className="w-full bg-blue-500 text-white py-2 rounded-lg mb-4 hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                <span>+</span>
                Ajouter des membres
              </button>
            )}

            <div className="space-y-3 max-h-48 overflow-y-auto">
              {group.participants?.map((member) => (
                <div
                  key={member._id}
                  className="flex items-center justify-between p-2 hover:bg-gray-50 rounded"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden">
                      {member.profilePic ? (
                        <img
                          src={member.profilePic}
                          alt={`${member.prénom} ${member.nom}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-medium">
                          {member.prénom?.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {member.prénom} {member.nom}
                        {member._id === group.createdBy._id && (
                          <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-1 rounded">
                            Admin
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-gray-500">{member.email}</p>
                    </div>
                  </div>

                  {isAdmin && member._id !== group.createdBy._id && (
                    <button
                      onClick={() => handleRemoveMember(member._id)}
                      disabled={loading}
                      className="text-red-500 hover:text-red-700 text-sm disabled:opacity-50 px-2 py-1"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!isAdmin && (
              <button
                onClick={handleLeaveGroup}
                disabled={loading}
                className="w-full bg-red-500 text-white py-2 rounded-lg mt-4 hover:bg-red-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
              >
                🚪 Quitter le groupe
              </button>
            )}
          </div>
        )}

        {activeTab === "settings" && isAdmin && (
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Photo du groupe</h4>
              <button 
                disabled={loading}
                className="bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 text-sm hover:bg-gray-200 disabled:opacity-50 transition-colors w-full"
              >
                📷 Changer la photo
              </button>
            </div>
            
            <div>
              <h4 className="font-medium mb-2 text-red-600">Zone dangereuse</h4>
              <button
                onClick={handleDeleteGroup}
                disabled={loading}
                className="bg-red-500 text-white rounded-lg px-4 py-2 text-sm hover:bg-red-600 disabled:opacity-50 transition-colors w-full"
              >
                🗑️ Supprimer le groupe
              </button>
            </div>
          </div>
        )}

        {showAddMembers && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
            <div className="bg-white rounded-lg p-6 w-80 max-w-full mx-4">
              <h3 className="font-bold mb-4">Ajouter des membres</h3>
              
              <div className="max-h-48 overflow-y-auto mb-4 border border-gray-200 rounded-lg">
                {contacts.length > 0 ? (
                  contacts.map(contact => (
                    <div
                      key={contact._id}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                      onClick={() => toggleMemberSelection(contact.contactId._id)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedMembers.includes(contact.contactId._id)}
                        onChange={() => {}}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden">
                        {contact.contactId.profilePic ? (
                          <img
                            src={contact.contactId.profilePic}
                            alt="Profile"
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-medium">
                            {contact.contactId.prénom?.charAt(0)}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">
                          {contact.contactId.prénom} {contact.contactId.nom}
                        </p>
                        <p className="text-xs text-gray-500 truncate">
                          {contact.contactId.email}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-gray-500 py-4">
                    Aucun contact disponible
                  </p>
                )}
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowAddMembers(false);
                    setSelectedMembers([]);
                  }}
                  disabled={loading}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={handleAddMembers}
                  disabled={selectedMembers.length === 0 || loading}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg text-sm hover:bg-blue-600 disabled:opacity-50 transition-colors flex items-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                      Ajout...
                    </>
                  ) : (
                    `Ajouter (${selectedMembers.length})`
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}