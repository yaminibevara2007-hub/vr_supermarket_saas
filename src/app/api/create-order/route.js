import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";

/**
 * Hardened Razorpay Order Creation
 * 
 * SECURITY UPGRADE:
 * 1. Recalculates total amount on the server using localProducts as the source of truth.
 * 2. This prevents "Price Tampering" where a user might send a lower amount from the frontend.
 */
export async function POST(req) {
  try {
    const { items } = await req.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Invalid items" }, { status: 400 });
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { error: "Payment gateway is not configured. Please contact support." },
        { status: 500 }
      );
    }

    // Server-side total recalculation
    let calculatedSubtotal = 0;
    const validatedItems = [];
    try {
      await dbConnect();
      for (const item of items) {
        const quantity = Number(item?.quantity);
        if (!Number.isFinite(quantity) || quantity <= 0) {
          return NextResponse.json(
            { error: `Invalid quantity for ${item?.name || "an item"}` },
            { status: 400 }
          );
        }

        const normalizedId = String(item?.id || "").trim();
        const normalizedDbId = String(item?._id || "").trim();
        const normalizedSlug = String(item?.slug || "").trim();
        const normalizedName = String(item?.name || "").trim();

        const lookup = [];
        if (normalizedDbId && /^[a-fA-F0-9]{24}$/.test(normalizedDbId)) {
          lookup.push({ _id: normalizedDbId });
        }
        if (normalizedId && /^[a-fA-F0-9]{24}$/.test(normalizedId)) {
          lookup.push({ _id: normalizedId });
        }
        if (normalizedSlug) {
          lookup.push({ slug: normalizedSlug });
        }
        if (normalizedId && !/^[a-fA-F0-9]{24}$/.test(normalizedId)) {
          lookup.push({ slug: normalizedId });
        }
        if (normalizedName) {
          lookup.push({ name: normalizedName });
        }

        if (lookup.length === 0) {
          return NextResponse.json(
            { error: "Unable to validate product details for payment." },
            { status: 400 }
          );
        }

        const dbProduct = await Product.findOne({ $or: lookup });
        const resolvedProduct = dbProduct;

        if (!resolvedProduct || resolvedProduct.isDeleted) {
          console.error("[PAYMENT_VALIDATION] Product validation failed", {
            itemId: normalizedId,
            itemDbId: normalizedDbId,
            itemSlug: normalizedSlug,
            itemName: normalizedName,
          });
          return NextResponse.json(
            {
              error:
                "One of the selected products is no longer available. Please refresh your cart and try again.",
            },
            { status: 400 }
          );
        }
        const unitPrice = Number(resolvedProduct.price);
        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
          return NextResponse.json(
            {
              error:
                "One of the selected products has invalid pricing. Please refresh your cart and try again.",
            },
            { status: 400 }
          );
        }

        calculatedSubtotal += unitPrice * quantity;
        validatedItems.push({
          id: dbProduct?._id?.toString?.() || resolvedProduct.id || normalizedId,
          slug: resolvedProduct.slug,
          quantity,
          unitPrice,
        });
      }
    } catch (dbErr) {
      console.error("[DATABASE ERROR] Failed to verify prices:", dbErr);
      return NextResponse.json({ error: "Database verification failed" }, { status: 500 });
    }

    // Add delivery and taxes (match checkout logic)
    const deliveryFee = calculatedSubtotal > 500 ? 0 : 50;
    const taxes = Math.round(calculatedSubtotal * 0.05);
    const finalTotal = calculatedSubtotal + deliveryFee + taxes;

    if (!Number.isFinite(finalTotal) || finalTotal <= 0) {
      return NextResponse.json(
        { error: "Unable to calculate payment amount. Please try again." },
        { status: 400 }
      );
    }

    const amountInPaise = Math.round(finalTotal * 100);
    if (!Number.isFinite(amountInPaise) || amountInPaise <= 0) {
      return NextResponse.json(
        { error: "Invalid payment amount calculated. Please try again." },
        { status: 400 }
      );
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const options = {
      amount: amountInPaise, // paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
      notes: {
        itemCount: String(validatedItems.length),
      },
    };

    let order;
    try {
      order = await razorpay.orders.create(options);
    } catch (rzErr) {
      console.error("[RAZORPAY_ORDER_CREATE_ERROR]", rzErr);
      return NextResponse.json(
        {
          error:
            "Unable to start payment. Please try again in a moment.",
        },
        { status: 502 }
      );
    }

    if (!order?.id || !order?.amount) {
      console.error("[RAZORPAY_ORDER_CREATE_INVALID_RESPONSE]", order);
      return NextResponse.json(
        { error: "Payment gateway returned an invalid order. Please try again." },
        { status: 502 }
      );
    }
    
    // Log the order for auditing
    console.log(`[SECURITY AUDIT] Order Created: ${order.id} | Amount: ${finalTotal} | Items: ${items.length}`);

    return NextResponse.json(order);
  } catch (err) {
    console.error("[CRITICAL SECURITY ERROR] Razorpay Order Creation Failed:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
