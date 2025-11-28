// backend/middleware/uploadAudio.js
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "../uploads/audio/");

    // Créer le dossier s'il n'existe pas
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log("✅ Dossier uploads/audio créé");
    }

    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // ✅ Garder l'extension originale ou utiliser .webm par défaut
    const originalExt = path.extname(file.originalname);
    const extension = originalExt || ".webm";
    const uniqueName = `audio-${Date.now()}-${Math.round(
      Math.random() * 1e9
    )}${extension}`;

    console.log("📁 Fichier audio uploadé:", uniqueName);
    cb(null, uniqueName);
  },
});

const fileFilter = (req, file, cb) => {
  console.log("🎵 Vérification format audio:", file.mimetype);

  // ✅ ACCEPTER TOUS LES FORMATS AUDIO COURANTS
  const allowedMimes = [
    "audio/wav",
    "audio/mpeg", // mp3
    "audio/mp4",
    "audio/aac",
    "audio/ogg",
    "audio/webm",
    "audio/x-m4a",
    "audio/x-aac",
    "audio/x-caf",
    "audio/flac",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    console.log("✅ Format audio accepté:", file.mimetype);
    cb(null, true);
  } else {
    console.log("❌ Format audio rejeté:", file.mimetype);
    cb(
      new Error(
        `Format audio non supporté: ${file.mimetype}. Utilisez WAV, MP3, M4A, WebM.`
      ),
      false
    );
  }
};

// ✅ Stocke en mémoire pour Cloudinary
export const uploadAudio = multer({
  storage: multer.memoryStorage(), // ← CHANGEMENT IMPORTANT
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ["audio/wav", "audio/mpeg", "audio/mp4", "audio/webm"];

    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Format audio non supporté: ${file.mimetype}`), false);
    }
  },
});
