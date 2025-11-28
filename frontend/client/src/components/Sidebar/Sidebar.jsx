// frontend/src/components/Sidebar/Sidebar.jsx - Version complète mise à jour
import { useEffect, useState } from "react";
import API from "../../api/axios";
import UserSearch from "./UserSearch";
import GroupList from "../Messaging/GroupList";

export default function Sidebar({
  auth,
  selectConversation,
  socket,
  selectedMenu,
  conversations = [],
  onUpdateConversations,
}) {
  const [contacts, setContacts] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [contactsStatus, setContactsStatus] = useState({});


   // 🔍 DEBUG: Vérifiez quelle menu est actif
  useEffect(() => {
    console.log("🎯 Sidebar - Menu actif:", selectedMenu);
    console.log("📊 Sidebar - Conversations reçues:", conversations.length);
  }, [selectedMenu, conversations]);

  // ⚡ Charger contacts et invitations
  const fetchSidebarData = async () => {
    try {
      const resContacts = await API.get("/contacts");
      setContacts(resContacts.data.contacts || []);
      setInvitations(resContacts.data.invitations || []);
      console.log("📱 Contacts chargés:", resContacts.data.contacts?.length);
    } catch (err) {
      console.error("Erreur fetch sidebar:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ FONCTION AMÉLIORÉE POUR CHARGER LES STATUTS DES CONTACTS
// In the fetchContactsStatus function in Sidebar.jsx - Update this part:
// ✅ FONCTION AMÉLIORÉE POUR CHARGER LES STATUTS DES CONTACTS
const fetchContactsStatus = async () => {
  try {
    console.log("🔄 Chargement des statuts des contacts...");
    const res = await API.get("/users/contacts/status");
    
    if (res.data.success && res.data.contacts) {
      const statusMap = {};
      res.data.contacts.forEach((contact) => {
        if (contact.user && contact.user._id) {
          statusMap[contact.user._id] = contact.status;
        }
      });
      setContactsStatus(statusMap);
      console.log("✅ Statuts des contacts chargés:", Object.keys(statusMap).length);
    } else {
      console.warn("⚠️ Réponse inattendue de l'API contacts status:", res.data);
      setContactsStatus({});
    }
  } catch (err) {
    console.error("❌ Erreur fetch contacts status:", err);
    // Set empty status map on error to avoid breaking the UI
    setContactsStatus({});
  }
};

  // ✅ FONCTION POUR METTRE À JOUR SON PROPRE STATUT
  const updateMyStatus = async (status) => {
    try {
      await API.patch("/users/status", { status });
      console.log(`✅ Statut mis à jour: ${status}`);
    } catch (err) {
      console.error("❌ Erreur mise à jour statut:", err);
    }
  };

  // ✅ FONCTION POUR AFFICHER LE DERNIER MESSAGE
  const getLastMessageContent = (conv) => {
    if (!conv.lastMessage) return "Nouvelle conversation";

    const lastMsg = conv.lastMessage;

    switch (lastMsg.typeMessage) {
      case "audio":
        return "🎵 Message audio";
      case "image":
        return "🖼️ Image";
      case "video":
        return "🎥 Vidéo";
      case "file":
        return "📎 Fichier";
      default:
        return lastMsg.content && lastMsg.content.length > 30
          ? lastMsg.content.substring(0, 30) + "..."
          : lastMsg.content || "Message";
    }
  };

  // ✅ FONCTION POUR AFFICHER LE NOM DE LA CONVERSATION
  const getConversationDisplayName = (conv) => {
    if (conv.type === "groupe" && conv.groupName) {
      return conv.groupName;
    }

    if (conv.participants && conv.participants.length > 0) {
      const otherParticipant = conv.participants.find(
        (p) => p._id !== auth.user._id
      );

      if (otherParticipant) {
        if (otherParticipant.nom && otherParticipant.prénom) {
          return `${otherParticipant.prénom} ${otherParticipant.nom}`;
        } else {
          return "Utilisateur supprimé";
        }
      }
    }

    return "Conversation sans nom";
  };

  // ✅ FONCTION POUR ENVOYER UNE INVITATION
  const handleSendInvitation = async (userId) => {
    try {
      await API.post("/contacts/request", { contactId: userId });
      alert("✅ Invitation envoyée avec succès !");
      fetchSidebarData();
    } catch (error) {
      console.error("Erreur envoi invitation:", error);
      alert(
        "❌ " +
          (error.response?.data?.message || "Impossible d'envoyer l'invitation")
      );
    }
  };

  // ✅ FONCTION POUR RÉPONDRE AUX INVITATIONS
  const handleRespondToInvitation = async (contactId, action) => {
    try {
      const response = await API.post("/contacts/respond", {
        contactId: contactId,
        action: action,
      });

      if (response.data.success) {
        if (action === "accept" && socket) {
          socket.emit("acceptInvitation", { contactId });
        }

        alert(
          action === "accept"
            ? "✅ Invitation acceptée !"
            : "❌ Invitation refusée"
        );
        fetchSidebarData();
        fetchContactsStatus(); // Recharger les statuts après acceptation
      }
    } catch (error) {
      console.error(`Erreur ${action} invitation:`, error);
      alert(
        "❌ " +
          (error.response?.data?.message ||
            `Erreur lors de ${
              action === "accept" ? "l'acceptation" : "du refus"
            }`)
      );
    }
  };

  // ✅ FONCTION POUR DÉCONNEXION
  /*const handleLogout = () => {
    if (window.confirm("Voulez-vous vous déconnecter ?")) {
      // Notifier le serveur de la déconnexion
      if (socket) {
        socket.emit("user:logout", auth.user._id);
      }
      
      // Mettre le statut "Hors ligne" avant de se déconnecter
      updateMyStatus("Hors ligne").finally(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      });
    }
  };*/

  // ⚡ CHARGEMENT INITIAL
  useEffect(() => {
    const initializeData = async () => {
      await fetchSidebarData();
      await fetchContactsStatus();
    };

    initializeData();
  }, []);

  // ⚡ METTRE À JOUR LE STATUT QUAND LE SOCKET SE CONNECTE
  useEffect(() => {
    if (socket?.connected) {
      console.log("🔌 Socket connecté - Mise à jour statut: En ligne");
      updateMyStatus("En ligne");
    }
  }, [socket?.connected]);

  // ⚡ ÉCOUTE DES MISES À JOUR DE STATUT EN TEMPS RÉEL
  useEffect(() => {
    if (!socket) return;

    const handleUserStatus = (data) => {
      console.log("📱 Statut utilisateur mis à jour en temps réel:", data);
      setContactsStatus(prev => ({
        ...prev,
        [data.userId]: data.status === "online" ? "En ligne" : "Hors ligne"
      }));
    };

    const handleAccepted = (contact) => {
      setInvitations((prev) => prev.filter((i) => i._id !== contact._id));
      fetchSidebarData();
      fetchContactsStatus();
    };

    socket.on("user:status", handleUserStatus);
    socket.on("invitationAccepted", handleAccepted);

    return () => {
      socket.off("user:status", handleUserStatus);
      socket.off("invitationAccepted", handleAccepted);
    };
  }, [socket]);

  // ⚡ ACTUALISATION PÉRIODIQUE DES STATUTS
  useEffect(() => {
    const interval = setInterval(() => {
      fetchContactsStatus();
    }, 45000); // Actualiser toutes les 45 secondes

    return () => clearInterval(interval);
  }, []);

  if (loading)
    return <div className="w-full bg-gray-100 p-4">Chargement...</div>;

  return (
    <div className="w-full bg-gray-100 p-4 flex flex-col h-full">
      {/* 🔍 BARRE DE RECHERCHE */}
      <div className="mb-4">
        <UserSearch onSendInvitation={handleSendInvitation} auth={auth} />
      </div>

      {/* 🔄 CONTENU QUI CHANGE SELON LE MENU */}
      <div className="flex-1 overflow-y-auto">
        {/* 🟦 DISCUSSIONS */}
{selectedMenu === "discussion" && (
  <div>
    <h2 className="text-lg font-semibold mb-2">Conversations</h2>

    {conversations.length > 0 ? (
      conversations.map((conv) => (
        <div
          key={conv._id}
          className="p-3 cursor-pointer hover:bg-[#f3807154] rounded-lg mb-2 transition-colors border border-gray-200 bg-white"
          onClick={() => selectConversation(conv, "conversation")}
        >
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <p className="font-bold text-gray-800">
                {getConversationDisplayName(conv)}
              </p>
              {/* Indicateur pour les groupes */}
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
          
          {/* Info supplémentaire pour les groupes */}
          {conv.type === "groupe" && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-gray-500">
                {conv.participants?.length || 0} membres
              </span>
              {conv.createdBy?._id === auth.user._id && (
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                  Admin
                </span>
              )}
            </div>
          )}
        </div>
      ))
    ) : (
      <div className="text-gray-500 text-center py-4 bg-gray-50 rounded-lg">
        Aucune conversation
      </div>
    )}
  </div>
)}

{selectedMenu === "groups" && (
  <GroupList
    auth={auth}
    selectConversation={selectConversation}
    socket={socket}
    conversations={conversations}
    onUpdateConversations={onUpdateConversations}
  />
)}

{selectedMenu === "contacts" && (
  <div>
    <h2 className="text-lg font-semibold mb-2">Contacts</h2>
    {contacts.length > 0 ? (
      contacts.map((c) => {
        if (!c.contactId) return null;

        const status = contactsStatus[c.contactId._id] || "Hors ligne";
        const isOnline = status === "En ligne";

        return (
          <div
            key={c._id}
            className="p-3 cursor-pointer hover:bg-gray-200 rounded-lg transition-colors border border-gray-200 bg-white mb-2"
            onClick={() =>
              selectConversation &&
              selectConversation(c.contactId, "contact")
            }
          >
            <div className="flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">
                  {c.contactId.prénom} {c.contactId.nom}
                </p>
                {c.contactId.username && (
                  <p className="text-xs text-gray-500">
                    @{c.contactId.username}
                  </p>
                )}
                <p className="text-xs text-gray-400 truncate">
                  {c.contactId.email}
                </p>
              </div>
              <span
                className={`text-xs font-medium ${
                  isOnline
                    ? "text-green-600"
                    : "text-gray-500"
                }`}
              >
                {isOnline ? "🟢" : "⚫"}
              </span>
            </div>
            {!isOnline && (
              <p className="text-xs text-gray-400 mt-1">
                Dernière connexion: récemment
              </p>
            )}
          </div>
        );
      })
    ) : (
      <div className="text-gray-500 text-center py-3 bg-gray-50 rounded-lg">
        Aucun contact
      </div>
    )}
  </div>
)}

        {/* 🟪 INVITATIONS */}
        {selectedMenu === "invitations" && (
          <div>
            <h2 className="text-lg font-semibold mb-2">
              Invitations en attente
            </h2>
            {invitations.length > 0 ? (
              invitations.map((inv) => (
                <div
                  key={inv._id}
                  className="p-3 border-b border-gray-200 bg-white rounded-lg mb-2 shadow-sm"
                >
                  <p className="font-bold">
                    {inv.id_user.prénom} {inv.id_user.nom}
                  </p>
                  <p className="text-sm">{inv.id_user.email}</p>
                  <div className="flex space-x-2 mt-2">
                    <button
                      onClick={() =>
                        handleRespondToInvitation(inv.id_user._id, "accept")
                      }
                      className="flex-1 bg-green-500 text-white py-2 rounded-lg text-sm hover:bg-green-600 transition-colors"
                    >
                      Accepter
                    </button>
                    <button
                      onClick={() =>
                        handleRespondToInvitation(inv.id_user._id, "reject")
                      }
                      className="flex-1 bg-red-500 text-white py-2 rounded-lg text-sm hover:bg-red-600 transition-colors"
                    >
                      Refuser
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-gray-500 text-center py-3 bg-gray-50 rounded-lg">
                Aucune invitation en attente
              </div>
            )}
          </div>
        )}
      </div>


    </div>
  );
}