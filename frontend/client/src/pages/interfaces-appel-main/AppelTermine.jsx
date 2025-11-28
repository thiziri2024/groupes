import { useEffect } from "react";
import { FaPhoneAlt, FaTimes } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import avatar from "../../assets/avatar.png";

function AppelTermine() {
  const navigate = useNavigate();

  const handleRepondre = () => {
    navigate("/appelVocal"); // redirige si l'utilisateur clique
  };

  //  Redirection automatique après 3 secondes
  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/chat"); // change "/chat" par la page que tu veux
    }, 10000); // 3000 ms = 3 secondes

    return () => clearTimeout(timer); // nettoyage du timer
  }, [navigate]);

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
      <p className="text-lg mb-8 text-black">Appel terminé</p>

      {/* Boutons de contrôle */}
      <div className="flex items-center justify-center gap-16 w-full max-w-lg mt-40">
        {/* Bouton Répondre */}
        <button
          onClick={handleRepondre}
          className="bg-green-500 hover:bg-green-600 p-4 rounded-full shadow-lg transition transform hover:scale-105"
        >
          <FaPhoneAlt size={24} />
        </button>

        {/* Bouton Fermer */}
        <button className="bg-red-500 hover:bg-red-600 p-4 rounded-full shadow-lg transition transform hover:scale-105">
          <FaTimes size={28} /> {/* croix plus grande */}
        </button>
      </div>
    </div>
  );
}

export default AppelTermine;
