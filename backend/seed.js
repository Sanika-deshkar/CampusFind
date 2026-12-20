import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Item from "./models/Item.js";

dotenv.config();

const ensureUser = async (email, password, role, name) => {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({ name, email: email.toLowerCase(), password, role });
  } else {
    let changed = false;
    if (user.role !== role) {
      user.role = role;
      changed = true;
    }
    if (!user.name && name) {
      user.name = name;
      changed = true;
    }
    if (changed) await user.save();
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
  const admin = await ensureUser(
    process.env.SEED_ADMIN_EMAIL,
    process.env.SEED_ADMIN_PASSWORD,
    "admin",
    process.env.SEED_ADMIN_NAME || "Campus Admin"
  );
  const student = await ensureUser(
    process.env.SEED_STUDENT_EMAIL,
    process.env.SEED_STUDENT_PASSWORD,
    "student",
    process.env.SEED_STUDENT_NAME || "Campus Student"
  );

  const sampleItems = [
    {
      type: "found",
      category: "Electronics",
      title: "Black wireless headphones",
      description: "Found near the library entrance in a small zippered pouch.",
      location: "Library entrance",
      owner: admin._id
    },
    {
      type: "lost",
      category: "Books",
      title: "Blue calculus textbook",
      description: "Name written inside the front cover. Contains sticky notes in Chapter 4.",
      location: "Science building",
      owner: student._id
    },
    {
      type: "found",
      category: "Accessories",
      title: "Silver wristwatch",
      description: "Metal strap wristwatch left on a bench outside the auditorium.",
      location: "Main auditorium courtyard",
      owner: admin._id
    },
    {
      type: "lost",
      category: "Documents",
      title: "Student ID card holder",
      description: "Clear plastic lanyard sleeve with a navy campus strap.",
      location: "Cafeteria second floor",
      owner: student._id
    },
    {
      type: "found",
      category: "Clothing",
      title: "Dark green denim jacket",
      description: "Left hanging on a chair after the afternoon lab session.",
      location: "Computer Lab B2",
      owner: admin._id
    },
    {
      type: "found",
      category: "Electronics",
      title: "USB-C laptop charger",
      description: "65W matte black charger found plugged near the reading tables.",
      location: "Central library 2nd floor",
      owner: admin._id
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
