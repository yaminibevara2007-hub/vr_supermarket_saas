import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";
import { NextResponse } from "next/server";

/**
 * POST /api/save-cod-order
 * Saves a Cash-on-Delivery order to MongoDB.
 * Only called after checkout completes — never on cart add.
 * Auth-guarded: uses session email, not client-supplied email.
 */
export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { orderId, items, amount, deliveryAddress, customerName } = await req.json();

    if (!orderId || !items?.length || !amount) {
      return NextResponse.json({ error: "Missing required order fields" }, { status: 400 });
    }

    await dbConnect();

    // Prevent duplicate saves (idempotent)
    const existing = await Order.findOne({ orderId });
    if (existing) {
      return NextResponse.json({ success: true, message: "Order already exists" });
    }

    await Order.create({
      orderId,
      paymentId: `COD-${orderId}`,
      customerName: customerName || session.user.name || "Customer",
      customerEmail: session.user.email.toLowerCase(), // Always from session — never trust client
      items,
      amount,
      deliveryAddress: deliveryAddress || "",
      paymentMethod: "cod",
      status: "Processing",
    });

    console.log(`[COD ORDER SAVED] ${orderId} for ${session.user.email}`);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[COD_ORDER_SAVE_ERROR]", err);
    return NextResponse.json({ error: "Failed to save order" }, { status: 500 });
  }
}
