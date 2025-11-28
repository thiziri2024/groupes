import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/AuthSocketContext";

import Sidebar from "../../components/Sidebar/Sidebar";
import ChatWindow from "../../components/Messaging/ChatWindow";
import API from "../../api/axios";
import Menu from "../../components/Sidebar/menu";
import Astuce from "./astuce";
import TopBar from "./TopBar";

import { FaLightbulb } from "react-icons/fa";

export default function Home() {
  const { auth } = useAuth();
  const { socket } = useSocket();

  const [activeMenu, setActiveMenu] = useState("discussion");
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState([]);
  const [showAstuce, setShowAstuce] = useState(false);

  // ✅ DÉPLACER LA FONCTION selectConversation AVANT TOUTE UTILISATION
  const selectConversation = async (item, type = "conversation") => {
    try {
      console.log("🎯 Sélection conversation:", { item, type });
      
      // ✅ VÉRIFICATION CRITIQUE
      if (!item || !item._id) {
        console.error("❌ Item invalide pour la sélection:", item);
        alert("Impossible de sélectionner cette conversation: données invalides");
        return;
      }

      let conversation;
      let res;

      if (type === "conversation") {
        // Rejoindre la conversation via socket
        if (socket) {
          if (item.type === "groupe") {
            socket.emit("joinConversation", item._id);
            console.log("🔗 Rejoint le groupe via socket:", item._id);
          } else {
            socket.emit("joinConversation", item._id);
            console.log("🔗 Rejoint la conversation via socket:", item._id);
          }
        }

        // Récupérer les messages
        console.log("📨 Récupération des messages pour:", item._id);
        res = await API.get(`/conversations/${item._id}/messages`);
        conversation = item;
        
        console.log("✅ Messages récupérés:", res.data.messages?.length || 0);
      } else {
        // Logique pour les contacts
        const existingConv = conversations.find(
          (conv) =>
            conv.type === "privée" &&
            conv.participants.some((p) => p._id === item._id)
        );

        if (existingConv) {
          if (socket) {
            socket.emit("joinConversation", existingConv._id);
          }
          res = await API.get(`/conversations/${existingConv._id}/messages`);
          conversation = existingConv;
        } else {
          conversation = {
            _id: `temp-${item._id}`,
            type: "contact",
            participants: [auth.user, item],
            name: `${item.prénom} ${item.nom}`,
          };
          setMessages([]);
        }
      }

      if (conversation) {
        console.log("🎯 Conversation sélectionnée:", conversation);
        setSelected({ ...conversation, type });
        if (res) {
          setMessages(res.data.messages || []);
        } else {
          setMessages([]);
        }
      }
    } catch (err) {
      console.error("❌ Erreur fetch messages:", err);
      console.error("❌ Détails de l'erreur:", err.response?.data);
      setMessages([]);
      
      alert(`Erreur lors du chargement des messages: ${err.response?.data?.message || err.message}`);
    }
  };

  // ✅ FONCTION POUR OUVRIR LE CHAT DE GROUPE (pour la modale)
  const handleOpenGroupChat = (group) => {
    selectConversation(group, "conversation");
  };

  const fetchConversations = async () => {
    try {
      const res = await API.get("/conversations");
      setConversations(res.data.conversations || []);
      console.log("📨 Conversations chargées:", res.data.conversations?.length);
    } catch (err) {
      console.error("Erreur fetch conversations:", err);
    }
  };

  // FONCTION POUR METTRE À JOUR LES CONVERSATIONS
  const updateConversationLastMessage = (conversationId, newMessage) => {
    console.log("🔄 Mise à jour conversation:", conversationId, newMessage);

    setConversations((prev) =>
      prev
        .map((conv) =>
          conv._id === conversationId
            ? {
                ...conv,
                lastMessage: newMessage,
                lastActivity: new Date(),
              }
            : conv
        )
        .sort(
          (a, b) =>
            new Date(b.lastActivity || 0) - new Date(a.lastActivity || 0)
        )
    );
  };

  // GESTION DES AUDIOS ENVOYÉS
  const handleAudioSent = (audioMessage, tempId, error) => {
    if (error) {
      setMessages((prev) => prev.filter((msg) => msg._id !== tempId));
      console.error("❌ Erreur envoi audio:", error);
      return;
    }

    if (tempId && audioMessage) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === tempId ? { ...audioMessage, isTemp: false } : msg
        )
      );
      updateConversationLastMessage(selected._id, audioMessage);
      console.log("✅ Audio confirmé:", audioMessage);
    }
  };

  // GESTION DES FICHIERS ENVOYÉS
  const handleFileSent = (fileMessage, tempId, error) => {
    if (error) {
      setMessages((prev) => prev.filter((msg) => msg._id !== tempId));
      console.error("❌ Erreur envoi fichier:", error);
      return;
    }

    if (tempId && fileMessage) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg._id === tempId ? { ...fileMessage, isTemp: false } : msg
        )
      );
      updateConversationLastMessage(selected._id, fileMessage);
      console.log("✅ Fichier confirmé:", fileMessage);
    }
  };

  // Réception des messages via socket
  useEffect(() => {
    if (!socket) return;

    const handleMessage = (data) => {
      const { message, conversationId } = data;

      console.log("📨 Message reçu du serveur:", message._id);

      if (selected && selected._id === conversationId) {
        setMessages((prev) => {
          const filtered = prev.filter(
            (msg) => !msg.isTemp && msg._id !== message._id
          );
          return [...filtered, message];
        });
      }

      updateConversationLastMessage(conversationId, message);
    };

    const handleMessageSent = (data) => {
      const { tempId, message } = data;

      if (selected && selected._id === message.id_conversation) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === tempId ? { ...message, isTemp: false } : msg
          )
        );

        updateConversationLastMessage(message.id_conversation, message);
      }
    };

    const handleInvitationAccepted = (data) => {
      console.log("🤝 Invitation acceptée:", data);
      fetchConversations();
    };

    socket.on("message:receive", handleMessage);
    socket.on("message:sent", handleMessageSent);
    socket.on("invitationAccepted", handleInvitationAccepted);

    return () => {
      socket.off("message:receive", handleMessage);
      socket.off("message:sent", handleMessageSent);
      socket.off("invitationAccepted", handleInvitationAccepted);

      if (selected && selected._id && selected.type === "conversation") {
        socket.emit("leaveConversation", selected._id);
      }
    };
  }, [socket, selected]);

  // ✅ ÉCOUTE DES ÉVÉNEMENTS CONVERSATION POUR LES GROUPES
  useEffect(() => {
    if (!socket) return;

    const handleConversationUpdated = (data) => {
      console.log("🔄 Conversation mise à jour:", data.conversation);
      if (data.conversation && data.conversation.type === "groupe") {
        console.log("🔄 Groupe mis à jour, actualisation...");
        fetchConversations(); // Recharger les conversations
      }
    };

    const handleConversationLeft = (data) => {
      console.log("🚪 Utilisateur a quitté conversation:", data);
      fetchConversations(); // Recharger les conversations
      
      // Si c'est la conversation actuelle, la désélectionner
      if (selected && selected._id === data.conversationId) {
        setSelected(null);
        setMessages([]);
      }
    };

    const handleConversationDeleted = (data) => {
      console.log("🗑️ Conversation supprimée:", data);
      fetchConversations(); // Recharger les conversations
      
      // Si c'est la conversation actuelle, la désélectionner
      if (selected && selected._id === data.conversationId) {
        setSelected(null);
        setMessages([]);
      }
    };

    // Écouter les nouvelles conversations (groupes inclus)
    const handleNewConversation = (data) => {
      console.log("🆕 Nouvelle conversation reçue:", data.conversation);
      
      if (data.userId === auth.user._id) {
        setConversations(prev => {
          const exists = prev.some(conv => conv._id === data.conversation._id);
          if (!exists) {
            return [data.conversation, ...prev];
          }
          return prev;
        });
      }
    };

    socket.on("conversation:updated", handleConversationUpdated);
    socket.on("conversation:left", handleConversationLeft);
    socket.on("conversation:deleted", handleConversationDeleted);
    socket.on("conversation:new", handleNewConversation);
    socket.on("group:created", handleNewConversation);

    return () => {
      socket.off("conversation:updated", handleConversationUpdated);
      socket.off("conversation:left", handleConversationLeft);
      socket.off("conversation:deleted", handleConversationDeleted);
      socket.off("conversation:new", handleNewConversation);
      socket.off("group:created", handleNewConversation);
    };
  }, [socket, selected, auth.user._id]);

  const onSend = (text) => {
    if (!socket || !socket.connected) {
      console.log("⚠️ Socket non connecté !");
      return;
    }
    if (!selected?._id) {
      console.log("⚠️ Aucune conversation sélectionnée !");
      return;
    }

    const tempId = `temp-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    const tempMsg = {
      _id: tempId,
      id_conversation: selected._id,
      id_sender: auth.user,
      content: text,
      typeMessage: "text",
      time: new Date(),
      isTemp: true,
    };

    setMessages((prev) => [...prev, tempMsg]);
    updateConversationLastMessage(selected._id, tempMsg);

    if (selected.type === "conversation") {
      socket.emit("message:send", {
        conversationId: selected._id,
        senderId: auth.user._id,
        content: text,
        typeMessage: "text",
        tempId: tempId,
      });
    } else if (selected.type === "contact") {
      console.log("📨 Envoi à un contact - besoin de créer une conversation");
    }

    console.log("📤 Message envoyé (temp ID):", tempId);
  };

  // ✅ RENDRE LA FONCTION ACCESSIBLE POUR LA MODALE
  useEffect(() => {
    window.openGroupChat = handleOpenGroupChat;
    
    return () => {
      window.openGroupChat = null;
    };
  }, [handleOpenGroupChat]);

  // Charger les conversations au démarrage
  useEffect(() => {
    const initializeData = async () => {
      try {
        await fetchConversations();
      } catch (err) {
        console.error("Erreur initialisation:", err);
      } finally {
        setLoading(false);
      }
    };

    if (auth?.token) {
      initializeData();
    }
  }, [auth]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de vos conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh]">
      <TopBar />

      <div className="flex flex-1 bg-white overflow-hidden">
        <Menu active={activeMenu} setActive={setActiveMenu} />

        {/* 🟦 PARTIE GAUCHE - SIDEBAR (Discussions/Groupes/Contacts/Invitations) */}
        {(activeMenu === "discussion" || activeMenu === "groups" || activeMenu === "contacts" || activeMenu === "invitations") && (
          <div className="w-[29%] flex-shrink-0 border-r border-gray-200 overflow-y-auto rounded-tl-3xl">
            <Sidebar
              auth={auth}
              selectedMenu={activeMenu}
              selectConversation={selectConversation}
              socket={socket}
              conversations={conversations}
              onUpdateConversations={setConversations}
            />
          </div>
        )}

        {/* 🟨 PARTIE DROITE - CHAT WINDOW ou PAGE D'ACCUEIL */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selected ? (
            <ChatWindow
              messages={messages}
              selected={selected}
              auth={auth}
              onSend={onSend}
              socket={socket}
              onAudioSent={handleAudioSent}
              onFileSent={handleFileSent}
            />
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center bg-gray-100 p-8 overflow-auto">
              <div className="flex flex-col items-center text-center max-w-md">
                <img
                  src="/LOGO-Officiel.png"
                  alt="Logo"
                  className="
                    w-32 h-32 lg:w-48 lg:h-48
                    object-contain mb-6
                    cursor-pointer
                    animate-[bounceSoftFast_0.8s_ease-in-out_infinite]
                  "
                />

                <h2 className="text-2xl font-bold text-[#f96c5c] mb-4">
                  Bienvenue sur Tala !
                </h2>

                <p className="text-gray-600 mb-6">
                  {activeMenu === "groups" 
                    ? "Sélectionnez un groupe ou créez-en un nouveau pour commencer à discuter."
                    : "Sélectionnez une conversation ou recherchez des utilisateurs pour commencer à discuter."
                  }
                </p>

                <button
                  onClick={() => setShowAstuce(true)}
                  className="mb-4 px-4 py-2 bg-[#f97b6e] text-white rounded-full shadow hover:bg-[#f38071af] transition"
                >
                  <FaLightbulb className="inline-block mr-2" />
                  Astuces
                </button>

                {showAstuce && <Astuce onClose={() => setShowAstuce(false)} />}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}