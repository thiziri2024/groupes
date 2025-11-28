import mongoose from "mongoose";

const MediaSchema = new mongoose.Schema({
  id_message: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Message",
    required: true,
  },
  typeMedia: {
    type: String,
    enum: ["image", "video", "audio", "file"],
    required: true,
  },
  url: { type: String, required: true },
  size: Number,
  dateAjout: { type: Date, default: Date.now },
});

export const Media = mongoose.model("Media", MediaSchema);
