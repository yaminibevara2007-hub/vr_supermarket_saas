import mongoose from "mongoose";

/**
 * User Schema
 * 
 * Stores user profile and security credentials for MongoDB-based authentication.
 */
const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: "Customer",
    },
    username: {
      type: String,
      trim: true,
      lowercase: true,
    },
    email: {
      type: String,
      required: [true, "Please provide an email address."],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: false,   // Optional — Google OAuth users have no password
      select: false,     // Never return password in queries
    },
    phone: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    avatar: {
      type: String,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    wishlist: {
      type: [
        {
          id: { type: String, required: true },
          slug: { type: String, default: "" },
          name: { type: String, required: true },
          image: { type: String, default: "" },
          price: { type: Number, default: 0 },
          oldPrice: { type: Number, default: null },
          unit: { type: String, default: "" },
          category: { type: String, default: "groceries" },
          inStock: { type: Boolean, default: true },
          stock: { type: Number, default: 0 },
          description: { type: String, default: "" },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
