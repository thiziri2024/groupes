//menu.jsx
import React, { useState } from "react";
import {
  FiMessageSquare,
  FiUsers,
  FiBell,
  FiHelpCircle,
  FiSettings,
  FiUser,
} from "react-icons/fi";
import { LuMessageSquare } from "react-icons/lu";
import { FaUsers } from "react-icons/fa"; // IMPORT MANQUANT - AJOUTEZ CETTE LIGNE
import Settings from "../Settings/settings";

export default function Menu({ active, setActive }) {
  const [showSettings, setShowSettings] = useState(false);

  const iconsTop = [
    { id: "discussion", icon: <FiMessageSquare size={22} />, label: "Discussions" },
    { id: "groups", icon: <FaUsers size={22} />, label: "Groupes" }, //  Groupes
    { id: "contacts", icon: <FiUsers size={22} />, label: "Contacts" },
    { id: "invitations", icon: <LuMessageSquare size={22} />, label: "Invitations" },
    { id: "notifications", icon: <FiBell size={22} />, label: "Notifications" },
  ];

  const iconsBottom = [
    { id: "help", icon: <FiHelpCircle size={22} /> },
    { id: "settings", icon: <FiSettings size={22} /> },
    { id: "profile", icon: <FiUser size={24} /> },
  ];

  return (
    <div className="w-20 h-full flex flex-col justify-between bg-white shadow-lg ">

      <div className="flex flex-col items-center mt-6">
        {iconsTop.map(btn => (
          <button
            key={btn.id}
            onClick={() => setActive(btn.id)}
            className={`w-12 h-12 flex items-center justify-center rounded-xl my-2 transition
              ${active === btn.id ? "bg-[#ffb3a5] text-white" : "text-gray-500 hover:bg-gray-200"}`}
          >
            {btn.icon}
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center mb-6">
        {iconsBottom.map(btn => (
          <button
            key={btn.id}
            onClick={() => {
              setActive(btn.id);
              if (btn.id === "settings") setShowSettings(true);
            }}
            className={`w-12 h-12 flex items-center justify-center rounded-xl my-2 transition
              ${active === btn.id ? "bg-[#ffb3a5] text-white" : "text-gray-500 hover:bg-gray-200"}`}
          >
            {btn.icon}
          </button>
        ))}
      </div>

      {showSettings && (
        <Settings
          visible={showSettings}
          onClose={() => setShowSettings(false)}
          user={{ nom: "John", prénom: "Doe" }}
        />
      )}
    </div>
  );
}
