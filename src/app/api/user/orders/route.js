import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import { NextResponse } from "next/server";

/**
 * GET /api/user/orders
 * Returns all orders belonging to the currently signed-in user.
 * Filtered strictly by customerEmail from the authenticated session — 
 * never exposes another user's orders.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const orders = await Order.find({
      customerEmail: session.user.email.toLowerCase(),
    })
      .sort({ createdAt: -1 }) // newest first
      .lean();

    return NextResponse.json({ success: true, data: orders });
  } catch (err) {
    console.error("[ORDERS_FETCH_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch orders." },
      { status: 500 }
    );
  }
}
