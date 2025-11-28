// mail/mail.service.js
// Service d'envoi d'emails via Nodemailer en utilisant getTransporter()
// Fournit : sendVerificationEmail, sendResetPasswordEmail, sendResetSuccessEmail

import { getTransporter } from "../utils/transporter.js";
import dotenv from "dotenv";

dotenv.config(); // charge .env si ce n'est pas déjà fait ailleurs

/**
 * Fonction générique d'envoi de mail
 * @param {{to: string, subject: string, html?: string, text?: string, from?: string}} params
 */
async function sendMail({ to, subject, html, text, from }) {
  // Récupère (ou crée) le transporter configuré depuis utils/transporter.js
  const transporter = getTransporter();

  const mailOptions = {
    from: from || process.env.FROM_EMAIL, // expéditeur (défini dans .env)
    to,    // destinataire
    subject,
    text: text || "", // version texte (fallback)
    html: html || text || "", // version HTML (fallback sur text)
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`sendMail: email envoyé à ${to} (id: ${info.messageId})`);
    return info;
  } catch (err) {
    console.error(`sendMail: erreur envoi vers ${to} ->`, err);
    // on remonte l'erreur pour que le controller la gère
    throw new Error("Impossible d'envoyer l'email");
  }
}

/**
 * Envoie le mail de vérification contenant l'OTP
 * @param {string} email
 * @param {string} otpPlain
 */
export async function sendVerificationEmail(email, otpPlain) {
  const subject = "Vérification de votre adresse - Tala";
  const text = `Ton code OTP Tala : ${otpPlain}\nCode valable ${Number(process.env.OTP_TTL || 300) / 60} minutes.`;
  const html = `
    <div>
      <p>Bonjour,</p>
      <p>Ton code de vérification Tala est :</p>
      <h2>${otpPlain}</h2>
      <p>Ce code est valide pendant ${Number(process.env.OTP_TTL || 300) / 60} minutes.</p>
      <p>Si tu n'as pas demandé ce code, ignore ce message.</p>
    </div>
  `;
  return sendMail({ to: email, subject, text, html });
}

/**
 * Envoie le mail contenant le lien de réinitialisation du mot de passe
 * @param {string} email
 * @param {string} resetURL
 */
export async function sendResetPasswordEmail(email, resetURL) {
  const subject = "Réinitialisation de mot de passe - Tala";
  const text = `Nous avons reçu une demande de réinitialisation de mot de passe.\nUtilise ce lien pour réinitialiser : ${resetURL}\nCe lien expire dans 1 heure.`;
  const html = `
    <div>
      <p>Bonjour,</p>
      <p>Clique sur le lien ci-dessous pour réinitialiser ton mot de passe :</p>
      <p><a href="${resetURL}" target="_blank" rel="noopener noreferrer">${resetURL}</a></p>
      <p>Ce lien expire dans 1 heure. Si tu n'as pas demandé cette action, ignore ce message.</p>
    </div>
  `;
  return sendMail({ to: email, subject, text, html });
}

/**
 * Envoie un mail confirmant que la réinitialisation a réussi
 * @param {string} email
 */
export async function sendResetSuccessEmail(email) {
  const subject = "Mot de passe réinitialisé - Tala";
  const text = "Ton mot de passe a été réinitialisé avec succès. Si tu n'as pas initié cette modification, contacte le support.";
  const html = `<div><p>Ton mot de passe a été réinitialisé avec succès.</p></div>`;
  return sendMail({ to: email, subject, text, html });
}



/**
 * Envoie le mail de vérification pour le changement d'email
 * @param {string} currentEmail
 * @param {string} newEmail
 * @param {string} otpPlain
 */
export async function sendEmailChangeVerification(currentEmail, newEmail, otpPlain) {
  const subject = "Vérification de votre nouvelle adresse email - Tala";
  const text = `Vous avez demandé à changer votre adresse email.\nCode de vérification : ${otpPlain}\nCe code est valable ${Number(process.env.OTP_TTL || 300) / 60} minutes.`;
  const html = `
    <div>
      <p>Bonjour,</p>
      <p>Vous avez demandé à changer votre adresse email de <strong>${currentEmail}</strong> vers <strong>${newEmail}</strong>.</p>
      <p>Votre code de vérification est :</p>
      <h2>${otpPlain}</h2>
      <p>Ce code est valide pendant ${Number(process.env.OTP_TTL || 300) / 60} minutes.</p>
      <p>Si vous n'avez pas demandé ce changement, veuillez ignorer ce message et vérifier la sécurité de votre compte.</p>
    </div>
  `;
  return sendMail({ to: newEmail, subject, text, html });
}

/**
 * Envoie un mail confirmant que le changement d'email a réussi
 * @param {string} oldEmail
 * @param {string} newEmail
 */
export async function sendEmailChangeSuccess(oldEmail, newEmail) {
  const subject = "Adresse email modifiée - Tala";
  const text = `Votre adresse email a été modifiée avec succès de ${oldEmail} vers ${newEmail}. Si vous n'avez pas initié cette modification, contactez immédiatement le support.`;
  const html = `
    <div>
      <p>Votre adresse email a été modifiée avec succès.</p>
      <p><strong>Ancienne adresse:</strong> ${oldEmail}</p>
      <p><strong>Nouvelle adresse:</strong> ${newEmail}</p>
      <p>Si vous n'avez pas initié cette modification, contactez immédiatement le support.</p>
    </div>
  `;
  
  // Send to both old and new email for security
  await sendMail({ to: oldEmail, subject, text, html });
  return sendMail({ to: newEmail, subject, text, html });
}