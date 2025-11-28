import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import * as usersController from "../controllers/users.controller.js";

const router = express.Router();

// search users
router.get("/search", authMiddleware, usersController.searchUsers);

// get current user profile
router.get("/profile/me", authMiddleware, usersController.getMyProfile);

// get any user profile
router.get("/profile/:userId", authMiddleware, usersController.getUserProfile);

// update current user profile
router.patch("/profile", authMiddleware, usersController.updateProfile);

// UPDATE PASSWORD
router.patch("/password", authMiddleware, usersController.updatePassword);

// EMAIL CHANGE ROUTES
router.post("/email/change", authMiddleware, usersController.initiateEmailChange);
router.post("/email/verify", authMiddleware, usersController.verifyEmailChange);

// STATUS ROUTES
router.patch("/status", authMiddleware, usersController.updateUserStatus);
router.get(
  "/contacts/status",
  authMiddleware,
  usersController.getContactsStatus
);

export default router;