// backend/middleware/uploadFile.js
import multer from "multer";

// CONFIGURATION MULTER POUR LES FICHIERS
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // ACCEPTER TOUS LES TYPES DE FICHIERS
  const allowedMimes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/gif",
    "image/webp",
    "video/mp4",
    "video/mpeg",
    "video/quicktime",
    "video/webm",
    "audio/mpeg",
    "audio/wav",
    "audio/webm",
    "audio/ogg",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "application/zip",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Type de fichier non supporté: ${file.mimetype}`), false);
  }
};

export const uploadFile = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
});

// EXPORTER AUSSI POUR L'AUDIO
export const uploadAudio = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("audio/")) {
      cb(null, true);
    } else {
      cb(new Error("Seuls les fichiers audio sont autorisés"), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB pour audio
  },
});
