//groups.routes.js
import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { uploadFile } from "../middleware/uploadFile.js";
import {
  createGroup,
  addGroupMembers,
  removeGroupMembers,
  leaveGroup,
  updateGroupPicture,
  getGroupDetails,
  updateGroup,
  deleteGroup,
  getUserGroups,
  transferAdmin,
} from "../controllers/groups.controller.js";

const router = express.Router();

// Routes pour les groupes
router.get("/", authMiddleware, getUserGroups);
router.post("/", authMiddleware, createGroup);
router.get("/:id", authMiddleware, getGroupDetails);
router.patch("/:id", authMiddleware, updateGroup);
router.delete("/:id", authMiddleware, deleteGroup);
router.post("/:id/members", authMiddleware, addGroupMembers);
router.delete("/:id/members", authMiddleware, removeGroupMembers);
router.post("/:id/leave", authMiddleware, leaveGroup);
router.patch("/:id/admin", authMiddleware, transferAdmin);
router.post(
  "/:id/picture",
  authMiddleware,
  uploadFile.single("picture"),
  updateGroupPicture
);

export default router;