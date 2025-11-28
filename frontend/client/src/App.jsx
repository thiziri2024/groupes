// frontend/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { AuthSocketProvider } from "./context/AuthSocketContext";
import { CallProvider } from "./context/CallContext";
import CallManager from "./components/Call/CallManager";
import "../src/api/axios";

import Signup from "./pages/formulaires/Signup";
import Login from "./pages/formulaires/Login";
import Forgot from "./pages/formulaires/Forgot";
import ResetPassword from "./pages/formulaires/ResetPassword";
import VerifyOTP from "./pages/formulaires/VerifyOTP";
import Home from "./pages/Acceuil/Home";

// Protected route component
function ProtectedRoute({ children }) {
  const { auth } = useAuth();

  if (auth.loading) {
    return <div>Chargement...</div>;
  }

  return auth.isAuthenticated ? children : <Navigate to="/login" />;
}

// Main routes
function AppRoutes() {
  return (
    <>
      {/* Call Manager - shows call UI when active */}
      <CallManager />
      
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot" element={<Forgot />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify" element={<VerifyOTP />} />

        {/* Protected route */}
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AuthSocketProvider>
          <CallProvider>
            <AppRoutes />
          </CallProvider>
        </AuthSocketProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}