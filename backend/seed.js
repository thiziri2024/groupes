// backend/seed.js
import mongoose from "mongoose";
import dotenv from "dotenv";

// Import de tes modèles


import { User } from "./models/User.model.js";
import { Conversations } from "./models/Conversation.model.js";
import { Message } from "./models/Message.model.js";
import { Calls } from "./models/Call.model.js";
import { Contacts } from "./models/Contact.model.js";
import { Media } from "./models/Media.model.js";
import { Notifications } from "./models/Notification.model.js";
import { ParticipantsCall } from "./models/ParticipantsCall.model.js";
import { Reaction } from "./models/Reaction.model.js";
import { UserSettings } from "./models/UserSettings.model.js";


dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

const connectDB = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Connected");
  } catch (error) {
    console.error("❌ MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

const seedData = async () => {
  try {
    // 1. Users
    const user = await User.create({
      email: "tempuser@example.com",
      password: "123456",
      nom: "Doe",
      prénom: "John",
      numero: "1234567890",
    });

    // 2. Conversations
    const conversation = await Conversations.create({
      type: "privée",
      participants: [user._id],
    });

    // 3. Messages
    const message = await Message.create({
      id_conversation: conversation._id,
      id_sender: user._id,
      typeMessage: "text",
      content: "Message temporaire",
    });

    // 4. Calls
    const call = await Calls.create({
      id_conversation: conversation._id,
      id_caller: user._id,
      id_receiver: user._id,
      typeCall: "audio",
    });

    // 5. Contacts
    const contact = await Contacts.create({
      id_user: user._id,
      contactId: user._id,
    });

    // 6. Media
    const media = await Media.create({
      id_message: message._id,
      typeMedia: "image",
      url: "https://via.placeholder.com/150",
    });

    // 7. Notifications
    const notification = await Notifications.create({
      id_user: user._id,
      type: "message",
      id_message: message._id,
    });

    // 8. ParticipantsCall
    const participantCall = await ParticipantsCall.create({
      id_call: call._id,
      id_user: user._id,
    });

    // 9. Reaction
    const reaction = await Reaction.create({
      id_message: message._id,
      id_user: user._id,
      content: "👍",
    });

    // 10. UserSettings
    const userSettings = await UserSettings.create({
      id_user: user._id,
    });

    console.log("✅ Toutes les collections ont été peuplées temporairement !");
    process.exit(0);
  } catch (error) {
    console.error("❌ Erreur lors du seed :", error);
    process.exit(1);
  }
};

const run = async () => {
  await connectDB();
  await seedData();
};

run();
