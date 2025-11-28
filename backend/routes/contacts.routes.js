import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import {
  sendRequest,
  respondRequest,
  getContacts,
} from "../controllers/contact.controller.js";

const router = express.Router();

// Envoyer une invitation
router.post("/request", authMiddleware, sendRequest);

// Accepter / Refuser invitation
router.post("/respond", authMiddleware, respondRequest);

// Récupérer contacts + invitations
router.get("/", authMiddleware, getContacts);

export default router;
