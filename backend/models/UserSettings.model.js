import mongoose from "mongoose";

const UserSettingsSchema = new mongoose.Schema(
  {
    id_user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    theme: {
      type: String,
      enum: ["light", "dark"],
      default: "light",
    },

    language: {
      type: String,
      enum: ["en", "fr"],
      default: "fr",
    },

    notifications: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);



// <<< IMPORTANT: exporter UserSettings (et non User)
export const UserSettings = mongoose.model("UserSettings", UserSettingsSchema);
