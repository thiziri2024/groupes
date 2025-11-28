import React, { useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import SettingsSidebar from './settings_sidebar';
import {
  ProfileSettings,
  AccountSettings,
  SecuritySettings,
  NotificationsSettings,
  AppearanceSettings,
  PrivacySettings,
  LanguageSettings,
  HelpSettings,
  AboutSettings,
  EmailChangeSettings  // <-- ADD THIS IMPORT
} from './settings_components';
import { useAuth } from "../../context/AuthContext";

const Settings = ({ visible, onClose }) => {
  const { auth, logout } = useAuth();
  const [activeOption, setActiveOption] = useState(null);
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  const renderRightContent = () => {
    switch (activeOption) {
      case 'Profil': return <ProfileSettings user={auth.user} />;
      case 'Compte': return <AccountSettings />;
      case 'Sécurité': return <SecuritySettings />;
      case 'Notifications': return <NotificationsSettings />;
      case 'Apparence': return <AppearanceSettings />;
      case 'Confidentialité': return <PrivacySettings />;
      case 'Langue': return <LanguageSettings />;
      case 'Aide': return <HelpSettings />;
      case 'À propos': return <AboutSettings />;
      case 'Email': return <EmailChangeSettings />;
      default:
        return (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <span className="text-blue-500 text-2xl">⚙️</span>
            </div>
            <p className="text-gray-700 font-nunito text-lg">
              Gérez vos paramètres et personnalisez votre expérience.
            </p>
          </div>
        );
    }
  };

  const handleLogout = () => {
    logout();
    onClose();
  };

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-30 flex items-center justify-start z-50">

      <div className="bg-white w-[40%] h-[95%] m-6 flex rounded-lg shadow-xl overflow-hidden relative font-nunito border border-gray-200">

        {/* Sidebar */}
        <SettingsSidebar
          activeOption={activeOption}
          setActiveOption={setActiveOption}
          user={auth.user}
        />

        {/* Right Section */}
        <div className="w-2/3 p-6 overflow-y-auto bg-white">

          {/* Close button */}
          <div className="flex justify-end">
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <FaTimes size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="mt-4">
            {renderRightContent()}
          </div>

          {/* Logout zone */}
          <div className="mt-6 pt-4 border-t border-gray-200">
            <button
              className="w-full text-left px-3 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
              onClick={() => setLogoutConfirm(!logoutConfirm)}
            >
              Déconnexion
            </button>

            {logoutConfirm && (
              <div className="mt-2 bg-gray-100 p-3 rounded shadow text-center space-y-2">

                <p className="text-gray-700">Voulez-vous vraiment vous déconnecter ?</p>

                <div className="flex justify-center space-x-3">
                  <button
                    className="px-4 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                    onClick={handleLogout}
                  >
                    Oui
                  </button>

                  <button
                    className="px-4 py-1 bg-gray-300 rounded hover:bg-gray-400 transition-colors"
                    onClick={() => setLogoutConfirm(false)}
                  >
                    Non
                  </button>
                </div>

              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};

export default Settings;