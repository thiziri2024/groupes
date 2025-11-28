// middleware/auth.js
// UNIFIED AUTH MIDDLEWARE - Works with JWT from your friend's system

import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { User } from "../models/User.model.js";

dotenv.config();

export const authMiddleware = async (req, res, next) => {
  try {
    let token = null;

    // 1) Check Authorization header
    const header = req.headers.authorization;
    if (header && header.startsWith("Bearer ")) {
      token = header.split(" ")[1];
    }
    // 2) Check cookies if JWT not found
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Token manquant" });
    }

    // 3) Verify and decode the token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4) Fetch the full user object from DB (useful for routes that need user data)
    const user = await User.findById(decoded.id).select("-password");
    
    if (!user) {
      return res.status(401).json({ success: false, message: "Utilisateur introuvable" });
    }

    // 5) Attach user info to request
    req.userId = decoded.id;
    req.userEmail = decoded.email;
    req.user = user; // Full user object (for compatibility with your existing routes)

    next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    return res.status(401).json({ success: false, message: "Token invalide ou expiré" });
  }
};

// Export as both named and default for compatibility
export default authMiddleware;