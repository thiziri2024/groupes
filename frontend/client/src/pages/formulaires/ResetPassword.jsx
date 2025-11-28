import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../api/axios.js";


export default function ResetPassword() {
  const navigate = useNavigate();
  const { token } = useParams(); // <-- grab token from /reset-password/:token
  const [password, setPassword] = useState("");
  const [success, setSuccess] = useState(false);
  const [focused, setFocused] = useState({ password: false });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");


  const handleFocus = (field) => setFocused({ ...focused, [field]: true });
  const handleBlur = (field) => {
    if (password === "") setFocused({ ...focused, [field]: false });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      const res = await API.post(`/auth/reset-password/${token}`, { password });
      if (res.data.success) {
        setSuccess(true);
      } else {
        setMessage(res.data.message);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || "Erreur serveur");
    } finally {
      setLoading(false);
    }
  };

  if (success)
    return (
      <section className="relative flex justify-center items-center w-full min-h-screen bg-gradient-to-br from-[#ffccb5] via-[#ffb396] to-[#ff8c6c] px-4 sm:px-6">
        <img
          src="/LOGO-Officiel.png"
          alt="Logo"
          className="absolute top-4 right-4 sm:top-5 sm:right-5 w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain cursor-pointer hover:opacity-90 transition-opacity duration-200"
          onClick={() => navigate("/login")}
        />
        <div className="w-full max-w-xs sm:max-w-sm md:max-w-md bg-[#ffe6c8] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-lg text-center">
          <h2 className="text-lg sm:text-xl font-bold text-[#ff8a65] mb-2">
            Mot de passe réinitialisé
          </h2>
          <p className="text-xs sm:text-sm text-gray-600">
            Votre mot de passe a été mis à jour avec succès.
          </p>
          <button
            onClick={() => navigate("/login")}
            className="mt-4 text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] transition-colors duration-200 text-sm sm:text-base"
          >
            Aller à la connexion
          </button>
        </div>
      </section>
    );

  return (
    <section className="relative flex justify-center items-center w-full min-h-screen bg-gradient-to-br from-[#ffccb5] via-[#ffb396] to-[#ff8c6c] px-4 sm:px-6">
      {message && (
        <div className="absolute top-5 text-center w-full text-red-600 font-semibold">
          {message}
        </div>
      )}
      <img
        src="/LOGO-Officiel.png"
        alt="Logo"
        className="absolute top-4 right-4 sm:top-5 sm:right-5 w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain cursor-pointer hover:opacity-90 transition-opacity duration-200"
        onClick={() => navigate("/login")}
      />

      <div className="w-full max-w-xs sm:max-w-sm md:max-w-md bg-[#ffe6c8] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-lg flex flex-col items-center">
        <h2 className="text-center text-xl sm:text-2xl font-semibold mb-4 sm:mb-6">
          Nouveau mot de passe
        </h2>
        <form className="w-full flex flex-col" onSubmit={handleSubmit}>
          <div className="relative mb-4 sm:mb-6">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => handleFocus("password")}
              onBlur={() => handleBlur("password")}
              type="password"
              className="w-full p-3 sm:p-4 border-2 border-gray-300 rounded-xl bg-white focus:border-[#ff7043] focus:outline-none"
              required
            />
            <label
              className={`absolute left-3 sm:left-4 transition-all duration-200 ${
                focused.password || password
                  ? "top-1 text-xs text-[#ff7043] font-semibold"
                  : "top-3 sm:top-4 text-gray-500"
              }`}
            >
              Entrez votre nouveau mot de passe
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg text-white text-lg font-medium transition-all duration-300 ease-out ${
              !loading
                ? "bg-gradient-to-r from-[#ff8a65] to-[#ff7043] hover:from-[#ff7043] hover:to-[#ff5722] hover:translate-y-[-2px]"
                : "bg-[#b4aba0] cursor-not-allowed"
            }`}
          >
            {loading ? "Envoi..." : "Réinitialiser le mot de passe"}
          </button>

          <p className="text-center mt-4 text-sm text-gray-600">
            Vous avez déjà réinitialisé ?{" "}
            <span
              onClick={() => navigate("/login")}
              className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] transition-colors duration-200"
            >
              Connexion
            </span>
          </p>
        </form>
      </div>
    </section>
  );
}
