import dns from "node:dns";
import mongoose from "mongoose";
import { config } from "../config/app.config";

// Fix Windows DNS SRV lookup issues for MongoDB Atlas
try {
  dns.setServers(["8.8.8.8", "8.8.4.4"]);
} catch (e) {
  console.warn("Could not set custom DNS servers:", e);
}

const connectDatabase = async () => {
  try {
    await mongoose.connect(config.MONGO_URI);
    console.log("Connected to Mongo database");
  } catch (error) {
    console.log("Error connecting to Mongo database:", error);
    process.exit(1);
  }
};

export default connectDatabase;
