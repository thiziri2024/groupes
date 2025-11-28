import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useSocket } from "../../context/AuthSocketContext";

export default function AppelVideo({ authUser }) {
  const { conversationId } = useParams();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef = useRef(null);

  const [stream, setStream] = useState(null);

  // --- Démarrer caméra et micro ---
  useEffect(() => {
    async function startMedia() {
      try {
        const localStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });
        localVideoRef.current.srcObject = localStream;
        setStream(localStream);
      } catch (err) {
        console.error("Erreur accès caméra/micro :", err);
      }
    }
    startMedia();
  }, []);

  // --- Initialiser PeerConnection ---
  useEffect(() => {
    if (!socket || !stream) return;

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    pcRef.current = pc;

    // Ajouter flux local au peer connection
    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    // Recevoir flux distant
    pc.ontrack = (event) => {
      remoteVideoRef.current.srcObject = event.streams[0];
    };

    // ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("call:ice", {
          to: conversationId,
          candidate: event.candidate,
        });
      }
    };

    // --- SOCKET EVENTS ---

    // Réception d'une offre
    socket.on("call:offer", async ({ offer, from, callId }) => {
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit("call:answer", { callId, answer, to: from });
    });

    // Réception d'une réponse
    socket.on("call:answered", async ({ answer }) => {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    });

    // ICE candidates distants
    socket.on("call:ice", async ({ candidate }) => {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Erreur addIceCandidate :", err);
      }
    });

    return () => {
      pc.close();
      socket.off("call:offer");
      socket.off("call:answered");
      socket.off("call:ice");
    };
  }, [socket, stream]);

  const handleHangup = () => {
    socket.emit("call:end", { callId: conversationId, endedBy: authUser._id });
    pcRef.current?.close();
    navigate("/home");
  };

  return (
    <div className="w-screen h-screen flex flex-col items-center justify-center bg-gray-200">
      <div className="flex gap-4">
        <video
          ref={localVideoRef}
          autoPlay
          muted
          className="w-64 h-48 bg-black"
        />
        <video ref={remoteVideoRef} autoPlay className="w-64 h-48 bg-black" />
      </div>
      <button
        onClick={handleHangup}
        className="mt-4 bg-red-500 text-white p-2 rounded"
      >
        Raccrocher
      </button>
    </div>
  );
}
