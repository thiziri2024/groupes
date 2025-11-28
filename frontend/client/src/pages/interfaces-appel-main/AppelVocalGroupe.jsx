import { useState, useEffect } from "react";
import {
  FaTimes,
  FaUserPlus,
  FaVolumeUp,
  FaVolumeMute,
  FaMicrophone,
  FaMicrophoneSlash,
  FaVideo,
  FaVideoSlash,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import avatar from "../../assets/avatar.png";

function AppelVocalGroupe() {
  const navigate = useNavigate();

  // Membres du groupe
  //mais il va etre changer prsq on va recuperer dans la base de données
  const [membres, setMembres] = useState([
    { id: 1, nom: "Iradh Khennach", avatar, accepte: true },
    { id: 2, nom: "Lilia Boussad", avatar, accepte: true },
    { id: 3, nom: "X", avatar, accepte: false },
    { id: 4, nom: "Y", avatar, accepte: false },
  ]);

  // Temps d’appel
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const secs = time % 60;
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(
      2,
      "0"
    )}`;
  };

  // États des boutons
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false); // sera désactivée par défaut car vocal
  const [volumeOn, setVolumeOn] = useState(true);

  // Fonctions de toggle
  const toggleMic = () => setMicOn(!micOn);
  const toggleCamera = () => setCameraOn(!cameraOn);
  const toggleVolume = () => setVolumeOn(!volumeOn);

  // Raccrocher
  const handleRefuser = () => navigate("/appelTermine");

  // Ajouter membre (placeholder)
  const handleAjouterMembre = () =>
    alert("Fonction à venir : ajouter un membre!");

  return (
    <div className="w-screen h-screen bg-[#FFD2B5] flex flex-col items-center justify-center text-white overflow-hidden relative">
      {/* Titre + Temps */}
      <h1 className="text-2xl font-semibold mb-2 tracking-wide text-black">
        Appel vocal de groupe
      </h1>
      <p className="text-lg mb-8 text-gray-800">{formatTime(seconds)}</p>

      {/* Avatars */}
      {/* va afficher uniquement les membres acceptés*/}
      <div className="grid grid-cols-2 gap-8 mb-10">
        {/*grid-cols-2 :2colonnes pour les avatars  parceque ona que 2 personne qui sont acceptés mais logiquement va changer le nombres de colonne selon le nombre des participant*/}
        {membres
          .filter((m) => m.accepte)
          .map((membre) => (
            <div key={membre.id} className="flex flex-col items-center">
              <img
                src={membre.avatar}
                alt={membre.nom}
                className="w-24 h-24 rounded-full border-4 border-white shadow-lg object-cover"
              />
              <p className="mt-3 text-black font-medium">{membre.nom}</p>
            </div>
          ))}
      </div>

      {/* Liste des gens en attente */}
      {membres.some((m) => !m.accepte) && (
        <p className="text-sm text-gray-700 mb-6 ">
          En attente de réponse de :{" "}
          {membres
            .filter((m) => !m.accepte)
            .map((m) => m.nom)
            .join(", ")}
        </p>
      )}

      {/* BOUTONS */}
      <div className="flex items-center justify-center gap-6 w-full max-w-lg relative mt-40">
        <div className="flex gap-4">
          {/* Ajouter membre */}
          <button
            onClick={handleAjouterMembre}
            className="bg-[#FFB999] hover:bg-[#FF926B] p-4 rounded-full shadow-md transition"
          >
            <FaUserPlus size={22} className="text-white" />
          </button>

          {/* Volume */}
          <button
            onClick={() => setVolumeOn(!volumeOn)}
            className="bg-[#FFB999] hover:bg-[#FF926B] p-4 rounded-full shadow-md transition"
          >
            {volumeOn ? (
              <FaVolumeUp size={22} className="text-white" />
            ) : (
              <FaVolumeMute size={22} className="text-white" />
            )}
          </button>

          {/* Caméra */}
          <button
            onClick={toggleCamera}
            className="bg-[#FFB999] hover:bg-[#FF926B] p-4 rounded-full shadow-md transition"
          >
            {cameraOn ? (
              <FaVideo size={22} className="text-white" />
            ) : (
              <FaVideoSlash size={22} className="text-white" />
            )}
          </button>

          {/* Micro */}
          <button
            onClick={toggleMic}
            className="bg-[#FFB999] hover:bg-[#FF926B] p-4 rounded-full shadow-md transition"
          >
            {micOn ? (
              <FaMicrophone size={22} className="text-white" />
            ) : (
              <FaMicrophoneSlash size={22} className="text-white" />
            )}
          </button>
        </div>

        {/* Bouton raccrocher */}
        <button
          onClick={handleRefuser}
          className="bg-red-500 hover:bg-red-600 p-4 rounded-full shadow-md transition absolute right-0 flex items-center justify-center"
        >
          <FaTimes size={22} className="text-white" />
        </button>
      </div>
    </div>
  );
}

export default AppelVocalGroupe;
