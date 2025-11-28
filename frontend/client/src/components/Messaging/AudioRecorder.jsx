// frontend/src/components/Messaging/AudioRecorder.jsx
import { useState, useRef } from "react";
import {
  FaMicrophone,
  FaStop,
  FaPlay,
  FaPause,
  FaPaperPlane,
  FaTimes,
} from "react-icons/fa";

export default function AudioRecorder({ onSend, onCancel }) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const intervalRef = useRef(null);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // ✅ FORCER LE FORMAT WEBM
      const options = {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 128000,
      };

      let mediaRecorder;

      // Vérifier si le format est supporté
      if (MediaRecorder.isTypeSupported(options.mimeType)) {
        mediaRecorder = new MediaRecorder(stream, options);
      } else {
        // Fallback vers le format par défaut
        console.warn(
          "Format webm non supporté, utilisation du format par défaut"
        );
        mediaRecorder = new MediaRecorder(stream);
      }

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        // ✅ FORCER LE TYPE MIME WEBM
        const blob = new Blob(audioChunksRef.current, {
          type: "audio/webm",
        });
        setAudioBlob(blob);

        // Libérer le stream
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(1000); // Collecter des données chaque seconde
      setIsRecording(true);
      setDuration(0);

      // Timer pour la durée
      intervalRef.current = setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Erreur d'accès au microphone:", error);
      alert("Impossible d'accéder au microphone. Vérifiez les permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(intervalRef.current);
    }
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSend = () => {
    if (audioBlob && duration > 0) {
      onSend(audioBlob, duration);
      setAudioBlob(null);
      setDuration(0);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex flex-col items-center space-y-4 p-4 bg-gray-50 rounded-lg border">
      {!audioBlob ? (
        // Mode enregistrement
        <div className="flex flex-col items-center space-y-4">
          <button
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-4 rounded-full text-white ${
              isRecording
                ? "bg-red-500 hover:bg-red-600"
                : "bg-blue-500 hover:bg-blue-600"
            } transition-colors`}
          >
            {isRecording ? <FaStop size={24} /> : <FaMicrophone size={24} />}
          </button>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              {isRecording
                ? "Enregistrement en cours..."
                : "Cliquez pour enregistrer"}
            </p>
            {isRecording && (
              <p className="text-lg font-semibold text-red-500">
                {formatTime(duration)}
              </p>
            )}
          </div>
        </div>
      ) : (
        // Mode prévisualisation
        <div className="flex flex-col items-center space-y-4 w-full">
          <div className="flex items-center space-x-4 w-full">
            <button
              onClick={togglePlayback}
              className="p-3 bg-blue-500 text-white rounded-full hover:bg-blue-600 transition-colors"
            >
              {isPlaying ? <FaPause size={20} /> : <FaPlay size={20} />}
            </button>

            <div className="flex-1">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all"
                  style={{
                    width: audioRef.current
                      ? `${
                          (audioRef.current.currentTime /
                            audioRef.current.duration) *
                          100
                        }%`
                      : "0%",
                  }}
                />
              </div>
              <p className="text-sm text-gray-600 mt-1">
                Durée: {formatTime(duration)} • Format: WebM
              </p>
            </div>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={handleSend}
              className="flex items-center space-x-2 bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors"
            >
              <FaPaperPlane />
              <span>Envoyer</span>
            </button>

            <button
              onClick={() => {
                setAudioBlob(null);
                setDuration(0);
              }}
              className="flex items-center space-x-2 bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              <FaTimes />
              <span>Recommencer</span>
            </button>
          </div>
        </div>
      )}

      {/* Audio element pour la prévisualisation */}
      {audioBlob && (
        <audio
          ref={audioRef}
          src={URL.createObjectURL(audioBlob)}
          onEnded={() => setIsPlaying(false)}
          onPause={() => setIsPlaying(false)}
        />
      )}

      {/* Bouton annuler */}
      <button
        onClick={onCancel}
        className="text-sm text-gray-500 hover:text-gray-700 underline"
      >
        Annuler
      </button>
    </div>
  );
}
