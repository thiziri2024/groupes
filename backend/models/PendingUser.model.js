// models/PendingUser.model.js
import mongoose from "mongoose";

const PendingUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }, // mot de passe déjà hashé
    nom: { type: String, required: true },
    prénom: { type: String, required: true },
    numero: { type: String, required: true },

    // OTP stocké sous forme de hash (sha256)
    verificationToken: { type: String, required: true },
    verificationTokenExpiresAt: { type: Date, required: true },

    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const PendingUser = mongoose.model("PendingUser", PendingUserSchema);
