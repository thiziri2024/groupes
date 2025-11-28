// frontend/src/components/Call/AppelEntrant.jsx
import { FaPhoneAlt, FaTimes, FaVideo } from "react-icons/fa";
import { useCall } from "../../context/CallContext";
import avatar from "../../assets/avatar.png";

export default function AppelEntrant() {
  const { callState, answerCall, rejectCall } = useCall();

  const handleRepondre = () => {
    answerCall();
  };

  const handleRefuser = () => {
    rejectCall();
  };

  return (
    <div className="fixed inset-0 z-50 w-screen h-screen bg-[#FFD2B5] flex flex-col items-center justify-center p-4 text-white">
      {/* Avatar */}
      <img
        src={avatar}
        alt="avatar"
        className="w-32 h-32 rounded-full border-4 border-white mb-6 shadow-lg object-cover"
      />

      {/* Caller name */}
      <h1 className="text-3xl font-semibold mb-4 text-black">
        {callState.otherUser?.nom || "Utilisateur"}
      </h1>

      {/* Call type */}
      <p className="text-xl mb-8 text-gray-800">
        {callState.callType === "video" ? "📹 Appel vidéo entrant..." : "📞 Appel vocal entrant..."}
      </p>

      {/* Action buttons */}
      <div className="flex items-center justify-center gap-16 w-full max-w-xs mt-20">
        {/* Accept button */}
        <button
          onClick={handleRepondre}
          className="bg-green-500 hover:bg-green-600 p-6 rounded-full shadow-lg transition transform hover:scale-105"
        >
          {callState.callType === "video" ? (
            <FaVideo size={28} className="text-white" />
          ) : (
            <FaPhoneAlt size={28} className="text-white" />
          )}
        </button>

        {/* Reject button */}
        <button
          onClick={handleRefuser}
          className="bg-red-500 hover:bg-red-600 p-6 rounded-full shadow-lg transition transform hover:scale-105"
        >
          <FaTimes size={28} className="text-white" />
        </button>
      </div>
    </div>
  );
}