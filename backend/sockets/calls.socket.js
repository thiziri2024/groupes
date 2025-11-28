// backend/sockets/calls.socket.js
import { Call, Conversation, Message, User } from "../models/importBdd.js";

export default (socket, io, onlineUsers) => {
  // ------------------------------
  // CALL OFFER
  // ------------------------------
  socket.on("call:offer", async ({ from, to, offer, typeCall = "video", conversationId }) => {
    try {
      console.log("📞 Offre d'appel reçue:", { from, to, typeCall, conversationId });

      // Create call record
      const call = new Call({
        id_conversation: conversationId,
        id_caller: from,
        id_receiver: to,
        typeCall,
        status: "ongoing",
        createdAt: new Date()
      });
      await call.save();

      const toSocket = onlineUsers.get(to);
      
      if (toSocket) {
        // Get caller info
        const caller = await User.findById(from).select("nom prénom");
        
        // Send incoming call notification
        io.to(toSocket).emit("call:incoming", { 
          from, 
          to, 
          offer, 
          callId: call._id, 
          typeCall,
          fromName: caller ? `${caller.prénom} ${caller.nom}` : "Utilisateur"
        });

        console.log("✅ Notification d'appel envoyée à:", to);
      } else {
        // User offline - mark as missed
        console.log("❌ Utilisateur hors ligne:", to);
        await Call.findByIdAndUpdate(call._id, { 
          status: "missed", 
          endTime: new Date(), 
          duration: 0 
        });

        // ✅ Create system message and emit in real-time
        const callTypeText = typeCall === "audio" ? "audio" : "vidéo";
        const sysMsg = new Message({
          id_conversation: conversationId,
          id_sender: from,
          content: `📞 Appel ${callTypeText} manqué`,
          typeMessage: "system",
          time: new Date()
        });
        await sysMsg.save();
        await sysMsg.populate("id_sender", "_id username nom prénom profilePic email");
        
        await Conversation.findByIdAndUpdate(conversationId, { 
          lastMessage: sysMsg._id, 
          lastActivity: Date.now() 
        });

        // ✅ EMIT MESSAGE TO CALLER IN REAL-TIME
        const callerSocket = onlineUsers.get(from);
        if (callerSocket) {
          io.to(callerSocket).emit("message:receive", {
            message: sysMsg,
            conversationId: conversationId,
          });
          console.log(`📤 Message "appel ${callTypeText} manqué" envoyé au demandeur`);
        }

        // ✅ NOTIFY CALLER THAT USER IS OFFLINE
        if (callerSocket) {
          io.to(callerSocket).emit("call:user_offline", { 
            callId: call._id,
            userId: to,
            callType: typeCall // NEW: Pass call type to frontend
          });
          console.log(`📤 Notification "utilisateur hors ligne" envoyée à l'appelant`);
        }
      }

      // Confirm call creation to caller
      socket.emit("call:created", { callId: call._id });
      
    } catch (err) {
      console.error("❌ call:offer error:", err);
      socket.emit("call:error", { error: "Failed to create call" });
    }
  });

  // ------------------------------
  // ANSWER CALL
  // ------------------------------
  socket.on("call:answer", async ({ to, answer, callId }) => {
    try {
      console.log("✅ Réponse à l'appel:", { callId, to });

      if (callId) {
        await Call.findByIdAndUpdate(callId, { 
          status: "answered", 
          startTime: new Date() 
        });
      }

      const callerSocket = onlineUsers.get(to);
      if (callerSocket) {
        io.to(callerSocket).emit("call:answered", { callId, answer });
        console.log("✅ Réponse envoyée au demandeur");
      }
    } catch (err) {
      console.error("❌ call:answer error:", err);
    }
  });

  // ------------------------------
  // EXCHANGE ICE CANDIDATES
  // ------------------------------
  socket.on("call:ice", ({ to, candidate }) => {
    const sId = onlineUsers.get(to);
    if (sId) {
      io.to(sId).emit("call:ice", { candidate });
    }
  });

  // ------------------------------
  // REJECT CALL
  // ------------------------------
  socket.on("call:reject", async ({ callId, rejectedBy }) => {
    try {
      console.log("❌ Appel refusé:", { callId, rejectedBy });

      if (!callId) return;
      
      const call = await Call.findById(callId);
      if (!call) return;

      await Call.findByIdAndUpdate(callId, { 
        status: "rejected", 
        endTime: new Date(),
        duration: 0
      });

      // Notify both parties
      const callerSocket = onlineUsers.get(call.id_caller.toString());
      const receiverSocket = onlineUsers.get(call.id_receiver.toString());
      
      if (callerSocket) {
        io.to(callerSocket).emit("call:rejected", { callId });
      }
      if (receiverSocket) {
        io.to(receiverSocket).emit("call:rejected", { callId });
      }

      // ✅ Create system message and emit in real-time
      const callTypeText = call.typeCall === "audio" ? "audio" : "vidéo";
      const sysMsg = new Message({
        id_conversation: call.id_conversation,
        id_sender: rejectedBy || call.id_receiver,
        content: `📞 Appel ${callTypeText} refusé`,
        typeMessage: "system",
        time: new Date()
      });
      await sysMsg.save();
      await sysMsg.populate("id_sender", "_id username nom prénom profilePic email");
      
      await Conversation.findByIdAndUpdate(call.id_conversation, { 
        lastMessage: sysMsg._id, 
        lastActivity: Date.now() 
      });

      // ✅ EMIT MESSAGE TO BOTH USERS IN REAL-TIME
      const conversation = await Conversation.findById(call.id_conversation);
      if (conversation) {
        conversation.participants.forEach((pid) => {
          const sId = onlineUsers.get(pid.toString());
          if (sId) {
            io.to(sId).emit("message:receive", {
              message: sysMsg,
              conversationId: call.id_conversation,
            });
            console.log(`📤 Message "appel ${callTypeText} refusé" envoyé à user ${pid}`);
          }
        });
      }

      console.log("✅ Appel marqué comme refusé");

    } catch (err) {
      console.error("❌ call:reject error:", err);
    }
  });

  // ------------------------------
  // END CALL
  // ------------------------------
  socket.on("call:end", async ({ callId, endedBy }) => {
    try {
      console.log("📴 Fin d'appel:", { callId, endedBy });

      if (!callId) return;
      
      const call = await Call.findById(callId);
      if (!call) return;

      const endTime = new Date();
      const duration = call.startTime 
        ? Math.floor((endTime - call.startTime) / 1000) 
        : 0;
      
      const newStatus = call.status === "ongoing" ? "missed" : "completed";

      await Call.findByIdAndUpdate(callId, { 
        status: newStatus, 
        endTime, 
        duration 
      });

      // Notify both parties
      const callerSocket = onlineUsers.get(call.id_caller.toString());
      const receiverSocket = onlineUsers.get(call.id_receiver.toString());
      
      if (callerSocket) {
        io.to(callerSocket).emit("call:ended", { callId, endedBy });
      }
      if (receiverSocket) {
        io.to(receiverSocket).emit("call:ended", { callId, endedBy });
      }

      // ✅ Create system message and emit to conversation
      let sysMsg;
      
      if (newStatus === "missed") {
        const callTypeText = call.typeCall === "audio" ? "audio" : "vidéo";
        sysMsg = new Message({
          id_conversation: call.id_conversation,
          id_sender: call.id_caller,
          content: `📞 Appel ${callTypeText} manqué`,
          typeMessage: "system",
          time: new Date()
        });
      } else if (duration > 0) {
        // Format duration
        const formatDuration = (seconds) => {
          const mins = Math.floor(seconds / 60);
          const secs = seconds % 60;
          return `${mins}:${secs.toString().padStart(2, '0')}`;
        };

        const callTypeText = call.typeCall === "audio" ? "audio" : "vidéo";
        sysMsg = new Message({
          id_conversation: call.id_conversation,
          id_sender: call.id_caller,
          content: `📞 Appel ${callTypeText} terminé (${formatDuration(duration)})`,
          typeMessage: "system",
          time: new Date()
        });
      }

      if (sysMsg) {
        await sysMsg.save();
        await sysMsg.populate("id_sender", "_id username nom prénom profilePic email");
        
        await Conversation.findByIdAndUpdate(call.id_conversation, { 
          lastMessage: sysMsg._id, 
          lastActivity: Date.now() 
        });

        // ✅ EMIT MESSAGE TO BOTH USERS IN REAL-TIME
        const conversation = await Conversation.findById(call.id_conversation);
        if (conversation) {
          conversation.participants.forEach((pid) => {
            const sId = onlineUsers.get(pid.toString());
            if (sId) {
              io.to(sId).emit("message:receive", {
                message: sysMsg,
                conversationId: call.id_conversation,
              });
              console.log(`📤 Message système envoyé à user ${pid}`);
            }
          });
        }
      }

      console.log("✅ Appel terminé avec succès");

    } catch (err) {
      console.error("❌ call:end error:", err);
    }
  });
};