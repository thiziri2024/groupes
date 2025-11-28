import mongoose from "mongoose";
const callSchema = new mongoose.Schema(
  {
    id_conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    id_caller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    id_receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    typeCall: { type: String, enum: ["audio", "video"], required: true },
    startTime: { type: Date, default: Date.now },
    endTime: Date,
    duration: Number,
    status: {
      type: String,
      enum: ["missed", "rejected", "ongoing", "completed"],
      default: "ongoing",
    },
  },
  { timestamps: true }
);

export const Call = mongoose.model("Call", callSchema);
