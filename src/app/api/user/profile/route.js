import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { successResponse, errorResponse } from "@/lib/apiResponse";

/**
 * GET /api/user/profile
 * Fetches the full profile of the currently signed-in user.
 */
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return errorResponse("Unauthorized - Please sign in first.", null, 401);
    }

    const db = await dbConnect();
    if (!db) {
      return errorResponse("Database connection failed. Please try again.", null, 503);
    }

    // Fetch user — deliberately exclude password
    const user = await User.findOne({ email: session.user.email }).select(
      "-password"
    );

    if (!user) {
      return errorResponse("User profile not found.", null, 404);
    }

    const normalizedAddress = [
      user.address,
      user.location, // legacy field fallback from older user records
    ]
      .find((value) => typeof value === "string" && value.trim().length > 0)
      ?.trim() || "";

    return successResponse(
      {
        id: user._id.toString(),
        name: user.name || "",
        username: user.username || "",
        email: user.email || "",
        phone: user.phone || "",
        address: normalizedAddress,
        avatar: user.avatar || null,
        role: user.role,
      },
      "Profile fetched successfully"
    );
  } catch (error) {
    console.error("[USER_PROFILE_ERROR]", error);
    return errorResponse("Failed to load profile. Please try again.", null, 500);
  }
}
