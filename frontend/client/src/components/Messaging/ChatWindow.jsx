//ChatWindow.jsx
import GroupDetailsModal from "./GroupDetailsModal";
import { useState, useRef, useEffect } from "react";
import {
  FaPhone,
  FaVideo,
  FaMicrophone,
  FaPlay,
  FaPause,
  FaPaperclip,
  FaFile,
  FaImage,
  FaVideo as FaVideoIcon,
  FaDownload,
  FaCog,
} from "react-icons/fa";
import { useCall } from "../../context/CallContext";
import TypingIndicator from "./TypingIndicator";
import AudioRecorder from "./AudioRecorder";
import API from "../../api/axios"; 

const API_BASE_URL = "http://localhost:5000";

export default function ChatWindow({
  messages,
  selected,
  auth,
  onSend,
  onAudioSent,
  onFileSent,
  socket,
}) {
  // ✅ VÉRIFICATION INITIALE POUR ÉVITER LA PAGE BLANCHE
  if (!selected) {
    return (
      <div className="flex flex-col h-full border rounded shadow bg-white items-center justify-center">
        <div className="text-gray-400 text-center">
          <div className="text-4xl mb-2">💬</div>
          <p>Aucune conversation sélectionnée</p>
          <p className="text-sm mt-2">Sélectionnez une conversation pour commencer à discuter</p>
        </div>
      </div>
    );
  }

  const [text, setText] = useState("");
  const [typingUsers, setTypingUsers] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [showAudioRecorder, setShowAudioRecorder] = useState(false);
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const [showFileMenu, setShowFileMenu] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const audioRefs = useRef({});
  const fileInputRef = useRef(null);
  const { startCall } = useCall();
  const [showGroupDetails, setShowGroupDetails] = useState(false);

  // ✅ VÉRIFICATION SOCKET AU DÉMARRAGE
  useEffect(() => {
    console.log("🔌 ChatWindow - Conversation sélectionnée:", selected);
    console.log("🔌 ChatWindow - Messages:", messages);
    
    if (socket) {
      console.log("🔌 Socket dans ChatWindow:", {
        connected: socket.connected,
        id: socket.id,
        active: !!selected?._id,
      });
    } else {
      console.warn("⚠️ Socket non disponible dans ChatWindow");
    }
  }, [socket, selected, messages]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUsers]);

  // ✅ GESTION AMÉLIORÉE DES TYPING INDICATORS
  useEffect(() => {
    if (!socket || !socket.connected || !selected?._id) {
      console.log("❌ Socket non prêt pour typing indicators");
      return;
    }

    console.log("🎯 Configuration des listeners typing pour:", selected._id);

    const handleTypingStart = (data) => {
      console.log("⌨️ Typing start reçu:", data);
      if (
        data.userId !== auth.user._id &&
        data.conversationId === selected._id
      ) {
        setTypingUsers((prev) => {
          if (!prev.includes(data.userId)) {
            return [...prev, data.userId];
          }
          return prev;
        });
      }
    };

    const handleTypingStop = (data) => {
      console.log("💤 Typing stop reçu:", data);
      if (data.conversationId === selected._id) {
        setTypingUsers((prev) => prev.filter((id) => id !== data.userId));
      }
    };

    // NETTOYAGE DES ANCIENS LISTENERS AVANT D'AJOUTER LES NOUVEAUX
    socket.off("typing:start", handleTypingStart);
    socket.off("typing:stop", handleTypingStop);

    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);

    return () => {
      console.log("🧹 Nettoyage des listeners typing");
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
    };
  }, [socket, selected, auth.user._id]);

  // ✅ GESTION AMÉLIORÉE DU TYPING
  const handleInputChange = (e) => {
    const value = e.target.value;
    setText(value);

    if (!socket || !socket.connected || !selected?._id) {
      console.log("❌ Socket non prêt pour typing");
      return;
    }

    // Début du typing
    if (value && !isTyping) {
      setIsTyping(true);
      console.log("⌨️ Envoi typing start");
      socket.emit("typing:start", {
        conversationId: selected._id,
        userId: auth.user._id,
      });
    }

    // Reset du timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Arrêt du typing après 1 seconde sans activité
    typingTimeoutRef.current = setTimeout(() => {
      if (isTyping && socket.connected) {
        setIsTyping(false);
        console.log("💤 Envoi typing stop");
        socket.emit("typing:stop", {
          conversationId: selected._id,
          userId: auth.user._id,
        });
      }
    }, 1000);
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    // ✅ VÉRIFICATION SOCKET AVANT ENVOI
    if (!socket || !socket.connected) {
      console.error("❌ Socket non connecté pour l'envoi");
      alert("Connexion perdue. Reconnexion...");
      return;
    }

    // Arrêter le typing quand on envoie le message
    if (isTyping) {
      setIsTyping(false);
      socket.emit("typing:stop", {
        conversationId: selected._id,
        userId: auth.user._id,
      });
    }

    onSend(text);
    setText("");
  };

  // ✅ FONCTION DE TÉLÉCHARGEMENT CORRIGÉE POUR LES AUDIOS
  const handleDownload = async (e, message) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      console.log("📥 Début du téléchargement:", {
        type: message.typeMessage,
        media: message.media,
        fileInfo: message.fileInfo,
      });

      // ✅ OBTENIR LE BON NOM DE FICHIER AVEC EXTENSION CORRECTE
      let fileName = "fichier-telecharge";

      if (message.fileInfo?.originalName) {
        fileName = message.fileInfo.originalName;
      } else if (message.typeMessage === "audio") {
        // ✅ FORCER .webm POUR LES AUDIOS
        fileName = `audio-message-${message._id}.webm`;
      } else if (
        message.content &&
        !message.content.includes("Message audio")
      ) {
        fileName = message.content;

        // Ajouter l'extension si manquante
        if (message.fileInfo?.extension && !fileName.includes(".")) {
          fileName += message.fileInfo.extension;
        }
      } else {
        // Nom par défaut avec extension
        const extension =
          message.fileInfo?.extension ||
          (message.typeMessage === "audio" ? ".webm" : ".bin");
        fileName = `fichier-${message._id}${extension}`;
      }

      console.log("📝 Nom de fichier final:", fileName);

      // ✅ TÉLÉCHARGEMENT AVEC FETCH POUR GARANTIR L'ENCODAGE
      const response = await fetch(message.media);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();

      // ✅ CRÉER UN BLOB AVEC LE BON TYPE MIME
      const correctBlob = new Blob([blob], {
        type:
          message.fileInfo?.mimeType ||
          (message.typeMessage === "audio" ? "audio/webm" : blob.type),
      });

      const blobUrl = URL.createObjectURL(correctBlob);

      const downloadLink = document.createElement("a");
      downloadLink.href = blobUrl;
      downloadLink.download = fileName;
      downloadLink.target = "_blank";
      downloadLink.rel = "noopener noreferrer";

      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      // ✅ NETTOYER L'URL
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      console.log("✅ Téléchargement initié:", fileName);
    } catch (error) {
      console.error("❌ Erreur téléchargement:", error);

      // ✅ FALLBACK : Téléchargement direct
      try {
        const downloadLink = document.createElement("a");
        downloadLink.href = message.media;
        downloadLink.download = fileName;
        downloadLink.target = "_blank";
        downloadLink.style.display = "none";

        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
      } catch (fallbackError) {
        console.error("❌ Échec du fallback:", fallbackError);
        // Dernier recours : ouvrir dans nouvel onglet
        window.open(message.media, "_blank", "noopener,noreferrer");
      }
    }
  };

  // FONCTION POUR ENVOYER UN FICHIER
  const handleSendFile = async (file) => {
    if (!selected?._id) {
      console.error("Aucune conversation sélectionnée");
      return;
    }

    if (!file) {
      console.error("Aucun fichier sélectionné");
      return;
    }

    // VÉRIFIER LA TAILLE DU FICHIER (50MB max)
    if (file.size > 50 * 1024 * 1024) {
      alert("Le fichier est trop volumineux (max 50MB)");
      return;
    }

    try {
      setUploadingFile(true);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("originalname", file.name);

      // DÉTERMINER LE TYPE DE MESSAGE
      let typeMessage = "file";
      if (file.type.startsWith("image/")) {
        typeMessage = "image";
      } else if (file.type.startsWith("video/")) {
        typeMessage = "video";
      } else if (file.type.startsWith("audio/")) {
        typeMessage = "audio";
      }

      formData.append("typeMessage", typeMessage);

      console.log("📁 Envoi fichier en cours...", {
        conversationId: selected._id,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        typeMessage: typeMessage,
      });

      // CRÉER UN MESSAGE TEMPORAIRE
      const tempId = `temp-file-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const tempMsg = {
        _id: tempId,
        id_conversation: selected._id,
        id_sender: auth.user,
        content: file.name,
        typeMessage: typeMessage,
        time: new Date(),
        isTemp: true,
        media: URL.createObjectURL(file),
        fileInfo: {
          originalName: file.name,
          size: file.size,
          mimeType: file.type,
          extension: "." + file.name.split(".").pop().toLowerCase(),
        },
      };

      // AJOUTER LE MESSAGE TEMPORAIRE
      if (onFileSent) {
        onFileSent(tempMsg, tempId);
      }

      // ENVOYER VIA API
      const response = await API.post(
        `/conversations/${selected._id}/file`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 30000,
        }
      );

      if (response.data.success && response.data.message) {
        console.log("✅ Fichier envoyé avec succès");

        // REMPLACER LE MESSAGE TEMPORAIRE
        if (onFileSent) {
          onFileSent(response.data.message, tempId);
        }
      }

      setShowFileMenu(false);
    } catch (error) {
      console.error("❌ Erreur envoi fichier:", error);
      console.error("❌ Détails:", error.response?.data);

      // NOTIFIER L'ERREUR
      if (onFileSent) {
        onFileSent(null, tempId, error);
      }

      alert(
        "Erreur lors de l'envoi du fichier: " +
          (error.response?.data?.message || error.message)
      );
    } finally {
      setUploadingFile(false);
    }
  };

  // GESTION DU CHOIX DE FICHIER
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      handleSendFile(file);
    }
    event.target.value = "";
  };

  // OUVRIR LE SELECTEUR DE FICHIERS
  const handleOpenFileSelector = () => {
    fileInputRef.current?.click();
  };

  // ✅ FONCTION CORRIGÉE POUR ENVOYER AUDIO
  const handleSendAudio = async (audioBlob, duration) => {
    if (!selected?._id) {
      console.error("Aucune conversation sélectionnée");
      return;
    }

    try {
      const formData = new FormData();
      // ✅ FORCER LE NOM AVEC EXTENSION .webm
      formData.append("audio", audioBlob, `audio-${Date.now()}.webm`);
      formData.append("duration", duration);
      formData.append("originalname", `audio-${Date.now()}.webm`);

      console.log("🎵 Envoi audio en cours...", {
        conversationId: selected._id,
        duration: formatTime(duration),
        size: audioBlob.size,
        type: audioBlob.type,
      });

      // Créer un message temporaire
      const tempId = `temp-audio-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const tempMsg = {
        _id: tempId,
        id_conversation: selected._id,
        id_sender: auth.user,
        content: `Message audio (${formatTime(duration)})`,
        typeMessage: "audio",
        time: new Date(),
        isTemp: true,
        media: URL.createObjectURL(audioBlob),
        duration: duration,
        fileInfo: {
          originalName: `audio-${Date.now()}.webm`,
          extension: ".webm",
          mimeType: "audio/webm",
          size: audioBlob.size,
        },
      };

      // Ajouter le message temporaire via onAudioSent
      if (onAudioSent) {
        onAudioSent(tempMsg, tempId);
      }

      // ENVOYER UNIQUEMENT via API REST
      const response = await API.post(
        `/conversations/${selected._id}/audio`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          timeout: 60000, // Timeout plus long pour les audios
        }
      );

      if (response.data.success && response.data.message) {
        console.log("✅ Audio envoyé avec succès", response.data.message);

        if (onAudioSent) {
          onAudioSent(response.data.message, tempId);
        }
      }

      setShowAudioRecorder(false);
    } catch (error) {
      console.error("❌ Erreur envoi audio:", error);
      console.error("❌ Détails:", error.response?.data);

      if (onAudioSent) {
        onAudioSent(null, tempId, error);
      }

      alert(
        "Erreur lors de l'envoi de l'audio: " +
          (error.response?.data?.message || error.message)
      );
    }
  };

  // ✅ FONCTION AMÉLIORÉE POUR OBTENIR L'URL AUDIO
  const getAudioUrl = (msg) => {
    if (!msg.media) return null;

    // Si c'est un blob temporaire ou une URL Cloudinary
    if (msg.media.startsWith("blob:") || msg.media.startsWith("http")) {
      return msg.media;
    }

    // Pour les anciens messages stockés localement
    const audioUrl = `${API_BASE_URL}/uploads/audio/${msg.media}`;
    return audioUrl;
  };

  // ✅ LECTURE AUDIO AMÉLIORÉE
  const toggleAudioPlayback = (messageId) => {
    const audioElement = audioRefs.current[messageId];

    if (!audioElement) {
      console.error("❌ Élément audio non trouvé:", messageId);
      alert("Élément audio non trouvé.");
      return;
    }

    const audioUrl = audioElement.src;
    console.log("🎵 Tentative de lecture:", {
      id: messageId,
      url: audioUrl,
      duration: audioElement.duration,
    });

    if (!audioUrl || audioUrl === "") {
      console.error("❌ Pas de source audio:", messageId);
      alert("Le fichier audio est introuvable.");
      return;
    }

    // Arrêter l'audio en cours
    if (playingAudioId && playingAudioId !== messageId) {
      const currentAudio = audioRefs.current[playingAudioId];
      if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
      }
    }

    if (playingAudioId === messageId) {
      // Mettre en pause
      audioElement.pause();
      setPlayingAudioId(null);
      console.log("⏸️ Audio mis en pause");
    } else {
      // Lire
      audioElement.currentTime = 0;
      const playPromise = audioElement.play();

      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setPlayingAudioId(messageId);
            console.log("✅ Lecture audio démarrée:", messageId);
          })
          .catch((error) => {
            console.error("❌ Erreur lecture audio détaillée:", error);

            // Tentative de correction pour Cloudinary
            if (
              audioUrl.includes("cloudinary") &&
              !audioUrl.includes(".webm")
            ) {
              console.log("🔄 Tentative avec URL modifiée...");
              audioElement.src = audioUrl + ".webm";
              audioElement
                .play()
                .then(() => setPlayingAudioId(messageId))
                .catch((e) => {
                  console.error("❌ Échec de la lecture avec URL modifiée:", e);
                  alert(`Impossible de lire l'audio: ${error.message}`);
                });
            } else {
              alert(`Impossible de lire l'audio: ${error.message}`);
            }
          });
      }
    }
  };

  const handleAudioLoad = (messageId) => {
    console.log("✅ Audio chargé:", messageId, {
      duration: audioRefs.current[messageId]?.duration,
      readyState: audioRefs.current[messageId]?.readyState,
    });
  };

  const handleAudioError = (messageId, error) => {
    console.error("❌ Erreur chargement audio:", messageId, error);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      Object.values(audioRefs.current).forEach((audio) => {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
      });
    };
  }, []);

  const formatTime = (seconds) => {
    if (!seconds || isNaN(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  // ✅ RENDER AUDIO AMÉLIORÉ - CORRIGÉ
  const renderAudioMessage = (msg) => {
    const audioUrl = getAudioUrl(msg);
    const isPlaying = playingAudioId === msg._id;

    console.log("🔊 Render Audio Message:", {
      id: msg._id,
      media: msg.media,
      url: audioUrl,
      isPlaying: isPlaying,
      isTemp: msg.isTemp,
      duration: msg.duration,
      fileInfo: msg.fileInfo,
    });

    return (
      <div className="audio-message flex items-center gap-3 p-2 bg-black bg-opacity-10 rounded-lg">
        <button
          onClick={() => toggleAudioPlayback(msg._id)}
          className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
            isPlaying
              ? "bg-red-500 text-white"
              : "bg-blue-500 text-white hover:bg-blue-600"
          }`}
        >
          {isPlaying ? <FaPause size={14} /> : <FaPlay size={14} />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">
              {msg.isTemp ? "Envoi en cours..." : "Message audio"}
            </span>
            <span className="text-xs text-gray-500">
              {formatTime(msg.duration || 0)}
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-1 mt-1">
            <div
              className="bg-blue-500 h-1 rounded-full transition-all duration-100"
              style={{
                width:
                  audioRefs.current[msg._id] &&
                  audioRefs.current[msg._id].duration
                    ? `${
                        (audioRefs.current[msg._id].currentTime /
                          audioRefs.current[msg._id].duration) *
                        100
                      }%`
                    : "0%",
              }}
            />
          </div>
        </div>

        {/* BOUTON TÉLÉCHARGEMENT AUDIO */}
        <button
          onClick={(e) => handleDownload(e, msg)}
          className="bg-green-500 text-white p-2 rounded hover:bg-green-600 transition-colors flex items-center gap-1"
          title="Télécharger l'audio"
        >
          <FaDownload size={14} />
        </button>

        {/* ÉLÉMENT AUDIO CACHÉ */}
        {audioUrl && (
          <audio
            ref={(el) => {
              audioRefs.current[msg._id] = el;
              if (el) {
                el.onloadeddata = () => handleAudioLoad(msg._id);
                el.onerror = (e) => handleAudioError(msg._id, e);
                el.onended = () => setPlayingAudioId(null);
                el.onpause = () => setPlayingAudioId(null);
              }
            }}
            src={audioUrl}
            preload="metadata"
            crossOrigin="anonymous"
          />
        )}
      </div>
    );
  };

  // FONCTION POUR OBTENIR LE NOM DE FICHIER AFFICHÉ
  const getDisplayFileName = (msg) => {
    if (msg.fileInfo?.originalName) {
      return msg.fileInfo.originalName;
    }
    if (msg.content && !msg.content.includes("Message audio")) {
      return msg.content;
    }
    return `Fichier ${msg.typeMessage}`;
  };

  const getFileSize = (bytes) => {
    if (!bytes) return "Taille inconnue";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  // RENDER POUR LES FICHIERS
  const renderFileMessage = (msg) => {
    const isImage = msg.typeMessage === "image";
    const isVideo = msg.typeMessage === "video";
    const isAudio = msg.typeMessage === "audio";
    const isGenericFile = msg.typeMessage === "file";

    const getFileIcon = () => {
      if (isImage) return <FaImage className="text-blue-500" size={24} />;
      if (isVideo) return <FaVideoIcon className="text-red-500" size={24} />;
      if (isAudio) return <FaMicrophone className="text-green-500" size={24} />;
      return <FaFile className="text-gray-500" size={24} />;
    };

    return (
      <div className="file-message max-w-sm">
        {isImage ? (
          <div className="image-container">
            <img
              src={msg.media}
              alt={getDisplayFileName(msg)}
              className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(msg.media, "_blank")}
            />
            {/* BOUTON TÉLÉCHARGEMENT IMAGE */}
            <div className="mt-2 flex justify-end">
              <button
                onClick={(e) => handleDownload(e, msg)}
                className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors flex items-center gap-1"
                title="Télécharger l'image"
              >
                <FaDownload size={12} />
                Télécharger
              </button>
            </div>
          </div>
        ) : isVideo ? (
          <div className="video-container">
            <video src={msg.media} controls className="max-w-full rounded-lg" />
            {/* BOUTON TÉLÉCHARGEMENT VIDÉO */}
            <div className="mt-2 flex justify-end">
              <button
                onClick={(e) => handleDownload(e, msg)}
                className="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600 transition-colors flex items-center gap-1"
                title="Télécharger la vidéo"
              >
                <FaDownload size={12} />
                Télécharger
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border">
            {getFileIcon()}
            <div className="flex-1 min-w-0">
              <p
                className="font-medium text-sm truncate"
                title={getDisplayFileName(msg)}
              >
                {getDisplayFileName(msg)}
              </p>
              {msg.fileInfo?.size && (
                <p className="text-xs text-gray-500">
                  {getFileSize(msg.fileInfo.size)}
                  {msg.fileInfo?.extension &&
                    ` • ${msg.fileInfo.extension.toUpperCase()}`}
                </p>
              )}
            </div>
            {/* BOUTON DE TÉLÉCHARGEMENT */}
            <button
              onClick={(e) => handleDownload(e, msg)}
              className="bg-blue-500 text-white p-2 rounded hover:bg-blue-600 transition-colors flex items-center gap-1"
              title={`Télécharger ${getDisplayFileName(msg)}`}
            >
              <FaDownload size={14} />
            </button>
          </div>
        )}

        {msg.isTemp && (
          <div className="text-xs text-yellow-600 mt-1 flex items-center gap-1">
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-yellow-600"></div>
            Envoi en cours...
          </div>
        )}
      </div>
    );
  };

  // RENDER MESSAGE CONTENT
  const renderMessageContent = (msg) => {
    switch (msg.typeMessage) {
      case "audio":
        return renderAudioMessage(msg);
      case "image":
      case "video":
      case "file":
        return renderFileMessage(msg);
      default:
        return <div className="text-content">{msg.content}</div>;
    }
  };

  const isMyMessage = (message) => {
    if (typeof message.id_sender === "object") {
      return message.id_sender._id === auth.user._id;
    } else {
      return message.id_sender === auth.user._id;
    }
  };

  const getDisplayName = () => {
    if (!selected) return "Conversation";

    // Si c'est un groupe
    if (selected.type === "groupe" || selected.type === "conversation") {
      if (selected.groupName) {
        return selected.groupName;
      }
      
      // Fallback pour les groupes sans nom
      if (selected.type === "groupe" && selected.participants) {
        return `Groupe ${selected.participants.length} membres`;
      }
    }

    // Si c'est une conversation privée
    if (selected.type === "conversation" && selected.participants) {
      const otherParticipant = selected.participants.find(
        (p) => p._id !== auth.user._id
      );
      return otherParticipant
        ? `${otherParticipant.prénom} ${otherParticipant.nom}`
        : "Conversation";
    }

    // Si c'est un contact
    return selected.prénom && selected.nom
      ? `${selected.prénom} ${selected.nom}`
      : "Utilisateur";
  };

  const getOtherParticipant = () => {
    if (!selected) return null;
    
    // Pour les groupes, on ne peut pas avoir d'autre participant unique
    if (selected.type === "groupe") {
      return null;
    }

    if (selected.type === "conversation" && selected.participants) {
      return selected.participants.find((p) => p._id !== auth.user._id);
    }
    return selected;
  };

  const handleStartCall = (callType) => {
    const otherUser = getOtherParticipant();
    if (otherUser && selected._id) {
      startCall(otherUser, selected._id, callType);
    } else {
      console.warn("❌ Impossible de démarrer l'appel: utilisateur non trouvé");
    }
  };

  return (
    <div className="flex flex-col h-full border rounded shadow bg-white">
      {/* Header avec statut socket */}
      <div className="p-4 border-b bg-gray-100 font-bold flex items-center justify-between">
        <div className="flex items-center gap-3">
  <span className="text-gray-800">{getDisplayName()}</span>
  
  {/* Badge pour identifier le type */}
  {selected.type === "groupe" && (
    <>
      <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
        Groupe
      </span>
      {/* ✅ CORRECTION : Bouton de gestion du groupe */}
      <button
        onClick={() => setShowGroupDetails(true)}
        className="text-gray-500 hover:text-gray-700 transition-colors p-2 bg-gray-100 rounded-lg hover:bg-gray-200 flex items-center gap-2"
        title="Gérer le groupe"
      >
        <FaCog size={16} />
        <span className="text-sm">Détails</span>
      </button>
    </>
  )}
          
          {selected.type === "conversation" && selected.participants && (
            <span className="text-sm text-gray-600">
              ({selected.participants.length} participants)
            </span>
          )}
          {/* ✅ INDICATEUR DE STATUT SOCKET */}
          <div
            className={`w-2 h-2 rounded-full ${
              socket?.connected ? "bg-green-500" : "bg-red-500"
            }`}
            title={socket?.connected ? "Connecté" : "Déconnecté"}
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-500">
            {messages.length} message{messages.length !== 1 ? "s" : ""}
          </div>

          {/* ✅ BOUTONS D'APPEL - MAINTENANT VISIBLES */}
          <div className="flex gap-2">
            <button
              onClick={() => handleStartCall("audio")}
              className="bg-blue-500 hover:bg-blue-600 text-white p-2 rounded-full transition"
              title="Appel vocal"
            >
              <FaPhone size={18} />
            </button>
            <button
              onClick={() => handleStartCall("video")}
              className="bg-green-500 hover:bg-green-600 text-white p-2 rounded-full transition"
              title="Appel vidéo"
            >
              <FaVideo size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-gray-400 text-center mt-8">
            <div className="text-4xl mb-2">💬</div>
            <p>Aucun message pour le moment</p>
            <p className="text-sm">Envoyez le premier message !</p>
          </div>
        )}

        {messages.map((msg, index) => {
          const isMine = isMyMessage(msg);

          return (
            <div
              key={msg._id || index}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div className="max-w-xs lg:max-w-md">
                {!isMine && (
                  <div className="text-xs text-gray-500 mb-1 ml-1">
                    {typeof msg.id_sender === "object"
                      ? `${msg.id_sender.prénom} ${msg.id_sender.nom}`
                      : "Utilisateur"}
                  </div>
                )}

                <div
                  className={`px-4 py-2 rounded-2xl break-words ${
                    isMine
                      ? "bg-blue-500 text-white rounded-br-none"
                      : "bg-gray-300 text-black rounded-bl-none"
                  }`}
                >
                  {renderMessageContent(msg)}

                  <div
                    className={`text-xs mt-1 ${
                      isMine ? "text-blue-100" : "text-gray-600"
                    }`}
                  >
                    {new Date(msg.time).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}

                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {showGroupDetails && selected.type === "groupe" && (
          <GroupDetailsModal
            group={selected}
            onClose={() => setShowGroupDetails(false)}
            auth={auth}
            socket={socket}
            onGroupUpdated={(updatedGroup) => {
              console.log("Groupe mis à jour dans ChatWindow:", updatedGroup);
              // Le parent gérera la mise à jour via les conversations
            }}
          />
        )}

        {/* ✅ TYPING INDICATOR */}
        <TypingIndicator
          typingUsers={typingUsers}
          participants={selected.participants || []}
          currentUserId={auth.user._id}
        />

        <div ref={messagesEndRef} />
      </div>

      {/* Input avec boutons audio et fichier */}
      <form
        onSubmit={handleSend}
        className="p-4 border-t flex space-x-2 items-center bg-white relative"
      >
        {/* Input fichier caché */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          className="hidden"
          accept="*/*"
        />

        {/* Bouton pièce jointe */}
        <button
          type="button"
          onClick={() => setShowFileMenu(!showFileMenu)}
          disabled={uploadingFile}
          className={`p-2 rounded-full transition-colors ${
            uploadingFile
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-gray-500 text-white hover:bg-gray-600"
          }`}
          title="Envoyer un fichier"
        >
          {uploadingFile ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
          ) : (
            <FaPaperclip size={18} />
          )}
        </button>

        {/* Menu fichiers */}
        {showFileMenu && (
          <div className="absolute bottom-16 left-4 bg-white border border-gray-200 rounded-lg shadow-lg p-2 z-10">
            <button
              type="button"
              onClick={handleOpenFileSelector}
              className="flex items-center gap-2 w-full p-2 text-left hover:bg-gray-100 rounded"
            >
              <FaFile size={16} className="text-gray-600" />
              <span className="text-sm">Fichier quelconque</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.accept = "image/*";
                  fileInputRef.current.click();
                  fileInputRef.current.accept = "*/*";
                }
              }}
              className="flex items-center gap-2 w-full p-2 text-left hover:bg-gray-100 rounded"
            >
              <FaImage size={16} className="text-blue-500" />
              <span className="text-sm">Image</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (fileInputRef.current) {
                  fileInputRef.current.accept = "video/*";
                  fileInputRef.current.click();
                  fileInputRef.current.accept = "*/*";
                }
              }}
              className="flex items-center gap-2 w-full p-2 text-left hover:bg-gray-100 rounded"
            >
              <FaVideoIcon size={16} className="text-red-500" />
              <span className="text-sm">Vidéo</span>
            </button>
          </div>
        )}

        {/* Input texte */}
        <input
          type="text"
          placeholder={
            socket?.connected ? "Écrire un message..." : "Connexion perdue..."
          }
          className="flex-1 border border-gray-300 rounded-full px-4 py-2 focus:outline-none focus:border-blue-500 disabled:opacity-50"
          value={text}
          onChange={handleInputChange}
          onBlur={() => {
            if (isTyping && socket?.connected) {
              setIsTyping(false);
              socket.emit("typing:stop", {
                conversationId: selected._id,
                userId: auth.user._id,
              });
            }
          }}
          disabled={!socket?.connected}
        />

        {/* Bouton audio */}
        <button
          type="button"
          onClick={() => setShowAudioRecorder(!showAudioRecorder)}
          className="bg-green-500 text-white p-2 rounded-full hover:bg-green-600 transition-colors disabled:opacity-50"
          title="Enregistrer un message audio"
          disabled={!socket?.connected}
        >
          <FaMicrophone size={18} />
        </button>

        <button
          type="submit"
          disabled={!text.trim() || !socket?.connected}
          className={`bg-blue-500 text-white px-6 py-2 rounded-full hover:bg-blue-600 transition-colors ${
            !text.trim() || !socket?.connected
              ? "opacity-50 cursor-not-allowed"
              : ""
          }`}
        >
          Envoyer
        </button>
      </form>

      {/* Enregistreur audio */}
      {showAudioRecorder && (
        <div className="p-4 border-t bg-white">
          <AudioRecorder
            onSend={handleSendAudio}
            onCancel={() => setShowAudioRecorder(false)}
          />
        </div>
      )}
    </div>
  );
}