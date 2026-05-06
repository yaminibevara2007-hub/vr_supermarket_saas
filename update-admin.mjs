import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

let uri = process.env.MONGODB_URI;
if (!uri) {
  try {
    const envLocal = fs.readFileSync(path.resolve(process.cwd(), ".env.local"), "utf8");
    const match = envLocal.match(/MONGODB_URI=(.*)/);
    if (match) uri = match[1].trim();
  } catch (e) { }
}

const UserSchema = new mongoose.Schema({
  name: { type: String, default: "Customer" },
  email: { type: String, required: true, unique: true },
  password: { type: String, select: false },
  role: { type: String, default: "user" },
});

const User = mongoose.models.User || mongoose.model("User", UserSchema);

async function run() {
  try {
    if (!uri) throw new Error("No MONGODB_URI found.");
    await mongoose.connect(uri);
    console.log("Connected to MongoDB.");

    const email = "admin@vrsupermarket.com";

    const password = "vr-supermarketadmin123";

    await User.deleteMany({ email: email });
    const hashedPassword = await bcrypt.hash(password, 12);

    await User.create({
      name: "Super Admin",
      email: email,
      password: hashedPassword,
      role: "admin",
    });

    console.log(`Successfully created admin account: ${email}`);
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    mongoose.connection.close();
  }
}

run();
