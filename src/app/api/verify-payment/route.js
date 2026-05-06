import { NextResponse } from "next/server";
import crypto from "crypto";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import dbConnect from "@/lib/mongodb";
import Order from "@/models/Order";

/**
 * POST /api/verify-payment
 * 
 * Security:
 * 1. Verifies Razorpay HMAC signature — prevents payment spoofing.
 * 2. Uses session email (server-side) — prevents cross-user order injection.
 * 3. Only saves order after signature passes — no fake successful orders.
 */
export async function POST(req) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderDetails,
    } = await req.json();

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: "Missing payment identifiers" }, { status: 400 });
    }

    // 1. Verify Razorpay signature (HMAC SHA256)
    const hmac = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET);
    hmac.update(`${razorpay_order_id}|${razorpay_payment_id}`);
    const generated_signature = hmac.digest("hex");

    if (generated_signature !== razorpay_signature) {
      console.warn(`[SECURITY ALERT] Invalid Payment Signature | Order: ${razorpay_order_id}`);
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }

    // 2. Require authenticated user and bind saved order to that user
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const customerEmail = session.user.email.toLowerCase();
    const customerName = session?.user?.name || orderDetails?.customerName || "Customer";

    // 3. Save order to MongoDB (must succeed to return success)
    try {
      await dbConnect();
      const existing = await Order.findOne({ orderId: razorpay_order_id });
      if (!existing) {
        await Order.create({
          orderId: razorpay_order_id,
          paymentId: razorpay_payment_id,
          customerName,
          customerEmail,
          items: orderDetails.items || [],
          amount: orderDetails.amount,
          deliveryAddress: orderDetails.deliveryAddress || "",
          paymentMethod: orderDetails.paymentMethod || "card",
          status: "Processing",
        });
        console.log(`[ORDER SAVED] ${razorpay_order_id} | ${customerEmail}`);
      }
    } catch (dbErr) {
      console.error("[DATABASE ERROR] Failed to save verified order:", dbErr);
      return NextResponse.json(
        { success: false, error: "Payment verified but order save failed. Please contact support." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: "Payment verified and order recorded" });
  } catch (err) {
    console.error("[PAYMENT_VERIFY_ERROR]", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
