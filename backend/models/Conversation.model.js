import mongoose from "mongoose";
const ConversationSchema = new mongoose.Schema({
  type: { type: String, enum: ["privée", "groupe"], default: "privée" },
  participants: [
    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  ],
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  groupName: String,
  groupPic: { type: String, default: "" },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdAt: { type: Date, default: Date.now },
  lastActivity: { type: Date, default: Date.now },
});

ConversationSchema.index({ participants: 1 });

export const Conversation = mongoose.model("Conversation", ConversationSchema);
