import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Item from "../models/Item.js";
import Claim from "../models/Claim.js";

dotenv.config();

const sync = async () => {
  await connectDB();
  await Promise.all([User.syncIndexes(), Item.syncIndexes(), Claim.syncIndexes()]);
  console.log("MongoDB indexes synchronized for User, Item, and Claim.");
};

try {
  await sync();
} catch (err) {
  console.error(`Index sync failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
