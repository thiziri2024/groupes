//conversations.service.js
import { Conversation, Message } from "../models/importBdd.js";

export const getConversationById = async (convId) => {
  return await Conversation.findById(convId)
    .populate("participants", "_id username nom prénom profilePic email");
};

export const getUserConversations = async (userId) => {
  return await Conversation.find({ participants: userId })
    .populate("participants", "_id username nom prénom profilePic status email")
    .populate("lastMessage")
    .sort({ lastActivity: -1 });
};

export const getOrCreateConversation = async (userId, otherUserId) => {
  if (!otherUserId) throw { status: 400, message: "otherUserId missing" };

  let conv = await Conversation.findOne({
    isGroup: false,
    participants: { $all: [userId, otherUserId] }
  })
  .where("participants")
  .size(2)
  .populate("participants", "_id username nom prénom profilePic status email");

  if (!conv) {
    conv = await Conversation.create({
      isGroup: false,
      participants: [userId, otherUserId],
      createdBy: userId
    });

    conv = await Conversation.findById(conv._id)
      .populate("participants", "_id username nom prénom profilePic status email");
  }

  return conv;
};

export const getMessages = async (conversationId, limit = 50, skip = 0) => {
  const msgs = await Message.find({ id_conversation: conversationId })
    .sort({ time: -1 })
    .limit(parseInt(limit))
    .skip(parseInt(skip))
    .populate("id_sender", "_id username nom prénom profilePic email");

  return msgs.reverse(); // oldest first
};

export const sendMessage = async (conversationId, senderId, content, typeMessage = "text") => {
  if (!content) throw { status: 400, message: "Message content empty" };

  const msg = new Message({
    id_conversation: conversationId,
    id_sender: senderId,
    content,
    typeMessage
  });

  await msg.save();
  await msg.populate("id_sender", "_id username nom prénom profilePic email");

  await Conversation.findByIdAndUpdate(conversationId, {
    lastMessage: msg._id,
    lastActivity: Date.now()
  });

  return msg;
};
