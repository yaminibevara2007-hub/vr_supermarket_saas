import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { successResponse, errorResponse } from "@/lib/apiResponse";

/**
 * POST /api/user/update
 * Updates the authenticated user's profile in MongoDB.
 * Handles: name, username, phone, address, avatar
 * Does NOT handle: email (immutable), password (separate flow)
 */
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return errorResponse("Unauthorized - Please sign in first.", null, 401);
    }

    const db = await dbConnect();
    if (!db) {
      return errorResponse("Database connection failed. Please try again.", null, 503);
    }

    const body = await request.json();
    const { name, username, phone, address, avatar } = body;

    // Build update object — only include fields that were actually sent
    const updateFields = {};
    if (name !== undefined) updateFields.name = name?.trim();
    if (username !== undefined) updateFields.username = username?.trim()?.toLowerCase();
    if (phone !== undefined) updateFields.phone = phone?.trim();
    if (address !== undefined) updateFields.address = address?.trim();
    if (avatar !== undefined) updateFields.avatar = avatar;

    if (Object.keys(updateFields).length === 0) {
      return errorResponse("No fields provided to update.", null, 400);
    }

    const updatedUser = await User.findOneAndUpdate(
      { email: session.user.email },
      { $set: updateFields },
      { new: true, runValidators: false }
    );

    if (!updatedUser) {
      return errorResponse("User not found in database.", null, 404);
    }

    return successResponse(
      {
        name: updatedUser.name,
        username: updatedUser.username,
        phone: updatedUser.phone,
        address: updatedUser.address,
        avatar: updatedUser.avatar,
        email: updatedUser.email,
      },
      "Profile updated successfully"
    );
  } catch (error) {
    console.error("[USER_UPDATE_ERROR]", error);
    return errorResponse("Failed to update profile. Please try again.", null, 500);
  }
}
