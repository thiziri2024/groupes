import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import API from "../../api/axios.js"; // Assure-toi que API pointe bien vers ton backend

export default function Signup() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
    nom: "",
    prénom: "",
    numero: "",
  });

  const [focused, setFocused] = useState({
    email: false,
    password: false,
    nom: false,
    prénom: false,
    numero: false,
  });

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleFocus = (field) => setFocused({ ...focused, [field]: true });

  const handleBlur = (field) => {
    if (!form[field]) setFocused({ ...focused, [field]: false });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validation du numéro
    const numericPhone = form.numero.replace(/\D/g, "");
    if (!form.numero || numericPhone.length < 6) {
      alert("Veuillez saisir un numéro de téléphone valide");
      return;
    }

    // Validation des autres champs
    if (!form.nom || !form.prénom || !form.email || !form.password) {
      alert("Veuillez remplir tous les champs");
      return;
    }

    try {
      // Appel à ton backend
      const response = await API.post("/auth/signup", form);

      if (response.data.success) {
        alert(response.data.message); // "Inscription enregistrée. Un code OTP a été envoyé..."
        // Redirige vers la page de vérification OTP
        navigate("/verify", { state: { email: form.email } });
      } else {
        alert(response.data.message);
      }
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.message ||
          "Erreur lors de l'inscription. Réessaye plus tard."
      );
    }
  };

  return (
    <section className="flex flex-col lg:flex-row justify-center lg:justify-between items-center w-full min-h-screen bg-[#f3807167] px-5">
      {/* Logo */}
      <div className="w-full lg:w-1/2 flex justify-center order-1 lg:order-1">
        <img
          src="/LOGO-Officiel.png"
          alt="Logo"
          className="w-64 h-64 lg:w-96 lg:h-96 object-contain cursor-pointer hover:opacity-90 transition-opacity duration-200"
          onClick={() => navigate("/login")}
        />
      </div>

      {/* Formulaire */}
      <div className="w-full lg:w-1/2 flex justify-center order-2 lg:order-2 mt-6 lg:mt-0">
        <div className="w-full max-w-xs sm:max-w-sm md:max-w-md bg-[#fff6eabb] p-6 sm:p-8 rounded-2xl sm:rounded-3xl shadow-lg flex flex-col items-center">
          <h2 className="text-center text-xl sm:text-2xl font-semibold mb-4 sm:mb-6 text-[#fa8072] ">
            Créer votre compte
          </h2>

          <form className="w-full flex flex-col" onSubmit={handleSubmit}>
            {/* Nom + prénom */}
            <div className="flex flex-row w-full gap-3 sm:gap-4 mb-4">
              <div className="relative w-full mb-4 md:mb-0">
                <input
                  name="nom"
                  value={form.nom}
                  onChange={handleChange}
                  onFocus={() => handleFocus("nom")}
                  onBlur={() => handleBlur("nom")}
                  className="w-full p-3 sm:p-4 border-2 border-gray-300 rounded-xl bg-white focus:border-[#fa8072] focus:outline-none"
                  required
                />
                <label
                  onClick={() => document.getElementsByName("nom")[0].focus()}
                  className={`absolute left-3 sm:left-4 transition-all duration-200 ${
                    focused.nom || form.nom
                      ? "top-1 text-xs text-[#fa8072] font-semibold"
                      : "top-3 sm:top-4 text-gray-500"
                  }`}
                >
                  Nom
                </label>
              </div>

              <div className="relative w-full">
                <input
                  name="prénom"
                  value={form.prénom}
                  onChange={handleChange}
                  onFocus={() => handleFocus("prénom")}
                  onBlur={() => handleBlur("prénom")}
                  className="w-full p-3 sm:p-4 border-2 border-gray-300 rounded-xl bg-white focus:border-[#fa8072] focus:outline-none"
                  required
                />
                <label
                  onClick={() =>
                    document.getElementsByName("prénom")[0].focus()
                  }
                  className={`absolute left-3 sm:left-4 transition-all duration-200 ${
                    focused.prénom || form.prénom
                      ? "top-1 text-xs text-[#fa8072] font-semibold"
                      : "top-3 sm:top-4 text-gray-500"
                  }`}
                >
                  Prénom
                </label>
              </div>
            </div>

            {/* Email */}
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

            {/* Numéro */}
            <div className="relative mb-4 sm:mb-6">
              <label
                className={`absolute left-4 transition-all duration-200 pointer-events-none ${
                  focused.numero || form.numero
                    ? "top-1 text-xs text-[#fa8072] font-semibold"
                    : "top-4 text-gray-500"
                }`}
              >
                Numéro de téléphone
              </label>
              <PhoneInput
                country={"dz"}
                name="numero"
                value={form.numero}
                onChange={(value) => setForm({ ...form, numero: value })}
                onFocus={() => handleFocus("numero")}
                onBlur={() => handleBlur("numero")}
                inputStyle={{
                  width: "100%",
                  height: "56px",
                  borderRadius: "12px",
                  border: "2px solid #d1d5db",
                  background: "white",
                  fontSize: "16px",
                  paddingLeft: "60px",
                }}
                buttonStyle={{
                  border: "none",
                  borderRight: "none",
                  background: "white",
                  borderRadius: "12px 0 0 12px",
                  height: "52px",
                  margin: "2px 0 2px 8px",
                }}
                containerClass="w-full"
                dropdownStyle={{ background: "white", borderRadius: "12px" }}
                inputProps={{ required: true }}
              />
            </div>

            {/* Mot de passe */}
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
              className="w-full py-3 rounded-lg text-white text-lg font-medium bg-[#f38071] hover:bg-[#f45f4b] hover:translate-y-[-2px] transition-all duration-300 ease-out"
            >
              Créer un compte
            </button>

            <p className="text-center mt-4 text-sm text-gray-600">
              Vous avez déjà un compte ?{" "}
              <span
                onClick={() => navigate("/login")}
                className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] hover:scale-105 transition-transform duration-200"
              >
                Connectez-vous
              </span>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
