import { useEffect, useRef, useState } from "react";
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

function AppelVideoGroupe() {
  const navigate = useNavigate();
  const localVideoRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [volumeOn, setVolumeOn] = useState(true);
  const [seconds, setSeconds] = useState(0);

  // Membres groupe
  const membresInitiaux = [
    { id: 1, nom: "Iradh Khennach", avatar: avatar, accepte: true },
    { id: 2, nom: "Lilia Boussad", avatar: avatar, accepte: true },
    { id: 3, nom: "Y", avatar: avatar, accepte: false },
    { id: 4, nom: "X", avatar: avatar, accepte: false },
  ];
  const [membres] = useState(membresInitiaux);

  // Chronomètre
  useEffect(() => {
    const timer = setInterval(() => setSeconds((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (time) => {
    const min = Math.floor(time / 60);
    const sec = time % 60;
    return `${min.toString().padStart(2, "0")}:${sec
      .toString()
      .padStart(2, "0")}`;
  };

  // Démarrer caméra + micro
  useEffect(() => {
    async function startCamera() {
      try {
        const mediaStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = mediaStream;
        }
        setStream(mediaStream);
      } catch (error) {
        console.error("Erreur d’accès à la caméra :", error);
      }
    }
    startCamera();

    return () => {
      if (stream) stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  // Toggle micro
  const toggleMic = () => {
    if (!stream) return;
    stream.getAudioTracks()[0].enabled = !micOn;
    setMicOn(!micOn);
  };

  // Toggle caméra
  const toggleCamera = () => {
    if (!stream) return;
    stream.getVideoTracks()[0].enabled = !cameraOn;
    setCameraOn(!cameraOn);
  };

  // Toggle volume (icône uniquement)
  const toggleVolume = () => setVolumeOn(!volumeOn);

  // Raccrocher
  const handleRefuser = () => navigate("/appelTermine");

  return (
    <div className="w-screen h-screen bg-[#FFD2B5] flex flex-col items-center justify-center overflow-hidden relative">
      {/* Titre + durée */}
      <h1 className="text-2xl font-semibold mb-2 tracking-wide text-black">
        Appel vidéo de groupe
      </h1>
      <p className="text-lg mb-8 text-gray-800">{formatTime(seconds)}</p>

      {/* Caméras des membres */}
      <div className="grid grid-cols-2 gap-6 mb-10">
        {membres
          .filter((m) => m.accepte)
          .map((membre) => (
            <div
              key={membre.id}
              className="relative flex flex-col items-center"
            >
              <div className="w-48 h-32 rounded-2xl border-2 border-white shadow-lg overflow-hidden bg-gray-300">
                <img
                  src={membre.avatar}
                  alt={membre.nom}
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-2 text-black font-medium">{membre.nom}</p>
            </div>
          ))}
      </div>

      {/* En attente */}
      {membres.some((m) => !m.accepte) && (
        <p className="text-sm text-gray-700 mb-6">
          En attente de :{" "}
          {membres
            .filter((m) => !m.accepte)
            .map((m) => m.nom)
            .join(", ")}
        </p>
      )}

      {/* --- Boutons --- */}
      <div className="flex items-center justify-center gap-6 w-full max-w-lg absolute bottom-4">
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

      {/* Ta vidéo */}
      <div className="absolute bottom-4 right-4 w-56 h-36 rounded-2xl border-2 border-white shadow-lg overflow-hidden bg-gray-300">
        <video
          ref={localVideoRef}
          autoPlay
          muted
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}

export default AppelVideoGroupe;
