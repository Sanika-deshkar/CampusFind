import mongoose from "mongoose";

const connectDB = async (mongoUri) => {
  const uri = mongoUri || process.env.MONGO_URI || "mongodb://127.0.0.1:27017/campusfind";
  await mongoose.connect(uri);
  return mongoose.connection;
};

export default connectDB;
