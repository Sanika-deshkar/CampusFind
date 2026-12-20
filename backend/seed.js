import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Item from "./models/Item.js";

dotenv.config();

const ensureUser = async (email, password, role) => {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({ email: email.toLowerCase(), password, role });
  } else if (user.role !== role) {
    user.role = role;
    await user.save();
  }
  return user;
};

const seed = async () => {
  const requiredKeys = [
    "SEED_ADMIN_EMAIL",
    "SEED_ADMIN_PASSWORD",
    "SEED_STUDENT_EMAIL",
    "SEED_STUDENT_PASSWORD"
  ];
  const missingKeys = requiredKeys.filter((key) => !process.env[key]);
  if (missingKeys.length) throw new Error(`Missing seed settings: ${missingKeys.join(", ")}`);
  if (process.env.SEED_ADMIN_EMAIL.toLowerCase() === process.env.SEED_STUDENT_EMAIL.toLowerCase()) {
    throw new Error("Seed admin and student emails must be different");
  }

  await connectDB();
  const admin = await ensureUser(process.env.SEED_ADMIN_EMAIL, process.env.SEED_ADMIN_PASSWORD, "admin");
  const student = await ensureUser(process.env.SEED_STUDENT_EMAIL, process.env.SEED_STUDENT_PASSWORD, "student");

  const sampleItems = [
    {
      type: "found",
      category: "Electronics",
      title: "Black wireless headphones",
      description: "Found near the library entrance.",
      location: "Library entrance",
      owner: admin._id
    },
    {
      type: "lost",
      category: "Books",
      title: "Blue calculus textbook",
      description: "Name written inside the front cover.",
      location: "Science building",
      owner: student._id
    }
  ];

  for (const item of sampleItems) {
    await Item.findOneAndUpdate(
      { owner: item.owner, type: item.type, title: item.title },
      { $setOnInsert: item },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log("Seed data is ready.");
};

try {
  await seed();
} catch (err) {
  console.error(`Seed failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
