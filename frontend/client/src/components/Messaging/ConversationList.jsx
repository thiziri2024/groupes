//ConversationList.jsx
import { FaEllipsisV, FaTrash, FaUserPlus, FaUserMinus, FaSignOutAlt, FaCog, FaComments } from "react-icons/fa";
import { useState } from "react";
import GroupDetailsModal from "./GroupDetailsModal";
import API from "../../api/axios";

export default function ConversationList({
  conversations,
  selectConversation,
  auth,
  socket,
  onUpdateConversations
}) {
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, conversation: null });
  const [loadingAction, setLoadingAction] = useState(null);

  const getConversationDisplayName = (conv) => {
    if (conv.type === "groupe" && conv.groupName) {
      return conv.groupName;
    }
    
    if (conv.participants && conv.participants.length > 0) {
      const otherParticipant = conv.participants.find(
        (p) => p._id !== auth.user._id
      );
      return otherParticipant ? `${otherParticipant.prénom} ${otherParticipant.nom}` : "Conversation";
    }
    
    return "Conversation sans nom";
  };

  const getLastMessageContent = (conv) => {
    if (!conv.lastMessage) return "Nouvelle conversation";
    
    const lastMsg = conv.lastMessage;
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

  const handleContextMenu = (e, conversation) => {
    e.preventDefault();
    e.stopPropagation();
    
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      conversation: conversation
    });
  };

  const closeContextMenu = () => {
    setContextMenu({ visible: false, x: 0, y: 0, conversation: null });
    setLoadingAction(null);
  };

