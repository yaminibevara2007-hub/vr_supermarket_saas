import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import User from "@/models/User";
import { dedupeProducts } from "@/lib/models";
import { errorResponse, successResponse } from "@/lib/apiResponse";

function sanitizeWishlistItems(items) {
  return dedupeProducts(Array.isArray(items) ? items : []).map((item) => ({
    id: item.id,
    slug: item.slug || "",
    name: item.name,
    image: item.image || "",
    price: Number(item.price) || 0,
    oldPrice: item.oldPrice ? Number(item.oldPrice) : null,
    unit: item.unit || "",
    category: item.category || "groceries",
    inStock: item.inStock !== false,
    stock: Number(item.stock) || 0,
    description: item.description || "",
  }));
}

async function getAuthenticatedUser() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return { error: errorResponse("Unauthorized", null, 401) };
  }

  await dbConnect();

  const user = await User.findOne({ email: session.user.email.toLowerCase() });
  if (!user) {
    return { error: errorResponse("User not found", null, 404) };
  }

  return { user };
}

export async function GET() {
  try {
    const { user, error } = await getAuthenticatedUser();
    if (error) return error;

    return successResponse(sanitizeWishlistItems(user.wishlist || []), "Wishlist fetched successfully");
  } catch (err) {
    console.error("[WISHLIST_GET_ERROR]", err);
    return errorResponse("Failed to load wishlist", null, 500);
  }
}

export async function PUT(request) {
  try {
    const { user, error } = await getAuthenticatedUser();
    if (error) return error;

    const body = await request.json();
    const wishlist = sanitizeWishlistItems(body?.items);

    user.wishlist = wishlist;
    await user.save();

    return successResponse(wishlist, "Wishlist updated successfully");
  } catch (err) {
    console.error("[WISHLIST_PUT_ERROR]", err);
    return errorResponse("Failed to update wishlist", null, 500);
  }
}
