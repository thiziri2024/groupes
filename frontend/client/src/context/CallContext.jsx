// frontend/src/context/CallContext.jsx
import { createContext, useContext, useState, useEffect, useRef } from "react";
import { useSocket } from "./AuthSocketContext";
import { useAuth } from "./AuthContext";

const CallContext = createContext();

export const CallProvider = ({ children }) => {
  const { socket } = useSocket();
  const { auth } = useAuth();
  
  const [callState, setCallState] = useState({
    isInCall: false,
    isIncoming: false,
    callType: null,
    callId: null,
    otherUser: null,
    conversationId: null,
    userOffline: false, // NEW: Track if user is offline
  });

  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const peerConnectionRef = useRef(null);
  const durationIntervalRef = useRef(null);
  const otherUserIdRef = useRef(null);
  const pendingIceCandidates = useRef([]);

  // Configuration STUN/TURN servers
  const iceServers = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  };

  // ==================== INITIALIZE PEER CONNECTION ====================
  const createPeerConnection = (otherUserId) => {
    console.log("🔧 Création PeerConnection pour:", otherUserId);
    const pc = new RTCPeerConnection(iceServers);

    pc.onicecandidate = (event) => {
      if (event.candidate && socket && otherUserId) {
        console.log("🧊 Envoi ICE candidate vers:", otherUserId);
        socket.emit("call:ice", {
          to: otherUserId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      console.log("📹 Stream distant reçu");
      setRemoteStream(event.streams[0]);
    };

    pc.onconnectionstatechange = () => {
      console.log("🔗 État connexion:", pc.connectionState);
      if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        console.log("❌ Connexion échouée ou déconnectée");
        endCall();
      } else if (pc.connectionState === "connected") {
        console.log("✅ Connexion établie avec succès!");
      }
    };

    pc.oniceconnectionstatechange = () => {
      console.log("🧊 État ICE:", pc.iceConnectionState);
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  // ==================== START CALL (CALLER) ====================
  const startCall = async (otherUser, conversationId, callType = "video") => {
    try {
      console.log("📞 Démarrage appel:", { otherUser, conversationId, callType });

      // Store other user ID FIRST
      otherUserIdRef.current = otherUser._id;
      console.log("✅ otherUserIdRef défini:", otherUserIdRef.current);

      // Get user media
      const constraints = {
        audio: true,
        video: callType === "video",
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log("✅ Stream local obtenu");
      setLocalStream(stream);

      // Create peer connection with user ID
      const pc = createPeerConnection(otherUser._id);
      stream.getTracks().forEach((track) => {
        console.log("➕ Ajout track:", track.kind);
        pc.addTrack(track, stream);
      });

      // Create offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      console.log("✅ Offre créée");

      // Update state
      setCallState({
        isInCall: true,
        isIncoming: false,
        callType,
        callId: null,
        otherUser,
        conversationId,
        userOffline: false, // Reset offline status
      });

      // Send offer via socket
      socket.emit("call:offer", {
        from: auth.user._id,
        to: otherUser._id,
        offer,
        typeCall: callType,
        conversationId,
      });

      console.log("✅ Offre envoyée");
    } catch (error) {
      console.error("❌ Erreur démarrage appel:", error);
      alert("Impossible d'accéder à la caméra/micro: " + error.message);
      otherUserIdRef.current = null;
      cleanupCall();
    }
  };

  // ==================== ANSWER CALL (RECEIVER) ====================
  const answerCall = async () => {
    try {
      console.log("✅ Réponse à l'appel");

      // Store other user ID
      otherUserIdRef.current = callState.otherUser._id;
      console.log("✅ otherUserIdRef défini:", otherUserIdRef.current);

      const constraints = {
        audio: true,
        video: callState.callType === "video",
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log("✅ Stream local obtenu");
      setLocalStream(stream);

      // Create peer connection with user ID
      const pc = createPeerConnection(callState.otherUser._id);
      stream.getTracks().forEach((track) => {
        console.log("➕ Ajout track:", track.kind);
        pc.addTrack(track, stream);
      });

      // Set remote description from offer
      const offer = callState.offer;
      console.log("🔧 Configuration remote description");
      await pc.setRemoteDescription(new RTCSessionDescription(offer));

      // Process pending ICE candidates
      if (pendingIceCandidates.current.length > 0) {
        console.log("🧊 Traitement de", pendingIceCandidates.current.length, "ICE candidates en attente");
        for (const candidate of pendingIceCandidates.current) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
            console.log("✅ ICE candidate ajouté");
          } catch (err) {
            console.error("❌ Erreur ajout ICE candidate:", err);
          }
        }
        pendingIceCandidates.current = [];
      }

      // Create answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      console.log("✅ Réponse créée");

      // Send answer
      socket.emit("call:answer", {
        to: callState.otherUser._id,
        answer,
        callId: callState.callId,
      });

      // Update state
      setCallState((prev) => ({
        ...prev,
        isIncoming: false,
        isInCall: true,
        userOffline: false,
      }));

      // Start duration counter
      startDurationCounter();

      console.log("✅ Réponse envoyée");
    } catch (error) {
      console.error("❌ Erreur réponse appel:", error);
      alert("Impossible d'accéder à la caméra/micro: " + error.message);
      otherUserIdRef.current = null;
      cleanupCall();
    }
  };

  // ==================== REJECT CALL ====================
  const rejectCall = () => {
    console.log("❌ Appel refusé");
    
    if (socket && callState.callId) {
      socket.emit("call:reject", {
        callId: callState.callId,
        rejectedBy: auth.user._id,
      });
    }

    cleanupCall();
  };

  // ==================== END CALL ====================
  const endCall = () => {
    console.log("📴 Fin de l'appel");

    if (socket && callState.callId) {
      socket.emit("call:end", {
        callId: callState.callId,
        endedBy: auth.user._id,
      });
    }

    cleanupCall();
  };

  // ==================== CLOSE OFFLINE MODAL ====================
  const closeOfflineModal = () => {
    console.log("🔄 Fermeture modal hors ligne");
    
    // Just clean up without sending any call:end event
    cleanupCallWithoutEndEvent();
  };

  // ==================== CLEANUP WITHOUT END EVENT ====================
  const cleanupCallWithoutEndEvent = () => {
    console.log("🧹 Nettoyage sans événement de fin");

    // Stop all local stream tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        track.stop();
        console.log("🛑 Local track arrêté:", track.kind);
      });
    }

    // Stop all remote stream tracks
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => {
        track.stop();
        console.log("🛑 Remote track arrêté:", track.kind);
      });
    }

    // Stop tracks from peer connection senders (important for callee)
    if (peerConnectionRef.current) {
      const senders = peerConnectionRef.current.getSenders();
      senders.forEach((sender) => {
        if (sender.track) {
          sender.track.stop();
          console.log("🛑 Sender track arrêté:", sender.track.kind);
        }
      });

      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
      console.log("🔌 PeerConnection fermé");
    }

    // Stop duration counter
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    // Reset refs
    otherUserIdRef.current = null;
    pendingIceCandidates.current = [];

    // Reset state
    setLocalStream(null);
    setRemoteStream(null);
    setCallState({
      isInCall: false,
      isIncoming: false,
      callType: null,
      callId: null,
      otherUser: null,
      conversationId: null,
      userOffline: false,
    });
    setCallDuration(0);
    setIsAudioMuted(false);
    setIsVideoMuted(false);

    console.log("✅ Nettoyage terminé");
  };

  // ==================== CLEANUP ====================
  const cleanupCall = () => {
    console.log("🧹 Nettoyage de l'appel");

    // Stop all local stream tracks
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        track.stop();
        console.log("🛑 Local track arrêté:", track.kind);
      });
    }

    // Stop all remote stream tracks
    if (remoteStream) {
      remoteStream.getTracks().forEach((track) => {
        track.stop();
        console.log("🛑 Remote track arrêté:", track.kind);
      });
    }

    // Stop tracks from peer connection senders (important for callee)
    if (peerConnectionRef.current) {
      const senders = peerConnectionRef.current.getSenders();
      senders.forEach((sender) => {
        if (sender.track) {
          sender.track.stop();
          console.log("🛑 Sender track arrêté:", sender.track.kind);
        }
      });

      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
      console.log("🔌 PeerConnection fermé");
    }

    // Stop duration counter
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
      durationIntervalRef.current = null;
    }

    // Reset refs
    otherUserIdRef.current = null;
    pendingIceCandidates.current = [];

    // Reset state
    setLocalStream(null);
    setRemoteStream(null);
    setCallState({
      isInCall: false,
      isIncoming: false,
      callType: null,
      callId: null,
      otherUser: null,
      conversationId: null,
      userOffline: false,
    });
    setCallDuration(0);
    setIsAudioMuted(false);
    setIsVideoMuted(false);

    console.log("✅ Nettoyage terminé");
  };

  // ==================== TOGGLE AUDIO ====================
  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioMuted(!audioTrack.enabled);
        console.log("🎤 Audio:", audioTrack.enabled ? "activé" : "désactivé");
      }
    }
  };

  // ==================== TOGGLE VIDEO ====================
  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoMuted(!videoTrack.enabled);
        console.log("📹 Vidéo:", videoTrack.enabled ? "activée" : "désactivée");
      }
    }
  };

  // ==================== DURATION COUNTER ====================
  const startDurationCounter = () => {
    console.log("⏱️ Démarrage chronomètre");
    durationIntervalRef.current = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
  };

  // ==================== SOCKET LISTENERS ====================
  useEffect(() => {
    if (!socket) return;

    // Incoming call
    socket.on("call:incoming", async ({ from, offer, callId, typeCall, fromName }) => {
      console.log("📞 Appel entrant de:", from, "Type:", typeCall);

      otherUserIdRef.current = from;

      setCallState({
        isInCall: false,
        isIncoming: true,
        callType: typeCall,
        callId,
        otherUser: { _id: from, nom: fromName },
        conversationId: null,
        offer,
        userOffline: false,
      });
    });

    // Call created (for caller)
    socket.on("call:created", ({ callId }) => {
      console.log("✅ Call créé avec ID:", callId);
      setCallState((prev) => ({ ...prev, callId }));
    });

    // Call answered
    socket.on("call:answered", async ({ answer }) => {
      console.log("✅ Appel accepté");
      
      if (peerConnectionRef.current) {
        console.log("🔧 Configuration remote description avec réponse");
        await peerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(answer)
        );

        // Process pending ICE candidates
        if (pendingIceCandidates.current.length > 0) {
          console.log("🧊 Traitement de", pendingIceCandidates.current.length, "ICE candidates en attente");
          for (const candidate of pendingIceCandidates.current) {
            try {
              await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
              console.log("✅ ICE candidate ajouté");
            } catch (err) {
              console.error("❌ Erreur ajout ICE candidate:", err);
            }
          }
          pendingIceCandidates.current = [];
        }
      }

      startDurationCounter();
    });

    // ICE candidate
    socket.on("call:ice", async ({ candidate }) => {
      console.log("🧊 ICE candidate reçu");
      
      if (peerConnectionRef.current && candidate) {
        if (peerConnectionRef.current.remoteDescription) {
          try {
            await peerConnectionRef.current.addIceCandidate(
              new RTCIceCandidate(candidate)
            );
            console.log("✅ ICE candidate ajouté immédiatement");
          } catch (error) {
            console.error("❌ Erreur ICE candidate:", error);
          }
        } else {
          console.log("⏳ ICE candidate mis en attente (pas de remote description)");
          pendingIceCandidates.current.push(candidate);
        }
      }
    });

    // Call rejected
    socket.on("call:rejected", () => {
      console.log("❌ Appel rejeté");
      alert("L'appel a été refusé");
      cleanupCall();
    });

    // Call ended
    socket.on("call:ended", () => {
      console.log("📴 Appel terminé par l'autre utilisateur");
      cleanupCall();
    });

    // NEW: User offline notification
    socket.on("call:user_offline", ({ callId, userId, callType }) => {
      console.log("❌ Utilisateur hors ligne:", userId, "Type d'appel:", callType);
      
      // Update state to show user is offline
      setCallState((prev) => ({
        ...prev,
        userOffline: true,
        callType: callType || prev.callType, // Use the call type from backend if available
      }));

      // REMOVED: Auto-close timeout - modal stays until user clicks "Fermer"
    });

    return () => {
      socket.off("call:incoming");
      socket.off("call:created");
      socket.off("call:answered");
      socket.off("call:ice");
      socket.off("call:rejected");
      socket.off("call:ended");
      socket.off("call:user_offline");
    };
  }, [socket, auth]);

  const value = {
    callState,
    localStream,
    remoteStream,
    isAudioMuted,
    isVideoMuted,
    callDuration,
    startCall,
    answerCall,
    rejectCall,
    endCall,
    toggleAudio,
    toggleVideo,
    closeOfflineModal, // NEW: Add this function to the context
  };

  return <CallContext.Provider value={value}>{children}</CallContext.Provider>;
};

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error("useCall must be used within CallProvider");
  }
  return context;
};