//backend/index.js
import express from "express";
import http from "http";
import dotenv from "dotenv";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "./bd/connectDB.js";
import { errorHandler } from "./middleware/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import testRoutes from "./routes/test.routes.js";
import usersRoutes from "./routes/users.routes.js";
import contactsRoutes from "./routes/contacts.routes.js";
import convRoutes from "./routes/conversations.routes.js";
import settingsRoutes from "./routes/settings.routes.js"; // <-- NEW
import groupRoutes from "./routes/groups.routes.js";


import { initSocket } from "./sockets/index.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

// --- Middlewares ---
// ✅ SOLUTION 1: Configurez Helmet pour autoriser les ressources cross-origin
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }, // ← AJOUT IMPORTANT
  })
);

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(cookieParser());
app.use(express.json({ limit: "10kb" }));

// --- Routes ---
app.use("/api/auth", authRoutes);
app.use("/api/test", testRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/contacts", contactsRoutes);
app.use("/api/conversations", convRoutes);
app.use("/api/settings", settingsRoutes); // <-- NEW
app.use("/api/groups", groupRoutes);


// --- Error handler ---
app.use(errorHandler);

// ✅ MIDDLEWARE SPÉCIFIQUE POUR LES UPLOADS
app.use("/uploads", (req, res, next) => {
  res.header(
    "Access-Control-Allow-Origin",
    process.env.CLIENT_URL || "http://localhost:5173"
  );
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Cross-Origin-Resource-Policy", "cross-origin"); // ← IMPORTANT
  next();
});

// --- Socket.IO ---
initSocket(server);

// --- Start server ---
const startServer = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

startServer();
