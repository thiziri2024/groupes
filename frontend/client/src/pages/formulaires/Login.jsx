import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../api/axios"; // ✅ Utiliser API au lieu d'axios
import { useAuth } from "../../context/AuthContext.jsx";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [focused, setFocused] = useState({ email: false, password: false });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleFocus = (field) => setFocused({ ...focused, [field]: true });

  const handleBlur = (field) => {
    if (form[field] === "") setFocused({ ...focused, [field]: false });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      // ✅ Utiliser API au lieu d'axios
      const response = await API.post("/auth/login", form);

      console.log("📥 Réponse du serveur:", response.data); // ✅ Debug

      if (response.data.success) {
        // ✅ Vérifier que user et token existent
        if (!response.data.user || !response.data.token) {
          setMessage("Erreur: données utilisateur manquantes");
          return;
        }

        console.log("✅ Login réussi:", response.data.user); // ✅ Debug

        // ✅ Appeler la fonction login du contexte
        login(response.data.user, response.data.token);

        // ✅ Rediriger vers home
        navigate("/home");
      } else {
        setMessage(response.data.message || "Erreur de connexion");
      }
    } catch (err) {
      console.error("❌ Erreur login:", err); // ✅ Debug
      setMessage(err.response?.data?.message || "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="flex flex-col lg:flex-row justify-center lg:justify-between items-center w-full min-h-screen bg-[#f3807167] px-5">
      {message && (
        <div className="absolute top-5 text-center w-full text-red-600 font-semibold">
          {message}
        </div>
      )}

      {/* Formulaire */}
      <div className="w-full lg:w-1/2 flex justify-center order-2 lg:order-1 mt-6 lg:mt-0">
        <div className="w-full max-w-xs sm:max-w-sm md:max-w-md bg-[#fff6eabb] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-lg flex flex-col items-center">
          <h2 className="text-center text-xl sm:text-2xl font-semibold mb-4 sm:mb-6 text-[#fa8072] ">
            Connectez-vous
          </h2>

          <form className="w-full flex flex-col" onSubmit={handleSubmit}>
            <div className="relative mb-4">
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onFocus={() => handleFocus("email")}
                onBlur={() => handleBlur("email")}
                className="w-full p-3 sm:p-4 border-2 border-gray-300 rounded-xl bg-white focus:border-[#fa8072] focus:outline-none"
                required
              />
              <label
                onClick={() => document.getElementsByName("email")[0].focus()}
                className={`absolute left-3 sm:left-4 transition-all duration-200 ${
                  focused.email || form.email
                    ? "top-1 text-xs text-[#fa8072] font-semibold"
                    : "top-3 sm:top-4 text-gray-500"
                }`}
              >
                Adresse e-mail
              </label>
            </div>

            <div className="relative mb-4 sm:mb-6">
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleChange}
                onFocus={() => handleFocus("password")}
                onBlur={() => handleBlur("password")}
                className="w-full p-3 sm:p-4 border-2 border-gray-300 rounded-xl bg-white focus:border-[#fa8072] focus:outline-none"
                required
              />
              <label
                onClick={() =>
                  document.getElementsByName("password")[0].focus()
                }
                className={`absolute left-3 sm:left-4 transition-all duration-200 ${
                  focused.password || form.password
                    ? "top-1 text-xs text-[#fa8072] font-semibold"
                    : "top-3 sm:top-4 text-gray-500"
                }`}
              >
                Mot de passe
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-lg text-white text-lg font-medium transition-all duration-300 ease-out ${
                !loading
                  ? "bg-[#f38071] hover:bg-[#f45f4b] hover:translate-y-[-2px]"
                  : "bg-[#b4aba0] cursor-not-allowed"
              }`}
            >
              {loading ? "Connexion..." : "Se connecter"}
            </button>

            <p className="text-center mt-4 text-sm text-gray-600">
              <span
                onClick={() => navigate("/forgot")}
                className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] hover:scale-105 transition-transform duration-200"
              >
                Mot de passe oublié ?
              </span>
            </p>

            <p className="text-center mt-2 text-sm text-gray-600">
              Pas de compte ?{" "}
              <span
                onClick={() => navigate("/signup")}
                className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] hover:scale-105 transition-transform duration-200"
              >
                Inscrivez-vous
              </span>
            </p>
          </form>
        </div>
      </div>

      {/* Logo */}
      <div className="w-full lg:w-1/2 flex justify-center order-1 lg:order-2">
        <img
          src="/LOGO-Officiel.png"
          alt="Logo"
          className="w-64 h-64 lg:w-96 lg:h-96 object-contain cursor-pointer hover:opacity-90 transition-opacity duration-200"
          onClick={() => navigate("/login")}
        />
      </div>
    </section>
  );
}
