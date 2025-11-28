import { useState } from "react";
import {
  FaVolumeUp,
  FaVolumeMute,
  FaVideo,
  FaVideoSlash,
  FaMicrophone,
  FaMicrophoneSlash,
  FaTimes,
  FaUserPlus,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";

function AppelVocal() {
  const navigate = useNavigate();

  const handleRefuser = () => {
    navigate("/appelTermine");
  };

  // États
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [volumeOn, setVolumeOn] = useState(true);

  const toggleMic = () => setMicOn(!micOn);
  const toggleCamera = () => setCameraOn(!cameraOn);
  const toggleVolume = () => setVolumeOn(!volumeOn);

  return (
    <div className="w-screen h-screen bg-[#FFD2B5] flex flex-col items-center justify-center text-white overflow-hidden">
      {/* Titre */}
      <h1 className="text-2xl font-semibold mb-10 tracking-wide text-black">
        Iradh Khennach
      </h1>

      {/* Avatar */}
      <img
        src={avatar}
        alt="avatar"
        className="w-32 h-32 rounded-full border-4 border-white mb-6 shadow-lg object-cover"
      />

      {/* Texte d'appel */}
      <p className="text-lg mb-8 text-black">Appel en cours...</p>

      {/* Boutons */}
      <div className="flex items-center justify-center gap-6 w-full max-w-lg relative mt-40">
        <div className="flex gap-4">
          {/* Ajouter membre */}
          <button className="bg-[#FFB999] hover:bg-[#FF926B] p-4 rounded-full shadow-md transition">
            <FaUserPlus size={22} className="text-white" />
          </button>

          {/* Volume */}
          <button
            onClick={toggleVolume}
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

        {/* Raccrocher */}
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

export default AppelVocal;
