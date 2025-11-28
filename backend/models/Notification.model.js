import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  id_user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  type: { type: String, enum: ["message", "appel", "autre"], required: true },
  id_message: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export const Notification = mongoose.model("Notification", notificationSchema);
