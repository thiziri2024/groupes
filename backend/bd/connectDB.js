// bd/connectDB.js
import mongoose from "mongoose";

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    console.log("mongo_uri:", uri ? "[FOUND]" : "[MISSING]");
    if (!uri) throw new Error("MONGO_URI missing in .env");

    // node js driver version 4  connection — no deprecated options
    const conn = await mongoose.connect(uri);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("Error connecting to MongoDB:", error.message);
    process.exit(1);
  }
};
