import { FaEllipsisV, FaTrash, FaCog, FaComments, FaClock, FaEraser } from "react-icons/fa";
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
        // ✅ POUR LES GROUPES : Supprimer seulement les messages (vider la conversation)
        const response = await API.delete(`/conversations/${conversation._id}`);
        
        if (response.data.success) {
          if (socket) {
            socket.emit("conversation:updated", {
              conversation: response.data.conversation
            });
          }
          alert("✅ Messages du groupe supprimés !");
        }
      } else {
        // Pour les conversations privées : suppression normale
        const response = await API.delete(`/conversations/${conversation._id}`);
        
        if (response.data.success) {
          if (socket) {
            socket.emit("conversation:updated", {
              conversation: response.data.conversation
            });
          }
          alert("✅ Conversation supprimée avec succès !");
        }
      }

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

  const handleOpenConversation = (conversation) => {
    selectConversation(conversation, "conversation");
    closeContextMenu();
  };

  const handleOpenGroupDetails = (conversation) => {
    setSelectedGroup(conversation);
    closeContextMenu();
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
          >
            {/* ✅ BOUTON 3 POINTS */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleContextMenu(e, conv);
              }}
              className="absolute top-3 right-3 p-2 opacity-0 group-hover:opacity-100 transition-all hover:bg-gray-200 rounded-full"
              title="Options"
            >
              <FaEllipsisV size={16} className="text-gray-600" />
            </button>

            <div className="flex items-center gap-3">
              {/* Photo de profil */}
              <div className="w-12 h-12 rounded-full bg-gray-300 flex items-center justify-center overflow-hidden flex-shrink-0">
                {conv.type === "groupe" && conv.groupPic ? (
                  <img 
                    src={conv.groupPic} 
                    alt={getConversationDisplayName(conv)}
                    className="w-full h-full object-cover"
                  />
                ) : conv.participants && conv.participants.find(p => p._id !== auth.user._id)?.profilePic ? (
                  <img 
                    src={conv.participants.find(p => p._id !== auth.user._id).profilePic} 
                    alt={getConversationDisplayName(conv)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-gray-600 font-bold text-lg">
                    {getConversationDisplayName(conv).charAt(0)}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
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
                </div>
                
                <p className="text-sm text-gray-600 truncate mt-1">
                  {getLastMessageContent(conv)}
                </p>
                
                <div className="flex items-center justify-between mt-2">
                  {conv.type === "groupe" && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">
                        {conv.participants?.length || 0} membres
                      </span>
                    </div>
                  )}
                  
                  {/* HEURE DESCENDUE SOUS LE BOUTON */}
                  {conv.lastActivity && (
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <FaClock size={10} />
                      <span>
                        {new Date(conv.lastActivity).toLocaleTimeString([], {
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
              const fetchConversations = async () => {
                const res = await API.get("/conversations");
                onUpdateConversations(res.data.conversations || []);
              };
              fetchConversations();
            }
          }}
        />
      )}

      {/* ✅ MENU CONTEXTUEL AVEC SUPPRESSION DES MESSAGES POUR GROUPES */}
      {contextMenu.visible && contextMenu.conversation && (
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
            onClick={() => handleOpenConversation(contextMenu.conversation)}
            className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center gap-3 text-blue-600 transition-colors"
          >
            <FaComments className="text-blue-500" />
            <span className="font-medium">Ouvrir la conversation</span>
          </button>

          {/* Options communes */}
          {contextMenu.conversation.type === "groupe" && (
            <button
              onClick={() => handleOpenGroupDetails(contextMenu.conversation)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors"
            >
              <FaCog className="text-gray-600" />
              <span className="font-medium">Gérer le groupe</span>
            </button>
          )}

          {/* ✅ OPTION SUPPRIMER LES MESSAGES POUR TOUS */}
          <button
            onClick={() => handleDeleteConversation(contextMenu.conversation)}
            disabled={loadingAction === 'delete-conversation'}
            className="w-full text-left px-4 py-3 hover:bg-red-50 flex items-center gap-3 text-red-600 disabled:opacity-50 transition-colors"
          >
            {loadingAction === 'delete-conversation' ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
            ) : (
              <FaEraser className="text-red-500" />
            )}
            <span className="font-medium">
              {loadingAction === 'delete-conversation' 
                ? 'Suppression...' 
                : contextMenu.conversation.type === "groupe" 
                  ? 'Supprimer les messages' 
                  : 'Supprimer la conversation'
              }
            </span>
          </button>
        </div>
      )}
    </div>
  );
}