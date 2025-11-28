import { FaLightbulb } from "react-icons/fa";
import { FiX } from "react-icons/fi";

export default function Astuce({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex justify-center items-center z-50">

      <div className="bg-white rounded-2xl shadow-xl p-8 w-[450px] relative"> {/* PLUS LARGE + PLUS DE PADDING */}

        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-600 hover:text-gray-900"
        >
          <FiX size={28} /> {/* PLUS GRAND */}
        </button>

        <div className="bg-[#f8bdb6ad] border border-[#fadbd7] rounded-xl p-6"> {/* PLUS GRAND + ROUNDED */}
          <h3 className="font-semibold text-black mb-4 flex items-center gap-3 text-xl">
            <FaLightbulb className="text-black" size={26} /> {/* ICÔNE AGRANDIE */}
            Astuces
          </h3>

          <ul className="text-base text-black text-left space-y-2"> {/* TEXTE + ESPACEMENT PLUS GRAND */}
            <li>• Utilisez la recherche pour trouver des amis</li>
            <li>• Envoyez des invitations pour discuter</li>
            <li>• Acceptez les invitations reçues</li>
            <li>• Profitez de la messagerie en temps réel !</li>
          </ul>
        </div>

      </div>

    </div>
  );
}
