import mongoose from "mongoose";

const ReactionSchema = new mongoose.Schema({
  id_message: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Message",
    required: true,
  },
  id_user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

ReactionSchema.index({ id_message: 1 });

export const Reaction = mongoose.model("Reaction", ReactionSchema);
