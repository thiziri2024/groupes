import { useState, useEffect } from "react";
import API from "../../api/axios";
import CreateGroupModal from "./CreateGroupModal";
import GroupDetailsModal from "./GroupDetailsModal";
import { FaEllipsisV, FaTrash, FaUserPlus, FaSignOutAlt, FaCog, FaComments, FaClock } from "react-icons/fa";

export default function GroupList({ 
  auth, 
  selectConversation, 
  socket,
  conversations = [],
  onUpdateConversations 
}) {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, group: null });
  const [loadingAction, setLoadingAction] = useState(null);

  // Filtrer uniquement les conversations de type groupe
  const groups = conversations.filter(conv => conv.type === "groupe");

  const handleContextMenu = (e, group) => {
    e.preventDefault();
    e.stopPropagation();
    
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      group: group
    });
  };

  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, group: null });
    setLoadingAction(null);
  };

  const handleCreateGroup = async (groupData) => {
    try {
      const response = await API.post("/groups", groupData);
      
      if (response.data.success) {
        setShowCreateModal(false);
        
        if (onUpdateConversations) {
          const res = await API.get("/conversations");
          onUpdateConversations(res.data.conversations || []);
        }
        
        if (response.data.group && response.data.group._id) {
          selectConversation(response.data.group, "conversation");
        }
      }
    } catch (error) {
      console.error("❌ Erreur création groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la création du groupe");
    }
  };

  const handleDeleteGroup = async (group) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer définitivement ce groupe ? Cette action est irréversible.")) {
      return;
    }

    try {
      setLoadingAction('delete-group');
      const response = await API.delete(`/groups/${group._id}`);

      if (response.data.success) {
        if (onUpdateConversations) {
          const res = await API.get("/conversations");
          onUpdateConversations(res.data.conversations || []);
        }
        
        alert("✅ Groupe supprimé avec succès !");
        closeContextMenu();
      }
    } catch (error) {
      console.error("❌ Erreur suppression groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la suppression du groupe");
    }
  };

  const handleLeaveGroup = async (group) => {
    if (!window.confirm("Êtes-vous sûr de vouloir quitter ce groupe ?")) {
      return;
    }

    try {
      setLoadingAction('leave-group');
      const response = await API.post(`/groups/${group._id}/leave`);

      if (response.data.success) {
        if (onUpdateConversations) {
          const res = await API.get("/conversations");
          onUpdateConversations(res.data.conversations || []);
        }
        
        alert("✅ Vous avez quitté le groupe !");
        closeContextMenu();
      }
    } catch (error) {
      console.error("❌ Erreur quitter groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la sortie du groupe");
    }
  };

  const handleOpenConversation = (group) => {
    selectConversation(group, "conversation");
    closeContextMenu();
  };

  const handleOpenGroupDetails = (group) => {
    setSelectedGroup(group);
    closeContextMenu();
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

  const isGroupAdmin = (group) => {
    if (!group.createdBy) return false;
    
    // Gestion robuste de l'admin
    const adminId = typeof group.createdBy === 'object' 
      ? group.createdBy._id?.toString()
      : group.createdBy.toString();
    
    return adminId === auth.user._id.toString();
  };

  return (
    <div className="w-full bg-gray-100 p-4 flex flex-col h-full" onClick={closeContextMenu}>
      {/* En-tête avec bouton création */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Groupes</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#f96c5c] text-white px-4 py-2 rounded-lg hover:bg-[#f97b6e] transition-colors flex items-center gap-2"
        >
          <span>+</span>
          Créer un groupe
        </button>
      </div>

      {/* Liste des groupes */}
      <div className="flex-1 overflow-y-auto">
        {groups.length > 0 ? (
          groups.map((group) => (
            <div
              key={group._id}
              className="p-3 cursor-pointer hover:bg-[#f3807154] rounded-lg mb-2 transition-colors border border-gray-200 bg-white relative group"
              onClick={() => handleOpenConversation(group)}
            >
              {/* ✅ BOUTON 3 POINTS AVEC STYLE ARRONDI */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleContextMenu(e, group);
                }}
                className="absolute top-3 right-3 p-2 opacity-0 group-hover:opacity-100 transition-all hover:bg-gray-200 rounded-full" // ✅ rounded-full pour plus arrondi
                title="Options du groupe"
              >
                <FaEllipsisV size={16} className="text-gray-600" />
              </button>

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
                  </div>
                  
                  <p className="text-sm text-gray-600 truncate mt-1">
                    {getLastMessageContent(group)}
                  </p>
                  
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {group.participants?.length || 0} membres
                      </span>
                      {isGroupAdmin(group) && (
                        <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                          Admin
                        </span>
                      )}
                    </div>
                    
                    {/* ✅ HEURE DESCENDUE SOUS LE BOUTON */}
                    {group.lastActivity && (
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <FaClock size={10} />
                        <span>
                          {new Date(group.lastActivity).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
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
              onClick={() => setShowCreateModal(true)}
              className="mt-4 bg-[#f96c5c] text-white px-4 py-2 rounded-lg hover:bg-[#f97b6e] transition-colors"
            >
              Créer un groupe
            </button>
          </div>
        )}
      </div>

      {/* ✅ MENU CONTEXTUEL AMÉLIORÉ */}
      {contextMenu.visible && contextMenu.group && (
        <div 
          className="fixed bg-white border border-gray-200 rounded-xl shadow-2xl z-50 py-2 min-w-48"
          style={{ 
            top: Math.min(contextMenu.y, window.innerHeight - 200), 
            left: Math.min(contextMenu.x, window.innerWidth - 200)
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Option : Ouvrir la conversation */}
          <button
            onClick={() => handleOpenConversation(contextMenu.group)}
            className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center gap-3 text-blue-600 transition-colors"
          >
            <FaComments className="text-blue-500" />
            <span className="font-medium">Ouvrir la conversation</span>
          </button>

          {/* Option : Gérer le groupe */}
          <button
            onClick={() => handleOpenGroupDetails(contextMenu.group)}
            className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors"
          >
            <FaCog className="text-gray-600" />
            <span className="font-medium">Gérer le groupe</span>
          </button>
          
          {/* Options admin ou membre */}
          {isGroupAdmin(contextMenu.group) ? (
            <button
              onClick={() => handleDeleteGroup(contextMenu.group)}
              disabled={loadingAction === 'delete-group'}
              className="w-full text-left px-4 py-3 hover:bg-red-50 flex items-center gap-3 text-red-600 disabled:opacity-50 transition-colors"
            >
              {loadingAction === 'delete-group' ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
              ) : (
                <FaTrash />
              )}
              <span className="font-medium">
                {loadingAction === 'delete-group' ? 'Suppression...' : 'Supprimer le groupe'}
              </span>
            </button>
          ) : (
            <button
              onClick={() => handleLeaveGroup(contextMenu.group)}
              disabled={loadingAction === 'leave-group'}
              className="w-full text-left px-4 py-3 hover:bg-red-50 flex items-center gap-3 text-red-600 disabled:opacity-50 transition-colors"
            >
              {loadingAction === 'leave-group' ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
              ) : (
                <FaSignOutAlt />
              )}
              <span className="font-medium">
                {loadingAction === 'leave-group' ? 'Sortie...' : 'Quitter le groupe'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Modale création groupe */}
      {showCreateModal && (
        <CreateGroupModal
          onClose={() => setShowCreateModal(false)}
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
          onGroupUpdated={(updatedGroup) => {
            if (onUpdateConversations) {
              const fetchConversations = async () => {
                const res = await API.get("/conversations");
                onUpdateConversations(res.data.conversations || []);
              };
              fetchConversations();
            }
          }}
        />
      )}
    </div>
  );
}