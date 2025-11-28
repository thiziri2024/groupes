//conversations.routes.js
import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { uploadFile } from "../middleware/uploadFile.js";
import {
  getConversations,
  getMessages,
  sendMessage,
  sendAudioMessage,
  sendFileMessage,
  deleteConversation,
} from "../controllers/conversations.controller.js";

const router = express.Router();

// Routes pour les conversations
router.get("/", authMiddleware, getConversations);
router.get("/:id/messages", authMiddleware, getMessages);
router.post("/:id/messages", authMiddleware, sendMessage);
router.post("/:id/audio", authMiddleware, uploadFile.single("audio"), sendAudioMessage);
router.post("/:id/file", authMiddleware, uploadFile.single("file"), sendFileMessage);
router.delete("/:id", authMiddleware, deleteConversation); // ← NOUVELLE ROUTE

export default router;