/* Creates (or resets) an owner account:  npm run admin:create -- "Full Name" email password */
import { connectDb, disconnectDb } from "../src/db.js";
import mongoose from "mongoose";
import { Setting } from "../src/models/Setting.js";
import { User } from "../src/models/User.js";

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) {
  console.error('Usage: npm run admin:create -- "Full Name" email@example.com a-password-of-8+-characters');
  process.exit(1);
}
await connectDb();
let owner = await User.findOne({ email: email.toLowerCase() });
if (!owner) {
  const farmId = new mongoose.Types.ObjectId();
  owner = new User({ farmId, name, email, role: "owner" });
  await Setting.create({ farmId, key: "farm", farmName: "Sandhu Farm", ownerName: name });
}
owner.role = "owner";
owner.active = true;
await owner.setPassword(password);
await owner.save();
console.log(`Owner ready: ${owner.email}`);
await disconnectDb();
