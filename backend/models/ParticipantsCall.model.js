import mongoose from "mongoose";

const ParticipantsCallSchema = new mongoose.Schema({
  id_call: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Call",
    required: true,
  },
  id_user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  status: {
    type: String,
    enum: ["en ligne", "déconnecté"],
    default: "en ligne",
  },
  isActive: { type: Boolean, default: true },
  joinedAt: { type: Date, default: Date.now },
  leftAt: Date,
});

export const ParticipantsCall = mongoose.model(
  "ParticipantsCall",
  ParticipantsCallSchema
);
