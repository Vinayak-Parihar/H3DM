import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URL) {
      throw new Error("MONGODB_URL is not defined in environment variables");
    }
    // dbName option instead of appending "/db" so Atlas URLs with "?query" still work
    const connectionInstance = await mongoose.connect(process.env.MONGODB_URL, {
      dbName: DB_NAME,
    });
    console.log(`\n MongoDB connected! DB Host: ${connectionInstance.connection.host}`);
  } catch (error) {
    console.log("Mongo connection failed:", error);
    process.exit(1);
  }
};

export default connectDB;
