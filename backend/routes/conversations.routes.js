// backend/routes/conversations.routes.js
import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { uploadAudio, uploadFile } from "../middleware/uploadFile.js";
import {
  getConversations,
  getMessages,
  sendMessage,
  sendAudioMessage,
  sendFileMessage,
} from "../controllers/conversations.controller.js";

const router = express.Router();

router.get("/", authMiddleware, getConversations);
router.get("/:id/messages", authMiddleware, getMessages);
router.post("/:id/messages", authMiddleware, sendMessage);
router.post(
  "/:id/audio",
  authMiddleware,
  uploadAudio.single("audio"),
  sendAudioMessage
);
router.post(
  "/:id/file",
  authMiddleware,
  uploadFile.single("file"),
  sendFileMessage
);

export default router;
