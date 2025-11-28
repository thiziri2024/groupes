// frontend/src/context/AuthContext.jsx - Only updated logout function
import { createContext, useContext, useEffect, useState } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState({
    user: null,
    token: null,
    isAuthenticated: false,
    loading: true,
  });

  // Charger le token depuis localStorage au démarrage
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = JSON.parse(localStorage.getItem("user") || "null");

    console.log(
      "🔍 Chargement initial auth:",
      JSON.stringify(
        {
          token: token ? `PRÉSENT (${token.length} chars)` : "ABSENT",
          user: user ? "PRÉSENT" : "ABSENT",
          userHasId: !!user?._id,
          userHasIdField: !!user?.id,
          userDetails: user,
        },
        null,
        2
      )
    );

    if (token && user) {
      // ✅ NORMALISATION aussi au chargement initial
      const normalizedUser = {
        ...user,
        _id: user._id || user.id,
        id: user._id || user.id,
      };

      console.log(
        "✅ Auth initiale: UTILISATEUR CONNECTÉ (normalisé)",
        JSON.stringify(
          {
            userId: normalizedUser._id,
            userStructure: normalizedUser,
          },
          null,
          2
        )
      );

      setAuth({
        user: normalizedUser, // ✅ Utiliser les données normalisées
        token,
        isAuthenticated: true,
        loading: false,
      });
      axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    } else {
      console.log("❌ Auth initiale: UTILISATEUR NON CONNECTÉ");
      setAuth({
        user: null,
        token: null,
        isAuthenticated: false,
        loading: false,
      });
    }
  }, []);

  // Fonction de login
  const login = (userData, token) => {
    console.log(
      "🔐 Login - Stockage token:",
      JSON.stringify(
        {
          tokenLength: token?.length,
          userData: userData,
          userHasId: !!userData?._id,
          userHasIdField: !!userData?.id,
          token: token ? `PRÉSENT (${token.length} chars)` : "ABSENT",
        },
        null,
        2
      )
    );

    // ✅ NORMALISATION: Si userData a "id" mais pas "_id", on les rend identiques
    const normalizedUserData = {
      ...userData,
      _id: userData._id || userData.id, // Utilise _id si présent, sinon id
      id: userData._id || userData.id, // S'assure que les deux sont les mêmes
    };

    console.log(
      "🔄 UserData normalisé:",
      JSON.stringify(
        {
          avant: { id: userData?.id, _id: userData?._id },
          apres: { id: normalizedUserData.id, _id: normalizedUserData._id },
        },
        null,
        2
      )
    );

    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(normalizedUserData));
    axios.defaults.headers.common["Authorization"] = `Bearer ${token}`;

    setAuth({
      user: normalizedUserData, // ✅ Utiliser les données normalisées
      token,
      isAuthenticated: true,
      loading: false,
    });

    console.log(
      "✅ Auth après login - NORMALISÉ:",
      JSON.stringify(
        {
          isAuthenticated: true,
          hasUser: !!normalizedUserData,
          hasToken: !!token,
          userId: normalizedUserData._id,
          userStructure: normalizedUserData,
        },
        null,
        2
      )
    );
  };

  // Fonction de logout AMÉLIORÉE
  const logout = () => {
    console.log("🔐 Logout - Nettoyage complet");
    
    // Notify server about logout (if socket is available, it will handle this)
    // The socket cleanup happens in AuthSocketContext
    
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    delete axios.defaults.headers.common["Authorization"];

    setAuth({
      user: null,
      token: null,
      isAuthenticated: false,
      loading: false,
    });
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth doit être utilisé dans AuthProvider");
  }
  return context;
};