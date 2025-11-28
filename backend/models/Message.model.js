import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
  id_conversation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Conversation",
    required: true,
  },
  id_sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  typeMessage: {
    type: String,
    enum: ["text", "image", "video", "audio", "file", "sticker", "system"],
    default: "text",
  },
  content: String,
  media: String,
  isDeleted: { type: Boolean, default: false },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  status: {
    type: String,
    enum: ["sent", "delivered", "seen"],
    default: "sent",
  },
  time: { type: Date, default: Date.now },
});

MessageSchema.index({ id_conversation: 1, time: -1 });

export const Message = mongoose.model("Message", MessageSchema);
