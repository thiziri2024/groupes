import { useState, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import API from "../../api/axios.js"; // notre axios config
import { useAuth } from "../../context/AuthContext";
export default function VerifyOTP() {
  const navigate = useNavigate();
  const location = useLocation();
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);
  const { login } = useAuth();
  const email = location.state?.email || "";

  useEffect(() => {
    if (inputRefs.current[0]) inputRefs.current[0].focus();
  }, []);

  const handleChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) inputRefs.current[index + 1].focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1].focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").slice(0, 6);
    if (/^\d+$/.test(pasteData)) {
      const newOtp = pasteData.split("").slice(0, 6);
      setOtp([...newOtp, ...Array(6 - newOtp.length).fill("")]);
      const lastFilledIndex = newOtp.length - 1;
      if (lastFilledIndex < 5) inputRefs.current[lastFilledIndex + 1].focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpCode = otp.join("");

    if (otpCode.length !== 6) {
      setMessage("Veuillez saisir le code complet à 6 chiffres");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/verify-email", {
        email,
        code: otpCode,
      });
      setLoading(false);
      // ✅ CORRECTION - Remplacez par ceci
      if (res.data.success) {
        login(res.data.user, res.data.token); // ✅ utiliser "res" au lieu de "response"
        navigate("/home");
      } else {
        setMessage(res.data.message);
      }
    } catch (err) {
      setLoading(false);
      setMessage(err.response?.data?.message || "Erreur serveur");
    }
  };

  const handleResend = async () => {
    if (!email) return;
    try {
      setLoading(true);
      const res = await API.post("/auth/resend-otp", { email });
      setLoading(false);
      setMessage(res.data.message);
    } catch (err) {
      setLoading(false);
      setMessage(err.response?.data?.message || "Erreur serveur");
    }
  };

  const isOtpComplete = otp.join("").length === 6;

  return (
    <section className="relative flex justify-center items-center w-full min-h-screen bg-gradient-to-br from-[#ffccb5] via-[#ffb396] to-[#ff8c6c] px-4 sm:px-6">
      {message && (
        <div className="absolute top-2 text-red-600 font-semibold">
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
        <h2 className="text-center text-xl sm:text-2xl font-semibold mb-2">
          Vérification du code
        </h2>

        <p className="text-center text-sm text-gray-600 mb-6">
          Nous avons envoyé un code à 6 chiffres à<br />
          <span className="font-semibold text-[#ff7043]">{email}</span>
        </p>

        <form
          className="w-full flex flex-col items-center"
          onSubmit={handleSubmit}
        >
          <div className="flex justify-center gap-1 sm:gap-2 md:gap-3 mb-6 px-2">
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength="1"
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 text-center text-lg sm:text-xl font-bold border-2 border-gray-300 rounded-xl bg-white focus:border-[#ff7043] focus:outline-none transition-colors duration-200 flex-1 max-w-14 aspect-square"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={!isOtpComplete || loading}
            className={`w-full py-3 rounded-lg text-white text-lg font-medium transition-all duration-300 ease-out ${
              isOtpComplete && !loading
                ? "bg-gradient-to-r from-[#ff8a65] to-[#ff7043] hover:from-[#ff7043] hover:to-[#ff5722] hover:translate-y-[-2px]"
                : "bg-[#b4aba0] cursor-not-allowed"
            }`}
          >
            {loading ? "Vérification..." : "Vérifier le code"}
          </button>

          <p className="text-center mt-6 text-sm text-gray-600">
            Vous n'avez pas reçu le code ?{" "}
            <span
              onClick={handleResend}
              className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] transition-colors duration-200"
            >
              Renvoyer
            </span>
          </p>

          <p className="text-center mt-4 text-sm text-gray-600">
            <span
              onClick={() => navigate("/signup")}
              className="text-[#ff7043] font-semibold underline cursor-pointer hover:text-[#e65100] transition-colors duration-200"
            >
              Retour à l'inscription
            </span>
          </p>
        </form>
      </div>
    </section>
  );
}
