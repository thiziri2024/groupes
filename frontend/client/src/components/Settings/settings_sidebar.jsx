import React from 'react';

const options = [
  'Profil', 'Compte', 'Email', 'Sécurité', 'Notifications', // Added 'Email'
  'Apparence', 'Confidentialité', 'Langue', 'Aide', 'À propos'
];

const SettingsSidebar = ({ activeOption, setActiveOption, user }) => {
  return (
    <div className="w-1/3 border-r border-gray-300 bg-white p-4 font-nunito flex flex-col justify-between">
      {/* Liste des options */}
      <div className="space-y-1">
        {options.map(option => (
          <button
            key={option}
            className={`w-full text-left px-3 py-2 rounded-md hover:bg-gray-100 transition-all ${
              activeOption === option
                ? 'bg-gray-200 font-bold text-blue-600'
                : 'text-gray-700'
            }`}
            onClick={() => setActiveOption(option)}
          >
            {option}
          </button>
        ))}
      </div>

      {/* Profil utilisateur */}
      {user && (
        <div className="mt-4 p-3 bg-gray-100 border border-gray-300 rounded-md flex items-center space-x-3">
          <div className="w-10 h-10 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold">
            {user.prénom?.charAt(0) || user.nom?.charAt(0) || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-gray-900 truncate">
              {user.prénom} {user.nom}
            </p>
            <p className="text-sm text-gray-600 truncate">
              {user.email}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsSidebar;