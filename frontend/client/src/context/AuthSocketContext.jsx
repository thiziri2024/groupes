// frontend/src/context/AuthSocketContext.jsx
import { createContext, useContext, useEffect, useState } from "react";
import io from "socket.io-client";
import { useAuth } from "./AuthContext";

const AuthSocketContext = createContext();

export const AuthSocketProvider = ({ children }) => {
  const { auth, logout } = useAuth();
  const [socket, setSocket] = useState(null);

  // 📡 Connexion Socket
  useEffect(() => {
    console.log(
      "🚀 Tentative de connexion socket...",
      JSON.stringify(
        {
          isAuthenticated: auth?.isAuthenticated,
          hasToken: !!auth?.token,
          tokenLength: auth?.token?.length,
          hasUserId: !!auth?.user?._id,
          userId: auth?.user?._id,
          user: auth?.user,
          loading: auth?.loading,
        },
        null,
        2
      )
    );

    // ✅ VÉRIFICATION DÉTAILLÉE DES CONDITIONS
    const isAuthenticated = auth?.isAuthenticated === true;
    const hasToken = !!auth?.token;
    const hasUserId = !!auth?.user?._id;

    console.log(
      "🔍 Conditions détaillées:",
      JSON.stringify(
        {
          isAuthenticated,
          hasToken,
          hasUserId,
          allConditions: isAuthenticated && hasToken && hasUserId,
          userId: auth?.user?._id,
          tokenPresent: auth?.token
            ? `OUI (${auth.token.length} chars)`
            : "NON",
        },
        null,
        2
      )
    );

    if (isAuthenticated && hasToken && hasUserId) {
      console.log(
        "✅✅✅ TOUTES les conditions sont REMPLIES pour connexion socket"
      );
      console.log(
        "🔗 Connexion à:",
        import.meta.env.VITE_SOCKET_URL || "http://localhost:5000"
      );

      const s = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
        auth: {
          token: auth.token,
        },
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 10000,
      });

      // Événements de debug
      s.on("connect", () => {
        console.log("✅✅✅ Socket CONNECTÉ avec ID:", s.id);
        console.log("📱 Envoi user:online pour:", auth.user._id);
        s.emit("user:online", auth.user._id);
      });

      s.on("connect_error", (error) => {
        console.error("❌ Erreur connexion socket:", error.message);
        console.error("📋 Détails erreur:", error);
      });

      s.on("disconnect", (reason) => {
        console.log("🔌 Socket déconnecté:", reason);
      });

      s.on("error", (error) => {
        console.error("❌ Erreur socket:", error);
      });

      // Événements de réussite
      s.on("message:receive", (data) => {
        console.log("📨 Message reçu via socket:", data);
      });

      s.on("invitationAccepted", (data) => {
        console.log("🤝 Invitation acceptée via socket:", data);
      });

      // Handle user status updates
      s.on("user:status", (data) => {
        console.log("📱 Statut utilisateur mis à jour:", data);
      });

      setSocket(s);

      return () => {
        console.log("🛑 Nettoyage du socket...");
        if (s.connected) {
          s.emit("user:logout", auth.user._id);
        }
        s.disconnect();
      };
    } else {
      console.log(
        "⏸️⏸️⏸ Conditions NON remplies pour socket:",
        JSON.stringify(
          {
            isAuthenticated,
            hasToken,
            hasUserId,
            reason: !isAuthenticated
              ? "isAuthenticated est false"
              : !hasToken
              ? "Token manquant"
              : !hasUserId
              ? "User ID manquant"
              : "Raison inconnue",
            details: {
              isAuthenticatedValue: auth?.isAuthenticated,
              tokenValue: auth?.token ? "PRÉSENT" : "ABSENT",
              userIdValue: auth?.user?._id,
            },
          },
          null,
          2
        )
      );
      setSocket(null);
    }
  }, [auth?.isAuthenticated, auth?.token, auth?.user?._id]);

  // Debug quand le socket change
  useEffect(() => {
    console.log("🔌 État socket mis à jour:", {
      socketPresent: !!socket,
      socketConnected: socket?.connected,
      socketId: socket?.id,
    });
  }, [socket]);

  return (
    <AuthSocketContext.Provider value={{ socket }}>
      {children}
    </AuthSocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(AuthSocketContext);
  if (!context) {
    throw new Error("useSocket doit être utilisé dans AuthSocketProvider");
  }
  return context;
};