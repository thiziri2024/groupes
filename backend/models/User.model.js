import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
    },
    password: {
      type: String,
      required: true,
    },
    nom: {
      type: String,
      required: true,
    },
    prénom: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    lastLogin: {
      type: Date,
      default: Date.now,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    numero: {
      type: String,
      required: true,
    },
    dateOfBirth: {
      type: Date,
      required: false,
    },
    QrCode: {
      type: String,
    },
    status: {
      type: String,
      enum: ["En ligne", "Occupé", "Hors ligne"],
      default: "Hors ligne",
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    bio: {
      type: String,
      maxlength: 150,
      default: "",
    },
    profilePic: {
      type: String,
      default: "",
    },

    // Email change verification fields
    pendingEmail: {
      type: String,
      default: null,
    },
    emailChangeToken: String,
    emailChangeTokenExpiresAt: Date,

    resetPasswordToken: String,
    resetPasswordExpiresAt: Date,
    verificationToken: String,
    verificationTokenExpiresAt: Date,
  },
  { timestamps: true }
);

UserSchema.index({ numero: 1 });
export const User = mongoose.model("User", UserSchema);