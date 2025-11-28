// backend/services/users.service.js
import { User } from "../models/User.model.js";
import { Contact } from "../models/Contact.model.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { getOnlineUsers } from "../sockets/index.js";

export const searchUsers = async (query) => {
  try {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const searchRegex = new RegExp(query.trim(), "i");
    const users = await User.find(
      {
        $or: [
          { nom: searchRegex },
          { prénom: searchRegex },
          { email: searchRegex },
          { username: searchRegex },
        ],
        isVerified: true,
      },
      "nom prénom email profilePic status username"
    ).limit(20);

    return users;
  } catch (error) {
    console.error("Error searching users:", error);
    throw error;
  }
};

export const getUserById = async (userId) => {
  try {
    const user = await User.findById(userId).select(
      "-password -resetPasswordToken -resetPasswordExpiresAt -verificationToken -verificationTokenExpiresAt"
    );
    if (!user) {
      throw new Error("User not found");
    }
    return user;
  } catch (error) {
    console.error("Error getting user by ID:", error);
    throw error;
  }
};

export const updateUserProfile = async (userId, updateData) => {
  try {
    const allowedFields = [
      "nom",
      "prénom",
      "username",
      "bio",
      "profilePic",
      "dateOfBirth",
      "status",
    ];

    const filteredUpdate = {};
    Object.keys(updateData).forEach((key) => {
      if (allowedFields.includes(key)) {
        filteredUpdate[key] = updateData[key];
      }
    });

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      filteredUpdate,
      { new: true, runValidators: true }
    ).select("-password -resetPasswordToken -resetPasswordExpiresAt");

    if (!updatedUser) {
      throw new Error("User not found");
    }

    return updatedUser;
  } catch (error) {
    console.error("Error updating user profile:", error);
    throw error;
  }
};

export const updateUserPassword = async (userId, currentPassword, newPassword) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isCurrentPasswordValid) {
      throw new Error("Current password is incorrect");
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedNewPassword;
    await user.save();

    return { success: true };
  } catch (error) {
    console.error("Error updating password:", error);
    throw error;
  }
};

export const updateUserStatus = async (userId, status) => {
  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { status },
      { new: true }
    ).select("-password");

    if (!user) {
      throw new Error("User not found");
    }

    return user;
  } catch (error) {
    console.error("Error updating user status:", error);
    throw error;
  }
};

export const getContactsStatus = async (userId) => {
  try {
    console.log(`🔍 Fetching contacts status for user: ${userId}`);
    
    // Get user's accepted contacts with proper filtering for null contactId
    const contacts = await Contact.find({
      id_user: userId,
      status: "accepted",
      contactId: { $ne: null } // ✅ EXCLUDE CONTACTS WITH NULL contactId
    }).populate({
      path: "contactId",
      select: "nom prénom profilePic status email username",
      match: { _id: { $ne: null } } // ✅ EXCLUDE DELETED USERS
    });

    console.log(`📱 Found ${contacts.length} valid contacts`);

    // Filter out contacts where contactId is null after population
    const validContacts = contacts.filter(contact => 
      contact.contactId && contact.contactId._id
    );

    console.log(`✅ After filtering: ${validContacts.length} valid contacts with user data`);

    // Get online users from socket
    const onlineUsers = getOnlineUsers();
    console.log(`🌐 Online users: ${Array.from(onlineUsers).join(', ') || 'None'}`);

    const contactsWithStatus = validContacts.map(contact => {
      const isOnline = onlineUsers.has(contact.contactId._id.toString());
      const userStatus = isOnline ? "En ligne" : (contact.contactId.status || "Hors ligne");
      
console.log(`👤 ${contact.contactId.prénom} ${contact.contactId.nom} (@${contact.contactId.username}): ${userStatus}`);      
      return {
        user: contact.contactId,
        status: userStatus,
        isOnline,
        lastSeen: new Date()
      };
    });

    console.log(`🎯 Final contacts with status: ${contactsWithStatus.length}`);
    return contactsWithStatus;
  } catch (error) {
    console.error("❌ Error getting contacts status:", error);
    throw error;
  }
};

export const initiateEmailChange = async (userId, currentPassword, newEmail) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new Error("Current password is incorrect");
    }

    const existingUser = await User.findOne({ email: newEmail });
    if (existingUser) {
      throw new Error("Email already in use");
    }

    const otp = crypto.randomBytes(3).toString('hex').toUpperCase();
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');

    user.pendingEmail = newEmail;
    user.emailChangeToken = otpHash;
    user.emailChangeTokenExpiresAt = Date.now() + 30 * 60 * 1000; // 30 minutes
    await user.save();

    return { otp };
  } catch (error) {
    console.error("Error initiating email change:", error);
    throw error;
  }
};

export const verifyEmailChange = async (userId, code) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    if (!user.emailChangeToken || !user.emailChangeTokenExpiresAt) {
      throw new Error("No pending email change request");
    }

    if (Date.now() > user.emailChangeTokenExpiresAt) {
      user.pendingEmail = null;
      user.emailChangeToken = null;
      user.emailChangeTokenExpiresAt = null;
      await user.save();
      throw new Error("Email change token expired");
    }

    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    if (codeHash !== user.emailChangeToken) {
      throw new Error("Invalid verification code");
    }

    const oldEmail = user.email;
    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailChangeToken = null;
    user.emailChangeTokenExpiresAt = null;
    await user.save();

    return {
      message: "Email updated successfully",
      oldEmail,
      newEmail: user.email
    };
  } catch (error) {
    console.error("Error verifying email change:", error);
    throw error;
  }
};