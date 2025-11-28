import { useState, useEffect } from "react";
import API from "../../api/axios";
import CreateGroupModal from "./CreateGroupModal";
import GroupDetailsModal from "./GroupDetailsModal";

export default function GroupList({ 
  auth, 
  selectConversation, 
  socket,
  conversations = [],
  onUpdateConversations 
}) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);

  // Filtrer uniquement les conversations de type groupe
  const groups = conversations.filter(conv => conv.type === "groupe");

  // 🔍 DEBUG: Vérifiez ce qui est reçu
  useEffect(() => {
    console.log("📊 GroupList - Conversations reçues:", conversations);
    console.log("👥 GroupList - Groupes filtrés:", groups);
  }, [conversations, groups]);

  const handleCreateGroup = async (groupData) => {
    try {
      setLoading(true);
      console.log("🚀 Tentative de création groupe:", groupData);
      
      const response = await API.post("/groups", groupData);
      
      if (response.data.success) {
        setShowCreateModal(false);
        console.log("✅ Groupe créé avec succès:", response.data.group);
        
        // ✅ ACTUALISER LES CONVERSATIONS
        if (onUpdateConversations) {
          console.log("🔄 Actualisation des conversations...");
          const res = await API.get("/conversations");
          onUpdateConversations(res.data.conversations || []);
        }
        
        // ✅ SÉLECTIONNER AUTOMATIQUEMENT LE NOUVEAU GROUPE
        if (response.data.group && response.data.group._id) {
          console.log("🎯 Sélection automatique du nouveau groupe");
          selectConversation(response.data.group, "conversation");
        }
      }
    } catch (error) {
      console.error("❌ Erreur création groupe:", error);
      console.error("❌ Détails erreur:", error.response?.data);
      alert(error.response?.data?.message || "Erreur lors de la création du groupe");
    } finally {
      setLoading(false);
    }
  };

  const handleGroupUpdated = async (updatedGroup) => {
    console.log("🔄 GroupList - Groupe mis à jour:", updatedGroup);
    
    if (updatedGroup === null) {
      // Utilisateur a quitté le groupe
      console.log("🚪 Utilisateur a quitté le groupe");
      if (onUpdateConversations) {
        const res = await API.get("/conversations");
        onUpdateConversations(res.data.conversations || []);
      }
    } else if (updatedGroup.deleted) {
      // Groupe supprimé
      console.log("🗑️ Groupe supprimé");
      if (onUpdateConversations) {
        const res = await API.get("/conversations");
        onUpdateConversations(res.data.conversations || []);
      }
    } else if (updatedGroup._id) {
      // Mise à jour normale du groupe
      console.log("📝 Groupe normalement mis à jour");
      if (onUpdateConversations) {
        const res = await API.get("/conversations");
        onUpdateConversations(res.data.conversations || []);
      }
    }
    
    setSelectedGroup(null);
  };

  const getGroupDisplayName = (group) => {
    return group.groupName || `Groupe ${group.participants?.length || 0} membres`;
  };

  const getLastMessageContent = (group) => {
    if (!group.lastMessage) return "Nouveau groupe";

    const lastMsg = group.lastMessage;
    switch (lastMsg.typeMessage) {
      case "audio": return "🎵 Message audio";
      case "image": return "🖼️ Image";
      case "video": return "🎥 Vidéo";
      case "file": return "📎 Fichier";
      default: 
        return lastMsg.content && lastMsg.content.length > 30
          ? lastMsg.content.substring(0, 30) + "..."
          : lastMsg.content || "Message";
    }
  };

  return (
    <div className="w-full bg-gray-100 p-4 flex flex-col h-full">
      {/* En-tête avec bouton création */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Groupes</h2>
        <button
          onClick={() => {
            console.log("🎯 Bouton créer groupe cliqué");
            setShowCreateModal(true);
          }}
          disabled={loading}
          className="bg-[#f96c5c] text-white px-4 py-2 rounded-lg hover:bg-[#f97b6e] disabled:opacity-50 transition-colors flex items-center gap-2"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Création...
            </>
          ) : (
            <>
              <span>+</span>
              Créer un groupe
            </>
          )}
        </button>
      </div>

      {/* Liste des groupes */}
      <div className="flex-1 overflow-y-auto">
        {groups.length > 0 ? (
          groups.map((group) => (
            <div
              key={group._id}
              className="p-3 cursor-pointer hover:bg-[#f3807154] rounded-lg mb-2 transition-colors border border-gray-200 bg-white"
              onClick={() => {
                console.log("🎯 Groupe cliqué:", group.groupName);
                selectConversation(group, "conversation");
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setSelectedGroup(group);
              }}
            >
              <div className="flex items-center gap-3">
                {/* Photo de groupe */}
                <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {group.groupPic ? (
                    <img 
                      src={group.groupPic} 
                      alt={getGroupDisplayName(group)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-gray-600 font-bold text-lg">
                      {getGroupDisplayName(group).charAt(0)}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-gray-800 truncate">
                        {getGroupDisplayName(group)}
                      </p>
                      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                        Groupe
                      </span>
                    </div>
                    {group.lastActivity && (
                      <span className="text-xs text-gray-500 whitespace-nowrap flex-shrink-0">
                        {new Date(group.lastActivity).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                  </div>
                  
                  <p className="text-sm text-gray-600 truncate mt-1">
                    {getLastMessageContent(group)}
                  </p>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-500">
                      {group.participants?.length || 0} membres
                    </span>
                    {group.createdBy?._id === auth.user._id && (
                      <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                        Admin
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-gray-500 bg-white rounded-lg border border-gray-200">
            <div className="text-4xl mb-2">👥</div>
            <p className="font-medium">Aucun groupe</p>
            <p className="text-sm mt-1">Créez votre premier groupe pour commencer !</p>
            <button
              onClick={() => {
                console.log("🎯 Bouton créer groupe (page vide) cliqué");
                setShowCreateModal(true);
              }}
              className="mt-4 bg-[#f96c5c] text-white px-4 py-2 rounded-lg hover:bg-[#f97b6e] transition-colors"
            >
              Créer un groupe
            </button>
          </div>
        )}
      </div>

      {/* Modale création groupe */}
      {showCreateModal && (
        <CreateGroupModal
          onClose={() => {
            console.log("❌ Modale création fermée");
            setShowCreateModal(false);
          }}
          onCreate={handleCreateGroup}
          auth={auth}
        />
      )}

      {/* Modale détails groupe */}
      {selectedGroup && (
        <GroupDetailsModal
          group={selectedGroup}
          onClose={() => setSelectedGroup(null)}
          auth={auth}
          socket={socket}
          onGroupUpdated={handleGroupUpdated}
        />
      )}
    </div>
  );
}