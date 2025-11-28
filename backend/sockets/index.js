// backend/sockets/index.js
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { Message } from "../models/Message.model.js";
import { Conversation } from "../models/Conversation.model.js";
import { Contact } from "../models/Contact.model.js";
import callsSocket from "./calls.socket.js";

let io;
const onlineUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // userId -> Set of socketIds (for multiple tabs)

export const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // ✅ AUTHENTICATION MIDDLEWARE
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      console.log("🔐 Socket auth - Token:", token ? "PRÉSENT" : "ABSENT");

      if (!token) {
        console.log("❌ Socket rejected: no token");
        return next(new Error("Authentication error: No token"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userEmail = decoded.email;
      console.log("✅ Socket authenticated for user:", decoded.id);
      next();
    } catch (err) {
      console.error("❌ Socket auth error:", err.message);
      next(new Error("Authentication error: Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log("✅ User connected:", socket.userId, "Socket ID:", socket.id);

    // ------------------------------
    // IMPROVED ONLINE USERS TRACKING
    // ------------------------------
    const userId = socket.userId.toString();
    
    // Track multiple sockets per user (for multiple tabs)
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);
    
    // Only mark as online if first connection for this user
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, socket.id);
      console.log(`📱 User ${userId} is now ONLINE (socket: ${socket.id})`);

      // Broadcast to all users that this user is online
      io.emit("user:status", { 
        userId, 
        status: "online",
        socketId: socket.id 
      });
    }

    // Handle explicit online status
    socket.on("user:online", (userData) => {
      const uid = userData || socket.userId;
      if (!onlineUsers.has(uid.toString())) {
        onlineUsers.set(uid.toString(), socket.id);
        console.log(`📱 User ${uid} explicitly set to ONLINE`);
        
        io.emit("user:status", { 
          userId: uid, 
          status: "online" 
        });
      }
    });

    // Handle explicit logout
    socket.on("user:logout", (logoutUserId) => {
      const uid = logoutUserId || socket.userId;
      console.log(`🚪 User ${uid} explicitly logging out`);
      
      onlineUsers.delete(uid.toString());
      userSockets.delete(uid.toString());
      
      io.emit("user:status", { 
        userId: uid, 
        status: "offline",
        reason: "explicit_logout"
      });
    });

    // Handle manual status changes
    socket.on("user:status:update", ({ status }) => {
      const userId = socket.userId;
      console.log(`🔄 User ${userId} updating status to: ${status}`);
      
      io.emit("user:status", { 
        userId, 
        status: status.toLowerCase() 
      });
    });

    // IMPROVED DISCONNECT HANDLER
    socket.on("disconnect", (reason) => {
      console.log(`🔌 User ${userId} disconnected:`, reason, "Socket:", socket.id);
      
      // Remove this specific socket from user's sockets
      if (userSockets.has(userId)) {
        const userSocketSet = userSockets.get(userId);
        userSocketSet.delete(socket.id);
        
        // If no more sockets for this user, mark as offline
        if (userSocketSet.size === 0) {
          userSockets.delete(userId);
          onlineUsers.delete(userId);
          console.log(`📱 User ${userId} is now OFFLINE (all sockets closed)`);
          
          // Broadcast offline status to ALL connected clients
          io.emit("user:status", { 
            userId, 
            status: "offline",
            reason: reason || "disconnected"
          });
        } else {
          console.log(`📱 User ${userId} still has ${userSocketSet.size} active connections`);
        }
      }

      console.log("🔌 User disconnected:", socket.userId, "Socket:", socket.id);
    });


    // Dans la connexion socket, ajouter:
socket.on("group:join", (groupId) => {
  socket.join(groupId);
  console.log(`Socket ${socket.id} joined group ${groupId}`);
});

socket.on("group:leave", (groupId) => {
  socket.leave(groupId);
});



    // ------------------------------
    // FRIEND / INVITATION EVENTS
    // ------------------------------
    socket.on("sendInvitation", async ({ fromId, toId }) => {
      try {
        console.log("🤝 Sending invitation:", { fromId, toId });

        const existingContact = await Contact.findOne({
          id_user: fromId,
          contactId: toId,
        });

        if (existingContact) {
          console.log("❌ Invitation already exists");
          return socket.emit("invitation:error", {
            message: "Invitation déjà envoyée",
          });
        }

        const contact = await Contact.create({
          id_user: fromId,
          contactId: toId,
          status: "pending",
        });

        await contact.populate("id_user", "nom prénom profilePic");

        const toSocket = onlineUsers.get(toId.toString());
        if (toSocket) {
          io.to(toSocket).emit("receiveInvitation", contact);
          console.log(`📤 Invitation sent to user ${toId}`);
        }

        socket.emit("invitation:sent", { contact });
      } catch (err) {
        console.error("❌ sendInvitation error:", err);
        socket.emit("invitation:error", { message: "Erreur envoi invitation" });
      }
    });

    socket.on("acceptInvitation", async ({ contactId }) => {
      try {
        console.log("✅ Accepting invitation:", contactId);

        const contact = await Contact.findById(contactId);
        if (!contact) {
          console.log("❌ Contact not found:", contactId);
          return socket.emit("invitation:error", {
            message: "Invitation introuvable",
          });
        }

        contact.status = "accepted";
        await contact.save();

        // ✅ CHECK IF CONVERSATION EXISTS
        let conversation = await Conversation.findOne({
          type: "privée",
          participants: {
            $all: [contact.id_user, contact.contactId],
            $size: 2,
          },
        });

        // ✅ CREATE CONVERSATION ONLY IF IT DOESN'T EXIST
        if (!conversation) {
          conversation = await Conversation.create({
            type: "privée",
            participants: [contact.id_user, contact.contactId],
            createdBy: contact.id_user,
          });
          console.log("✅ New conversation created:", conversation._id);
        } else {
          console.log("✅ Existing conversation reused:", conversation._id);
        }

        // Create reciprocal contact
        const reciprocalContact = await Contact.findOne({
          id_user: contact.contactId,
          contactId: contact.id_user,
        });

        if (!reciprocalContact) {
          await Contact.create({
            id_user: contact.contactId,
            contactId: contact.id_user,
            status: "accepted",
          });
          console.log("✅ Reciprocal contact created");
        }

        // Notify both users
        const fromSocket = onlineUsers.get(contact.id_user.toString());
        const toSocket = onlineUsers.get(contact.contactId.toString());

        if (fromSocket) {
          io.to(fromSocket).emit("invitationAccepted", {
            contact,
            conversation,
          });
          console.log(`📤 Notification sent to requester: ${contact.id_user}`);
        }

        if (toSocket) {
          io.to(toSocket).emit("invitationAccepted", {
            contact,
            conversation,
          });
          console.log(`📤 Notification sent to receiver: ${contact.contactId}`);
        }
      } catch (err) {
        console.error("❌ acceptInvitation error:", err);
        socket.emit("invitation:error", {
          message: "Erreur acceptation invitation",
        });
      }
    });

    socket.on("declineInvitation", async ({ contactId }) => {
      try {
        console.log("❌ Declining invitation:", contactId);

        const contact = await Contact.findById(contactId);
        if (contact) {
          await Contact.findByIdAndDelete(contactId);
          console.log("🗑️ Invitation deleted:", contactId);

          // Notify requester
          const fromSocket = onlineUsers.get(contact.id_user.toString());
          if (fromSocket) {
            io.to(fromSocket).emit("invitationDeclined", { contactId });
            console.log(`📤 Decline notified to: ${contact.id_user}`);
          }
        }
      } catch (err) {
        console.error("❌ declineInvitation error:", err);
        socket.emit("invitation:error", { message: "Erreur refus invitation" });
      }
    });

    // ------------------------------
    // MESSAGING EVENTS
    // ------------------------------
    socket.on("joinConversation", (conversationId) => {
      socket.join(conversationId);
      console.log(`Socket ${socket.id} joined conversation ${conversationId}`);
    });

    socket.on("leaveConversation", (conversationId) => {
      socket.leave(conversationId);
    });

    socket.on(
      "message:send",
      async ({ conversationId, senderId, content, typeMessage = "text" }) => {
        try {
          console.log("📨 Message received:", {
            conversationId,
            senderId,
            content,
          });

          const conversation = await Conversation.findById(conversationId);
          if (!conversation || !conversation.participants.includes(senderId)) {
            return socket.emit("message:error", {
              error: "Not allowed to send message",
            });
          }

          const msg = new Message({
            id_conversation: conversationId,
            id_sender: senderId,
            content,
            typeMessage,
          });

          await msg.save();
          await msg.populate(
            "id_sender",
            "_id username nom prénom profilePic email"
          );

          await Conversation.findByIdAndUpdate(conversationId, {
            lastMessage: msg._id,
            lastActivity: Date.now(),
          });

          // Notify all participants online
          conversation.participants.forEach((pid) => {
            const sId = onlineUsers.get(pid.toString());
            if (sId) {
              io.to(sId).emit("message:receive", {
                message: msg,
                conversationId,
              });
              console.log(`📤 Message sent to user ${pid}`);
            }
          });
        } catch (err) {
          console.error("❌ message:send error:", err);
          socket.emit("message:error", { error: "Message send failed" });
        }
      }
    );

    // Typing indicators
    socket.on("typing:start", (data) => {
      console.log("⌨️ Typing start reçu:", data);
      socket.to(data.conversationId).emit("typing:start", {
        userId: data.userId,
        conversationId: data.conversationId,
      });
    });

    socket.on("typing:stop", (data) => {
      console.log("💤 Typing stop reçu:", data);
      socket.to(data.conversationId).emit("typing:stop", {
        userId: data.userId,
        conversationId: data.conversationId,
      });
    });


// ------------------------------
// GROUP EVENTS
// ------------------------------
socket.on("group:join", (groupId) => {
  socket.join(groupId);
  console.log(`Socket ${socket.id} joined group ${groupId}`);
});

socket.on("group:leave", (groupId) => {
  socket.leave(groupId);
});

// Événement pour créer un groupe
socket.on("group:create", async (groupData) => {
  try {
    const { groupName, participantIds, createdBy } = groupData;
    
    const allParticipants = [...new Set([createdBy, ...participantIds])];

    const group = new Conversation({
      type: "groupe",
      participants: allParticipants,
      groupName: groupName.trim(),
      createdBy: createdBy,
      lastActivity: new Date(),
    });

    await group.save();

    const populatedGroup = await Conversation.findById(group._id)
      .populate("participants", "nom prénom profilePic email")
      .populate("createdBy", "nom prénom profilePic");

    // Notifier tous les participants
    allParticipants.forEach(participantId => {
      const participantSocket = onlineUsers.get(participantId.toString());
      if (participantSocket) {
        io.to(participantSocket).emit("group:created", {
          group: populatedGroup,
        });
      }
    });

  } catch (err) {
    console.error("❌ Erreur socket group:create:", err);
    socket.emit("group:error", { message: "Erreur création groupe" });
  }
});

    // ------------------------------
    // ✅ INITIALIZE CALL HANDLERS
    // ------------------------------
    callsSocket(socket, io, onlineUsers);
  });
};

// Helper function to get online users (for API routes)
export const getOnlineUsers = () => {
  return new Set(onlineUsers.keys());
};

export const getIO = () => {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
};