const handleDeleteConversation = async (conversation) => {
  if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette conversation ? Tous les messages seront effacés.")) {
    return;
  }

  try {
    setLoadingAction('delete-conversation');
    
    if (conversation.type === "groupe") {
      await API.delete(`/groups/${conversation._id}`);
      alert("✅ Groupe supprimé avec succès !");
    } else {
      // Pour les conversations privées
      const response = await API.delete(`/conversations/${conversation._id}`);
      
      if (response.data.success) {
        // Émettre l'événement socket pour mise à jour en temps réel
        if (socket) {
          socket.emit("conversation:updated", {
            conversation: response.data.conversation
          });
        }
        alert("✅ Conversation supprimée avec succès !");
      }
    }

    // Mettre à jour IMMÉDIATEMENT la liste
    if (onUpdateConversations) {
      const res = await API.get("/conversations");
      onUpdateConversations(res.data.conversations || []);
    }

    closeContextMenu();
  } catch (error) {
    console.error("❌ Erreur suppression conversation:", error);
    alert(error.response?.data?.message || "Erreur lors de la suppression");
  }
};

  const handleLeaveGroup = async (conversation) => {
    if (!window.confirm("Êtes-vous sûr de vouloir quitter ce groupe ?")) {
      return;
    }

    try {
      setLoadingAction('leave-group');
      await API.post(`/groups/${conversation._id}/leave`);
      alert("✅ Vous avez quitté le groupe !");
      
      // Mettre à jour la liste des conversations
      if (onUpdateConversations) {
        const res = await API.get("/conversations");
        onUpdateConversations(res.data.conversations || []);
      }

      closeContextMenu();
    } catch (error) {
      console.error("❌ Erreur quitter groupe:", error);
      alert(error.response?.data?.message || "Erreur lors de la sortie du groupe");
    }
  };

  const handleOpenConversation = (conversation) => {
    selectConversation(conversation, "conversation");
    closeContextMenu();
  };

  const isGroupAdmin = (conversation) => {
    return conversation.type === "groupe" && 
           conversation.createdBy?._id === auth.user._id;
  };

  return (
    <div onClick={closeContextMenu}>
      {conversations.length === 0 ? (
        <p className="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">
          Aucune conversation
        </p>
      ) : (
        conversations.map((conv) => (
          <div
            key={conv._id}
            className="p-3 cursor-pointer hover:bg-[#f3807154] rounded-lg mb-2 transition-colors border border-gray-200 bg-white relative group"
            onClick={() => handleOpenConversation(conv)}
            onContextMenu={(e) => handleContextMenu(e, conv)}
          >
            {/* Bouton 3 points */}
<button
  onClick={(e) => {
    e.stopPropagation();
    console.log("🎯 BOUTON 3 POINTS CLIQUE - Données du groupe:", {
      groupe: conv,
      id: conv._id,
      nom: conv.groupName,
      participants: conv.participants,
      createdBy: conv.createdBy,
      type: conv.type
    });
    
    if (conv.type === "groupe") {
      setSelectedGroup(conv);
    } else {
      handleContextMenu(e, conv);
    }
  }}
  className="absolute top-2 right-2 p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-200 rounded"
  title="Options"
>
  <FaEllipsisV size={14} />
</button>

            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <p className="font-bold text-gray-800">
                  {getConversationDisplayName(conv)}
                </p>
                {conv.type === "groupe" && (
                  <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                    Groupe
                  </span>
                )}
              </div>
              {conv.lastActivity && (
                <span className="text-xs text-gray-500">
                  {new Date(conv.lastActivity).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
            
            <p className="text-sm text-gray-600 truncate mt-1">
              {getLastMessageContent(conv)}
            </p>
            
            {conv.type === "groupe" && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-gray-500">
                  {conv.participants?.length || 0} membres
                </span>
                {isGroupAdmin(conv) && (
                  <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                    Admin
                  </span>
                )}
              </div>
            )}
          </div>
        ))
      )}

      {/* Modal pour les groupes */}
      {selectedGroup && (
        <GroupDetailsModal
          group={selectedGroup}
          onClose={() => setSelectedGroup(null)}
          auth={auth}
          socket={socket}
          onGroupUpdated={(updatedGroup) => {
            console.log("Groupe mis à jour:", updatedGroup);
            if (onUpdateConversations) {
              // Recharger les conversations
              const fetchConversations = async () => {
                const res = await API.get("/conversations");
                onUpdateConversations(res.data.conversations || []);
              };
              fetchConversations();
            }
          }}
        />
      )}

      {/* Menu contextuel UNIFIÉ */}
      {contextMenu.visible && contextMenu.conversation && (
        <div 
          className="fixed bg-white border border-gray-200 rounded-lg shadow-xl z-50 py-2 min-w-48"
          style={{ 
            top: Math.min(contextMenu.y, window.innerHeight - 200), 
            left: Math.min(contextMenu.x, window.innerWidth - 200)
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Option commune : Ouvrir la conversation */}
          <button
            onClick={() => handleOpenConversation(contextMenu.conversation)}
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-3 text-blue-600"
          >
            <FaComments />
            <span>Ouvrir la conversation</span>
          </button>

          {contextMenu.conversation.type === "groupe" ? (
            // Options pour les GROUPES
            <>
              <button
                onClick={() => {
                  setSelectedGroup(contextMenu.conversation);
                  closeContextMenu();
                }}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-3"
              >
                <FaCog className="text-blue-500" />
                <span>Gérer le groupe</span>
              </button>
              
              {isGroupAdmin(contextMenu.conversation) ? (
                <button
                  onClick={() => handleDeleteConversation(contextMenu.conversation)}
                  disabled={loadingAction === 'delete-conversation'}
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-3 text-red-600 disabled:opacity-50"
                >
                  {loadingAction === 'delete-conversation' ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                  ) : (
                    <FaTrash />
                  )}
                  <span>
                    {loadingAction === 'delete-conversation' ? 'Suppression...' : 'Supprimer le groupe'}
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => handleLeaveGroup(contextMenu.conversation)}
                  disabled={loadingAction === 'leave-group'}
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-3 text-red-600 disabled:opacity-50"
                >
                  {loadingAction === 'leave-group' ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                  ) : (
                    <FaSignOutAlt />
                  )}
                  <span>
                    {loadingAction === 'leave-group' ? 'Sortie...' : 'Quitter le groupe'}
                  </span>
                </button>
              )}
            </>
          ) : (
            // Options pour les CONVERSATIONS PRIVÉES
            <>
              <button
                onClick={() => handleDeleteConversation(contextMenu.conversation)}
                disabled={loadingAction === 'delete-conversation'}
                className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center gap-3 text-red-600 disabled:opacity-50"
              >
                {loadingAction === 'delete-conversation' ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                ) : (
                  <FaTrash />
                )}
                <span>
                  {loadingAction === 'delete-conversation' ? 'Suppression...' : 'Supprimer la conversation'}
                </span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}