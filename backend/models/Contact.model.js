// backend/models/Contacts.model.js
import mongoose from "mongoose";

const ContactSchema = new mongoose.Schema(
  {
    id_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    contactId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "blocked"],
      default: "pending",
    },
    addedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// unique index pour éviter doublons id_user + contactId
ContactSchema.index({ id_user: 1, contactId: 1 }, { unique: true });

// <<< correction : exporter Contacts (pas User)
export const Contact = mongoose.model("Contact", ContactSchema);
