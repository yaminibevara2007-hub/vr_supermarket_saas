import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { successResponse, errorResponse } from "@/lib/apiResponse";

/**
 * POST /api/auth/register
 * Handles new user registration in MongoDB.
 */
export async function POST(request) {
  try {
    await dbConnect();
    const { name, email, password, phone, address, location } = await request.json();

    if (!name || !email || !password) {
      return errorResponse("All fields are required", null, 400);
    }

    // 1. Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return errorResponse(
        existingUser.password
          ? "An account with this email already exists"
          : "This email is already registered with Google Sign-In. Please continue with Google.",
        null,
        400
      );
    }

    // 2. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 3. Create user
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      phone: phone?.trim() || "",
      address: address?.trim() || location?.trim() || "",
    });

    return successResponse(
      { id: user._id, email: user.email, name: user.name },
      "Account created successfully. You can now log in.",
      201
    );
  } catch (error) {
    console.error("[REGISTER_ERROR]", error);
    return errorResponse("Failed to create account. Please try again.", error);
  }
}
