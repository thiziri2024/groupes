// frontend/src/components/Call/AppelEnCours.jsx
import { useEffect, useRef, useState } from "react";
import {
  FaTimes,
  FaVideo,
  FaVideoSlash,
  FaMicrophone,
  FaMicrophoneSlash,
  FaExclamationTriangle,
} from "react-icons/fa";
import { useCall } from "../../context/CallContext";
import avatar from "../../assets/avatar.png";

export default function AppelEnCours() {
  const {
    callState,
    localStream,
    remoteStream,
    isAudioMuted,
    isVideoMuted,
    callDuration,
    endCall,
    toggleAudio,
    toggleVideo,
    closeOfflineModal, // NEW: Use the new function
  } = useCall();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);
  
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevels, setAudioLevels] = useState([0, 0, 0, 0, 0]);

  // Format duration as MM:SS
  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const secs = time % 60;
    return `${minutes.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  // Set local video stream
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
      console.log("📹 Local video stream set");
    }
  }, [localStream]);

  // Set remote video stream (for video calls)
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream && callState.callType === "video") {
      remoteVideoRef.current.srcObject = remoteStream;
      console.log("📹 Remote video stream set");
    }
  }, [remoteStream, callState.callType]);

  // Set remote audio stream (CRITICAL for audio calls)
  useEffect(() => {
    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
      console.log("🔊 Remote audio stream set - YOU SHOULD HEAR AUDIO NOW!");
    }
  }, [remoteStream]);

  // ✅ AUDIO LEVEL DETECTION - Detects when person is speaking
  useEffect(() => {
    if (!remoteStream || callState.callType !== "audio") {
      return;
    }

    try {
      // Create audio context and analyser
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(remoteStream);
      
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      // Analyze audio levels continuously
      const detectAudio = () => {
        analyser.getByteFrequencyData(dataArray);
        
        // Calculate average volume
        const average = dataArray.reduce((a, b) => a + b) / bufferLength;
        
        // Threshold for speaking detection (adjust if needed)
        const isTalking = average > 10; // Adjust this value: lower = more sensitive
        setIsSpeaking(isTalking);

        // Get 5 random levels for wave animation
        if (isTalking) {
          const levels = [
            Math.min(dataArray[10] / 255, 1),
            Math.min(dataArray[20] / 255, 1),
            Math.min(dataArray[30] / 255, 1),
            Math.min(dataArray[40] / 255, 1),
            Math.min(dataArray[50] / 255, 1),
          ];
          setAudioLevels(levels);
        } else {
          setAudioLevels([0, 0, 0, 0, 0]);
        }

        animationFrameRef.current = requestAnimationFrame(detectAudio);
      };

      detectAudio();

      return () => {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
        }
        if (audioContextRef.current) {
          audioContextRef.current.close();
        }
      };
    } catch (error) {
      console.error("❌ Erreur audio detection:", error);
    }
  }, [remoteStream, callState.callType]);

  const handleHangup = () => {
    endCall();
  };

  const handleCloseOfflineModal = () => {
    // Use the new function that doesn't send call:end event
    closeOfflineModal();
  };

  // Get call type text for display
  const getCallTypeText = () => {
    return callState.callType === "audio" ? "audio" : "vidéo";
  };

  // Show offline notification if user is offline
  if (callState.userOffline) {
    return (
      <div className="fixed inset-0 z-50 w-screen h-screen bg-gray-900 flex flex-col items-center justify-center text-white">
        <div className="bg-red-600 p-8 rounded-2xl shadow-2xl max-w-md text-center">
          <div className="flex justify-center mb-4">
            <FaExclamationTriangle size={48} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-4">Utilisateur Hors Ligne</h1>
          <p className="text-lg mb-6">
            {callState.otherUser?.nom || "L'utilisateur"} n'est pas connecté en ce moment.
          </p>
          <p className="text-gray-200 mb-6">
            Un message "Appel {getCallTypeText()} manqué" a été envoyé dans la conversation.
          </p>
          <button
            onClick={handleCloseOfflineModal} // Use the new handler
            className="bg-white text-red-600 px-6 py-3 rounded-full font-semibold hover:bg-gray-100 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 w-screen h-screen bg-gray-900 flex flex-col items-center justify-center text-white">
      {/* HIDDEN AUDIO ELEMENT - THIS IS WHAT PLAYS THE AUDIO */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      {/* Header with name and duration */}
      <div className="absolute top-4 left-0 right-0 flex flex-col items-center z-10">
        <h1 className="text-2xl font-semibold mb-2 tracking-wide">
          {callState.otherUser?.nom || "Utilisateur"}
        </h1>
        <p className="text-lg text-gray-300">{formatTime(callDuration)}</p>
        
        {/* Audio indicator for audio calls - ONLY SHOWS WHEN SPEAKING */}
        {callState.callType === "audio" && remoteStream && isSpeaking && (
          <div className="flex items-center gap-3 mt-3 bg-green-500 bg-opacity-20 px-4 py-2 rounded-full">
            <div className="flex space-x-1 items-end">
              <div 
                className="w-1 bg-green-400 rounded-full transition-all duration-100" 
                style={{ height: `${8 + audioLevels[0] * 20}px` }}
              ></div>
              <div 
                className="w-1 bg-green-400 rounded-full transition-all duration-100" 
                style={{ height: `${8 + audioLevels[1] * 24}px` }}
              ></div>
              <div 
                className="w-1 bg-green-400 rounded-full transition-all duration-100" 
                style={{ height: `${8 + audioLevels[2] * 20}px` }}
              ></div>
              <div 
                className="w-1 bg-green-400 rounded-full transition-all duration-100" 
                style={{ height: `${8 + audioLevels[3] * 28}px` }}
              ></div>
              <div 
                className="w-1 bg-green-400 rounded-full transition-all duration-100" 
                style={{ height: `${8 + audioLevels[4] * 18}px` }}
              ></div>
            </div>
            <span className="text-sm text-green-300 font-medium">En train de parler</span>
          </div>
        )}
      </div>

      {/* Video/Audio containers */}
      <div className="relative w-full h-full flex items-center justify-center">
        {callState.callType === "video" ? (
          <>
            {/* Remote video (full screen) */}
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Local video (small overlay) */}
            <div className="absolute top-20 right-4 w-32 h-48 bg-gray-800 rounded-lg overflow-hidden shadow-xl border-2 border-white">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            </div>

            {/* Show avatar if no remote stream yet */}
            {!remoteStream && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                <div className="text-center">
                  <img
                    src={avatar}
                    alt="avatar"
                    className="w-32 h-32 rounded-full border-4 border-white mb-4 shadow-lg object-cover mx-auto"
                  />
                  <p className="text-gray-300">En attente de connexion...</p>
                </div>
              </div>
            )}
          </>
        ) : (
          // ===== AUDIO CALL UI =====
          <div className="flex flex-col items-center">
            {/* Avatar with pulsing border - ONLY PULSES WHEN SPEAKING */}
            <div className="relative">
              {/* Pulsing rings when speaking */}
              {remoteStream && isSpeaking && (
                <>
                  <div className="absolute inset-0 rounded-full border-4 border-green-500 animate-ping"></div>
                  <div className="absolute inset-0 rounded-full border-4 border-green-400 opacity-75"></div>
                </>
              )}
              
              {/* Avatar */}
              <img
                src={avatar}
                alt="avatar"
                className={`w-48 h-48 rounded-full border-4 shadow-2xl object-cover relative z-10 transition-all duration-300 ${
                  isSpeaking ? 'border-green-400 scale-105' : remoteStream ? 'border-green-600' : 'border-white'
                }`}
              />
            </div>

            {/* Status text */}
            <p className="text-2xl text-gray-200 mt-8 font-medium">
              {remoteStream ? "📞 Appel en cours" : "📞 Connexion..."}
            </p>

            {/* Audio active indicator - Shows when speaking */}
            {remoteStream && isSpeaking && (
              <div className="mt-4 flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                <p className="text-base text-green-400 font-medium">
                  🔊 Parle maintenant
                </p>
              </div>
            )}

            {/* Connected but silent */}
            {remoteStream && !isSpeaking && (
              <div className="mt-4 flex items-center gap-2">
                <div className="w-3 h-3 bg-gray-500 rounded-full"></div>
                <p className="text-base text-gray-400 font-medium">
                  🔇 Silencieux
                </p>
              </div>
            )}

            {/* Waiting indicator */}
            {!remoteStream && (
              <div className="mt-4">
                <div className="flex space-x-2">
                  <div className="w-3 h-3 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                  <div className="w-3 h-3 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-3 h-3 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Control buttons */}
      <div className="absolute bottom-10 left-0 right-0 flex items-center justify-center gap-6 px-4">
        <div className="flex gap-4 bg-gray-800 bg-opacity-90 p-4 rounded-full shadow-2xl">
          {/* Microphone toggle */}
          <button
            onClick={toggleAudio}
            className={`${
              isAudioMuted ? "bg-red-500 hover:bg-red-600" : "bg-gray-700 hover:bg-gray-600"
            } p-4 rounded-full shadow-md transition-all transform hover:scale-110`}
            title={isAudioMuted ? "Activer le micro" : "Désactiver le micro"}
          >
            {isAudioMuted ? (
              <FaMicrophoneSlash size={24} className="text-white" />
            ) : (
              <FaMicrophone size={24} className="text-white" />
            )}
          </button>

          {/* Video toggle (only for video calls) */}
          {callState.callType === "video" && (
            <button
              onClick={toggleVideo}
              className={`${
                isVideoMuted ? "bg-red-500 hover:bg-red-600" : "bg-gray-700 hover:bg-gray-600"
              } p-4 rounded-full shadow-md transition-all transform hover:scale-110`}
              title={isVideoMuted ? "Activer la caméra" : "Désactiver la caméra"}
            >
              {isVideoMuted ? (
                <FaVideoSlash size={24} className="text-white" />
              ) : (
                <FaVideo size={24} className="text-white" />
              )}
            </button>
          )}

          {/* Hang up button */}
          <button
            onClick={handleHangup}
            className="bg-red-500 hover:bg-red-600 p-5 rounded-full shadow-md transition-all transform hover:scale-110"
            title="Raccrocher"
          >
            <FaTimes size={26} className="text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}