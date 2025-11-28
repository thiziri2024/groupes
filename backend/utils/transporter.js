// utils/transporter.js
import nodemailer from "nodemailer";

let cachedTransporter = null;

/**
 * Retourne un transporter Nodemailer singleton et vérifie la connexion.
 */
export function getTransporter() {
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === "true", // true si port 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // Vérification asynchrone — affiche si OK ou l'erreur (utile au démarrage)
  cachedTransporter.verify()
    .then(() => {
      console.log("Transporteur Nodemailer prêt à envoyer des emails !");
    })
    .catch((err) => {
      console.error("Erreur transporteur Nodemailer :", err && err.message ? err.message : err);
    });

  return cachedTransporter;
}
