// Usage: npm run create-admin -- <username> <password> ["Full Name"]
import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const [username, password, fullName = "Administrator"] = process.argv.slice(2);
if (!username || !password || password.length < 8) {
  console.error('Usage: npm run create-admin -- <username> <password (min 8 chars)> ["Full Name"]');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const existing = await User.findOne({ username: username.toLowerCase() });
if (existing) {
  existing.role = "admin";
  existing.password = password;
  await existing.save();
  console.log(`Updated ${existing.username}: now an admin with the new password.`);
} else {
  await User.create({ username, password, fullName, role: "admin" });
  console.log(`Created admin ${username.toLowerCase()}.`);
}
await mongoose.disconnect();
